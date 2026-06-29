"""Shared test fixtures: a scripted fake LLM client.

The fake lets the whole agent loop run deterministically with no API key and no
network — the model's behaviour is a list of canned responses. Content blocks
are simple objects that expose the same attributes the harness reads off the
real SDK's blocks (``.type``, ``.text``, ``.id``, ``.name``, ``.input``).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class TextBlock:
    text: str
    type: str = "text"


@dataclass
class ThinkingBlock:
    thinking: str
    type: str = "thinking"


@dataclass
class ToolUseBlock:
    id: str
    name: str
    input: dict[str, Any]
    type: str = "tool_use"


@dataclass
class Usage:
    input_tokens: int = 10
    output_tokens: int = 5


@dataclass
class FakeMessage:
    content: list[Any]
    stop_reason: str
    usage: Usage = field(default_factory=Usage)


class ScriptedClient:
    """Returns pre-baked responses in order; records the calls it received."""

    def __init__(self, responses: list[FakeMessage]) -> None:
        self._responses = list(responses)
        self.calls: list[dict[str, Any]] = []

    def create(self, *, system, messages, tools) -> FakeMessage:
        self.calls.append(
            {"system": system, "messages": list(messages), "tools": list(tools)}
        )
        if not self._responses:
            # Safety net so a mis-scripted test fails loudly rather than hanging.
            return FakeMessage([TextBlock("(script exhausted)")], stop_reason="end_turn")
        return self._responses.pop(0)


def tool_use(name: str, tool_input: dict[str, Any], call_id: str = "tu_1") -> FakeMessage:
    return FakeMessage([ToolUseBlock(call_id, name, tool_input)], stop_reason="tool_use")


def final(text: str) -> FakeMessage:
    return FakeMessage([TextBlock(text)], stop_reason="end_turn")
