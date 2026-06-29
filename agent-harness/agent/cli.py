"""Command-line entrypoint: ``python -m agent "your task"``.

Wires the real Anthropic backend to the agent loop and provides an interactive
permission prompt for mutating tools.
"""

from __future__ import annotations

import argparse
import sys

from .harness import Agent
from .llm import DEFAULT_MODEL, AnthropicClient
from .tools import PermissionDecision, ToolKit


def interactive_permission(tool_name: str, tool_input: dict) -> PermissionDecision:
    """Prompt the operator before a mutating / shell tool runs."""
    preview = ", ".join(f"{k}={v!r}" for k, v in tool_input.items())
    print(f"\n  Allow {tool_name}({preview})? [y/N] ", end="", flush=True)
    try:
        answer = input().strip().lower()
    except EOFError:
        answer = ""
    return PermissionDecision.ALLOW if answer in ("y", "yes") else PermissionDecision.DENY


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="agent",
        description="A small tool-using agent harness on the Claude API.",
    )
    parser.add_argument("task", help="the natural-language task for the agent")
    parser.add_argument(
        "-C", "--workdir", default=".", help="working directory the agent operates in"
    )
    parser.add_argument("--model", default=DEFAULT_MODEL, help="Claude model id")
    parser.add_argument(
        "--max-turns", type=int, default=25, help="hard cap on agent turns"
    )
    parser.add_argument(
        "--effort",
        default="high",
        choices=["low", "medium", "high", "xhigh", "max"],
        help="reasoning effort",
    )
    parser.add_argument(
        "--yes",
        action="store_true",
        help="auto-approve all tool calls (non-interactive)",
    )
    parser.add_argument(
        "--no-subagents", action="store_true", help="disable sub-agent delegation"
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    permission = (
        (lambda *_: PermissionDecision.ALLOW) if args.yes else interactive_permission
    )
    toolkit = ToolKit(args.workdir, permission_handler=permission)

    try:
        client = AnthropicClient(model=args.model, effort=args.effort)
    except Exception as exc:  # noqa: BLE001 - typically a missing API key
        print(f"failed to initialise model client: {exc}", file=sys.stderr)
        print(
            "set ANTHROPIC_API_KEY (or run `ant auth login`) and try again.",
            file=sys.stderr,
        )
        return 2

    agent = Agent(
        client,
        toolkit,
        max_turns=args.max_turns,
        enable_subagents=not args.no_subagents,
    )

    result = agent.run(args.task)

    print("\n" + "=" * 60)
    print(result.final_text or "(no final response)")
    print("=" * 60)
    print(
        f"turns={result.turns} "
        f"input_tokens={result.input_tokens} output_tokens={result.output_tokens}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
