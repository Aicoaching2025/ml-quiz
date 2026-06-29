"""Model-client abstraction for the harness.

The harness depends only on the small :class:`LLMClient` protocol, not on the
Anthropic SDK directly. That keeps the agent loop testable with a scripted fake
client (see ``tests/``) and makes the model layer swappable.

The real implementation targets the latest Claude model with adaptive thinking,
and uses streaming so that long agentic turns with a large ``max_tokens`` don't
trip the SDK's HTTP timeout.
"""

from __future__ import annotations

from typing import Any, Protocol, Sequence


# The latest and most capable Claude model. Adaptive thinking is the only
# supported thinking mode on this tier; sampling params (temperature/top_p) are
# rejected, so we steer behaviour purely through prompting + effort.
DEFAULT_MODEL = "claude-opus-4-8"


class LLMClient(Protocol):
    """Minimal surface the agent loop needs from a model backend.

    Implementations return an object shaped like an Anthropic ``Message``:
    it must expose ``.content`` (a list of content blocks), ``.stop_reason``
    (str), and ``.usage`` (with ``input_tokens`` / ``output_tokens``). Each
    content block exposes ``.type`` plus the fields for that type
    (``text`` / ``thinking`` / ``id``+``name``+``input``).
    """

    def create(
        self,
        *,
        system: str,
        messages: Sequence[dict[str, Any]],
        tools: Sequence[dict[str, Any]],
    ) -> Any:
        ...


class AnthropicClient:
    """Real backend wrapping the Anthropic Python SDK.

    Construction is lazy about the API key — it is read from the standard
    ``ANTHROPIC_API_KEY`` environment variable (or an ``ant auth login``
    profile) by the SDK itself.
    """

    def __init__(
        self,
        model: str = DEFAULT_MODEL,
        *,
        max_tokens: int = 16_000,
        effort: str = "high",
        show_thinking: bool = True,
    ) -> None:
        # Imported lazily so the rest of the package (and the test suite) can be
        # used without the SDK installed.
        import anthropic

        self._client = anthropic.Anthropic()
        self.model = model
        self.max_tokens = max_tokens
        self.effort = effort
        self.show_thinking = show_thinking

    def create(
        self,
        *,
        system: str,
        messages: Sequence[dict[str, Any]],
        tools: Sequence[dict[str, Any]],
    ) -> Any:
        thinking: dict[str, Any] = {"type": "adaptive"}
        if self.show_thinking:
            # Surface a readable summary of the model's reasoning. The default
            # ("omitted") would stream empty thinking blocks.
            thinking["display"] = "summarized"

        # Stream and collect the final message. Streaming avoids HTTP timeouts
        # on long turns; we don't need per-event handling in the loop itself.
        with self._client.messages.stream(
            model=self.model,
            max_tokens=self.max_tokens,
            system=system,
            messages=list(messages),
            tools=list(tools),
            thinking=thinking,
            output_config={"effort": self.effort},
        ) as stream:
            return stream.get_final_message()
