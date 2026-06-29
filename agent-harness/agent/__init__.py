"""A small but real tool-using agent harness built on the Claude API.

This package is a stripped-down "Claude Code"-style harness: a model-driven
tool-call loop with a typed tool surface, permission gating, context
management, and sub-agent fan-out. It is intended as a portfolio-grade
reference, not a production runtime.
"""

from .harness import Agent, AgentResult
from .tools import ToolKit, Tool, PermissionDecision
from .llm import AnthropicClient, LLMClient

__all__ = [
    "Agent",
    "AgentResult",
    "ToolKit",
    "Tool",
    "PermissionDecision",
    "AnthropicClient",
    "LLMClient",
]
