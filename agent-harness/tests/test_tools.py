"""Unit tests for the tool handlers and context utilities."""

from __future__ import annotations

import pytest

from agent.context import truncate_tool_result, estimate_tokens, Conversation
from agent.tools import ToolError, ToolKit


def kit(tmp_path):
    return ToolKit(tmp_path)


def test_read_and_write_roundtrip(tmp_path):
    tk = kit(tmp_path)
    tk.write_file({"path": "a/b.txt", "content": "hi"})
    assert tk.read_file({"path": "a/b.txt"}) == "hi"


def test_path_escape_is_rejected(tmp_path):
    tk = kit(tmp_path)
    with pytest.raises(ToolError):
        tk.read_file({"path": "../etc/passwd"})


def test_edit_requires_unique_match(tmp_path):
    tk = kit(tmp_path)
    tk.write_file({"path": "f.txt", "content": "x x x"})
    tk.read_file({"path": "f.txt"})
    with pytest.raises(ToolError, match="not unique"):
        tk.edit_file({"path": "f.txt", "old": "x", "new": "y"})


def test_edit_applies_unique_match(tmp_path):
    tk = kit(tmp_path)
    tk.write_file({"path": "f.txt", "content": "alpha beta"})
    tk.read_file({"path": "f.txt"})
    tk.edit_file({"path": "f.txt", "old": "beta", "new": "gamma"})
    assert tk.read_file({"path": "f.txt"}) == "alpha gamma"


def test_edit_staleness_guard(tmp_path):
    tk = kit(tmp_path)
    p = tmp_path / "f.txt"
    tk.write_file({"path": "f.txt", "content": "one"})
    tk.read_file({"path": "f.txt"})
    # Mutate the file underneath the agent, advancing its mtime.
    import os
    import time

    later = p.stat().st_mtime + 10
    p.write_text("two")
    os.utime(p, (later, later))
    with pytest.raises(ToolError, match="changed since"):
        tk.edit_file({"path": "f.txt", "old": "two", "new": "three"})


def test_search_finds_matches(tmp_path):
    tk = kit(tmp_path)
    tk.write_file({"path": "code.py", "content": "def foo():\n    return TARGET\n"})
    tk.write_file({"path": "skip.md", "content": "TARGET in markdown"})
    result = tk.search({"query": "TARGET", "glob": "*.py"})
    assert "code.py" in result
    assert "skip.md" not in result  # glob filter excludes it


def test_run_shell_allowlist(tmp_path):
    tk = kit(tmp_path)
    with pytest.raises(ToolError, match="allowlist"):
        tk.run_shell({"command": "rm -rf /"})


def test_run_shell_allowed_command(tmp_path):
    tk = kit(tmp_path)
    out = tk.run_shell({"command": "echo hello"})
    assert "hello" in out


def test_read_only_tools_excludes_mutators(tmp_path):
    names = {t.name for t in kit(tmp_path).read_only_tools()}
    assert "read_file" in names
    assert "write_file" not in names
    assert "run_shell" not in names


def test_truncate_keeps_head_and_tail():
    text = "A" * 100 + "B" * 100
    out = truncate_tool_result(text, max_chars=40)
    assert out.startswith("A")
    assert out.endswith("B")
    assert "truncated" in out


def test_truncate_noop_when_small():
    assert truncate_tool_result("short", max_chars=100) == "short"


def test_conversation_compacts_when_over_budget():
    convo = Conversation(compact_threshold_tokens=10, keep_recent=2)
    for i in range(6):
        convo.append({"role": "user", "content": "x" * 100})
    compacted = convo.maybe_compact()
    assert compacted is True
    assert convo.messages[0]["content"].startswith("[context compacted")
    # note + keep_recent
    assert len(convo.messages) == 3


def test_conversation_no_compact_when_small():
    convo = Conversation(compact_threshold_tokens=10_000)
    convo.append({"role": "user", "content": "hi"})
    assert convo.maybe_compact() is False
