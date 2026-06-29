"""Context-window management for long agentic runs.

The agent's message list grows on every turn; left unmanaged it eventually
overruns the context window and inflates cost. Two cheap, deterministic levers
are implemented here:

1. ``truncate_tool_result`` — cap the size of any single tool result before it
   enters the transcript. A 5 MB file read should not evict the rest of the
   conversation.
2. ``Conversation`` — a thin wrapper over the message list with a hook
   (``maybe_compact``) that summarises old turns once the transcript grows past
   a budget. The summary here is mechanical (drop the oldest tool exchanges);
   the seam is where a server-side compaction call or an LLM summariser would
   slot in.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


def truncate_tool_result(text: str, max_chars: int) -> str:
    """Clip a tool result to ``max_chars``, keeping head and tail.

    The middle is the least useful part of an over-long result (a file's
    interior, the body of a log) — keeping both ends preserves the shape and
    the most recent output while bounding token cost.
    """
    if len(text) <= max_chars:
        return text
    half = max_chars // 2
    omitted = len(text) - 2 * half
    return f"{text[:half]}\n\n... [{omitted} chars truncated] ...\n\n{text[-half:]}"


def estimate_tokens(messages: list[dict[str, Any]]) -> int:
    """Rough token estimate (~4 chars/token) for budgeting decisions.

    Deliberately cheap — for an exact count use the Anthropic
    ``count_tokens`` endpoint. This is only used to decide *when* to compact.
    """
    chars = 0
    for msg in messages:
        content = msg.get("content", "")
        if isinstance(content, str):
            chars += len(content)
        else:
            for block in content:
                chars += len(str(block))
    return chars // 4


@dataclass
class Conversation:
    """The running message list plus a compaction policy."""

    messages: list[dict[str, Any]] = field(default_factory=list)
    # Soft ceiling (in estimated tokens) past which we compact.
    compact_threshold_tokens: int = 120_000
    # How many of the most recent messages to always keep verbatim.
    keep_recent: int = 8

    def append(self, message: dict[str, Any]) -> None:
        self.messages.append(message)

    def maybe_compact(self) -> bool:
        """Compact if over budget. Returns True if compaction happened.

        Strategy: replace the oldest turns (everything before ``keep_recent``)
        with a single synthetic note. This is intentionally simple and lossy;
        a production harness would summarise the dropped span with a cheap
        model or use the API's server-side compaction. The point is that the
        loop has a defined seam for it.
        """
        if estimate_tokens(self.messages) < self.compact_threshold_tokens:
            return False
        if len(self.messages) <= self.keep_recent:
            return False

        dropped = self.messages[: -self.keep_recent]
        recent = self.messages[-self.keep_recent :]
        note = {
            "role": "user",
            "content": (
                f"[context compacted: {len(dropped)} earlier messages were "
                f"summarised and removed to stay within the context window. "
                f"Continue from the most recent state below.]"
            ),
        }
        # A compacted transcript must still begin with a user turn; the note
        # provides that. Consecutive user turns (note + a recent user message)
        # are fine — the API coalesces them.
        self.messages = [note, *recent]
        return True
