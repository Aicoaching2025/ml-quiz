"""End-to-end loop tests driven by the scripted fake client."""

from __future__ import annotations

import pytest

from agent.harness import Agent
from agent.tools import PermissionDecision, ToolKit

from conftest import ScriptedClient, final, tool_use


def make_agent(tmp_path, responses, **kwargs):
    toolkit = ToolKit(tmp_path, permission_handler=lambda *_: PermissionDecision.ALLOW)
    client = ScriptedClient(responses)
    agent = Agent(client, toolkit, verbose=False, enable_subagents=False, **kwargs)
    return agent, client, toolkit


def test_immediate_final_answer(tmp_path):
    agent, client, _ = make_agent(tmp_path, [final("done")])
    result = agent.run("say done")
    assert result.final_text == "done"
    assert result.turns == 1
    assert len(client.calls) == 1


def test_single_tool_call_then_finish(tmp_path):
    (tmp_path / "note.txt").write_text("hello world")
    agent, client, _ = make_agent(
        tmp_path,
        [
            tool_use("read_file", {"path": "note.txt"}),
            final("the file says hello world"),
        ],
    )
    result = agent.run("read note.txt and report its contents")
    assert "hello world" in result.final_text
    assert result.turns == 2

    # The second model call must have received the tool_result.
    second_call_msgs = client.calls[1]["messages"]
    tool_result_msg = second_call_msgs[-1]
    assert tool_result_msg["role"] == "user"
    assert tool_result_msg["content"][0]["type"] == "tool_result"
    assert "hello world" in tool_result_msg["content"][0]["content"]


def test_write_file_actually_writes(tmp_path):
    agent, _, _ = make_agent(
        tmp_path,
        [
            tool_use("write_file", {"path": "out.txt", "content": "generated"}),
            final("wrote the file"),
        ],
    )
    agent.run("create out.txt")
    assert (tmp_path / "out.txt").read_text() == "generated"


def test_usage_is_accumulated(tmp_path):
    agent, _, _ = make_agent(
        tmp_path,
        [tool_use("list_dir", {"path": "."}), final("listed")],
    )
    result = agent.run("list the dir")
    # Two model calls, each reporting 10 in / 5 out in the fake usage.
    assert result.input_tokens == 20
    assert result.output_tokens == 10


def test_max_turns_guard(tmp_path):
    # The model keeps calling a tool forever; the loop must bail.
    looping = [tool_use("list_dir", {"path": "."}) for _ in range(100)]
    agent, _, _ = make_agent(tmp_path, looping, max_turns=3)
    result = agent.run("loop forever")
    assert result.turns == 3
    assert "max turns" in result.final_text


def test_permission_denied_surfaces_to_model(tmp_path):
    toolkit = ToolKit(tmp_path, permission_handler=lambda *_: PermissionDecision.DENY)
    client = ScriptedClient(
        [
            tool_use("write_file", {"path": "x.txt", "content": "nope"}),
            final("could not write"),
        ]
    )
    agent = Agent(client, toolkit, verbose=False, enable_subagents=False)
    result = agent.run("try to write")

    assert not (tmp_path / "x.txt").exists()  # the write was blocked
    tool_result = client.calls[1]["messages"][-1]["content"][0]
    assert tool_result["is_error"] is True
    assert "permission denied" in tool_result["content"]


def test_unknown_tool_is_reported(tmp_path):
    agent, client, _ = make_agent(
        tmp_path,
        [tool_use("nonexistent", {}), final("recovered")],
    )
    agent.run("call a bad tool")
    tool_result = client.calls[1]["messages"][-1]["content"][0]
    assert tool_result["is_error"] is True
    assert "unknown tool" in tool_result["content"]
