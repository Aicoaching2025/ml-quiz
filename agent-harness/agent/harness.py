"""The agent loop: plan -> call tools -> observe -> repeat until done.

This is a *manual* agentic loop (rather than the SDK's tool-runner) so the
harness keeps full control over the things that make an agent harness an agent
harness: permission gating, context management, tool-result truncation, and
sub-agent fan-out. Each of those is an interception point the tool-runner would
hide.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Sequence

from .context import Conversation, truncate_tool_result
from .llm import LLMClient
from .tools import (
    PermissionDecision,
    Tool,
    ToolError,
    ToolKit,
)

DEFAULT_SYSTEM = """\
You are a capable software engineering agent operating through tools.

Work toward the user's task by reading and searching before you change
anything, then making focused edits. Prefer the dedicated tools (read_file,
search, edit_file) over run_shell. When a task involves several independent
read-only investigations, you may delegate them to sub-agents.

When you have enough information to act, act. Don't re-derive facts already
established or narrate options you won't pursue. When the task is complete,
give a short plain-language summary of what you did and stop — do not ask
whether to continue.
"""

SUBAGENT_SYSTEM = """\
You are a read-only sub-agent. You have been given a single, focused
investigation. Use the read/search tools to answer it, then return your
findings as a concise summary. You cannot modify files.
"""

# Upper bound on tool-result size fed back to the model, in characters.
MAX_TOOL_RESULT_CHARS = 20_000


@dataclass
class AgentResult:
    final_text: str
    turns: int
    input_tokens: int = 0
    output_tokens: int = 0
    messages: list[dict[str, Any]] = field(default_factory=list)


class Agent:
    def __init__(
        self,
        client: LLMClient,
        toolkit: ToolKit,
        *,
        tools: Sequence[Tool] | None = None,
        system: str = DEFAULT_SYSTEM,
        max_turns: int = 25,
        enable_subagents: bool = True,
        verbose: bool = True,
    ) -> None:
        self.client = client
        self.toolkit = toolkit
        self.system = system
        self.max_turns = max_turns
        self.verbose = verbose

        tool_list = list(tools) if tools is not None else toolkit.tools()
        if enable_subagents:
            tool_list.append(self._subagent_tool())
        self._tools: dict[str, Tool] = {t.name: t for t in tool_list}
        self._api_tools = [t.to_api() for t in tool_list]

    # -- public API ----------------------------------------------------------

    def run(self, task: str) -> AgentResult:
        convo = Conversation()
        convo.append({"role": "user", "content": task})

        result = AgentResult(final_text="", turns=0, messages=convo.messages)

        for turn in range(1, self.max_turns + 1):
            result.turns = turn
            convo.maybe_compact()

            response = self.client.create(
                system=self.system,
                messages=convo.messages,
                tools=self._api_tools,
            )
            self._account_usage(response, result)

            # Preserve the full assistant content (thinking + tool_use blocks);
            # dropping any of it corrupts the next turn.
            convo.append({"role": "assistant", "content": response.content})

            self._emit(response)

            stop = getattr(response, "stop_reason", None)
            if stop == "pause_turn":
                # Server-side tool loop paused; re-send to resume.
                continue

            tool_uses = [b for b in response.content if getattr(b, "type", None) == "tool_use"]
            if not tool_uses:
                # No tools requested — the model is done (end_turn / refusal).
                result.final_text = _collect_text(response.content)
                return result

            tool_results = [self._run_tool(b) for b in tool_uses]
            convo.append({"role": "user", "content": tool_results})

        result.final_text = "(stopped: reached max turns without completing)"
        return result

    # -- tool execution ------------------------------------------------------

    def _run_tool(self, block: Any) -> dict[str, Any]:
        name = block.name
        tool_input = dict(block.input or {})
        tool = self._tools.get(name)

        if tool is None:
            return _tool_result(block.id, f"unknown tool: {name}", is_error=True)

        if tool.requires_permission:
            decision = self.toolkit.permission_handler(name, tool_input)
            if decision is not PermissionDecision.ALLOW:
                if self.verbose:
                    print(f"  [denied] {name}({_brief(tool_input)})")
                return _tool_result(
                    block.id, f"permission denied for {name}", is_error=True
                )

        if self.verbose:
            print(f"  [tool] {name}({_brief(tool_input)})")

        try:
            output = tool.handler(tool_input)
        except ToolError as exc:
            return _tool_result(block.id, f"error: {exc}", is_error=True)
        except Exception as exc:  # noqa: BLE001 - surface any handler failure to the model
            return _tool_result(block.id, f"error: {exc!r}", is_error=True)

        output = truncate_tool_result(output, MAX_TOOL_RESULT_CHARS)
        return _tool_result(block.id, output)

    # -- sub-agents ----------------------------------------------------------

    def _subagent_tool(self) -> Tool:
        def handler(args: dict[str, Any]) -> str:
            child = Agent(
                self.client,
                self.toolkit,
                tools=self.toolkit.read_only_tools(),
                system=SUBAGENT_SYSTEM,
                enable_subagents=False,  # one level of delegation only
                verbose=False,
            )
            return child.run(args["task"]).final_text

        return Tool(
            name="spawn_subagent",
            description=(
                "Delegate a focused, read-only investigation to a sub-agent with "
                "its own fresh context. Use for independent lookups you want kept "
                "out of the main transcript. Returns the sub-agent's summary."
            ),
            input_schema={
                "type": "object",
                "properties": {"task": {"type": "string"}},
                "required": ["task"],
            },
            handler=handler,
            parallel_safe=True,
        )

    # -- bookkeeping ---------------------------------------------------------

    def _account_usage(self, response: Any, result: AgentResult) -> None:
        usage = getattr(response, "usage", None)
        if usage is not None:
            result.input_tokens += getattr(usage, "input_tokens", 0) or 0
            result.output_tokens += getattr(usage, "output_tokens", 0) or 0

    def _emit(self, response: Any) -> None:
        if not self.verbose:
            return
        for block in response.content:
            btype = getattr(block, "type", None)
            if btype == "thinking":
                thinking = getattr(block, "thinking", "")
                if thinking:
                    print(f"  [thinking] {thinking}")
            elif btype == "text":
                text = getattr(block, "text", "")
                if text:
                    print(text)


# -- helpers -----------------------------------------------------------------


def _tool_result(tool_use_id: str, content: str, *, is_error: bool = False) -> dict[str, Any]:
    block: dict[str, Any] = {
        "type": "tool_result",
        "tool_use_id": tool_use_id,
        "content": content,
    }
    if is_error:
        block["is_error"] = True
    return block


def _collect_text(content: Sequence[Any]) -> str:
    parts = [
        getattr(b, "text", "")
        for b in content
        if getattr(b, "type", None) == "text"
    ]
    return "\n".join(p for p in parts if p).strip()


def _brief(tool_input: dict[str, Any], limit: int = 60) -> str:
    items = []
    for k, v in tool_input.items():
        s = str(v).replace("\n", " ")
        if len(s) > limit:
            s = s[:limit] + "..."
        items.append(f"{k}={s!r}")
    return ", ".join(items)
