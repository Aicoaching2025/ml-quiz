"""The tool surface the agent can act through.

Design note (why dedicated tools instead of one ``bash``): a bash string is
opaque to the harness — it can't tell a parallel-safe ``grep`` from a
destructive ``rm``, can't enforce a staleness check before an edit, and can't
render an action-specific confirmation. Promoting each action to a typed tool
gives the harness an interception point: gate it, audit it, or mark it
parallel-safe. We still expose ``run_shell`` for breadth, but behind a
permission gate.
"""

from __future__ import annotations

import fnmatch
import os
import subprocess
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any, Callable


class PermissionDecision(Enum):
    ALLOW = "allow"
    DENY = "deny"


# A permission handler decides whether a side-effecting tool call may run.
# It receives the tool name and its validated input, and returns a decision.
PermissionHandler = Callable[[str, dict[str, Any]], PermissionDecision]


def allow_all(_tool_name: str, _tool_input: dict[str, Any]) -> PermissionDecision:
    """Non-interactive default: approve every gated call. Used in tests."""
    return PermissionDecision.ALLOW


@dataclass
class Tool:
    """A single tool: its API-facing schema plus the handler that runs it."""

    name: str
    description: str
    input_schema: dict[str, Any]
    handler: Callable[[dict[str, Any]], str]
    # Read-only tools can be executed concurrently; mutating ones cannot.
    parallel_safe: bool = True
    # Mutating / outward-facing tools are routed through the permission handler.
    requires_permission: bool = False

    def to_api(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "input_schema": self.input_schema,
        }


class ToolError(Exception):
    """Raised by a handler to return an error result to the model."""


class ToolKit:
    """Holds harness-side state and exposes the concrete tool implementations.

    State lives here (not in module globals) so multiple agents — e.g. a parent
    and its sub-agents — can have independent working directories and
    file-staleness tracking.
    """

    def __init__(
        self,
        workdir: str | os.PathLike[str] = ".",
        *,
        permission_handler: PermissionHandler = allow_all,
        allowed_shell: tuple[str, ...] = ("ls", "cat", "echo", "git", "python", "pytest"),
        max_output_chars: int = 20_000,
    ) -> None:
        self.workdir = Path(workdir).resolve()
        self.permission_handler = permission_handler
        self.allowed_shell = allowed_shell
        self.max_output_chars = max_output_chars
        # path -> mtime at the moment the agent last read it. Used to reject
        # edits against a file that changed underneath the agent.
        self._read_mtimes: dict[Path, float] = {}

    # -- path safety ---------------------------------------------------------

    def _resolve(self, rel: str) -> Path:
        """Resolve a model-supplied path and confine it to the working dir."""
        target = (self.workdir / rel).resolve()
        if target != self.workdir and self.workdir not in target.parents:
            raise ToolError(f"path escapes the working directory: {rel!r}")
        return target

    # -- handlers ------------------------------------------------------------

    def read_file(self, args: dict[str, Any]) -> str:
        path = self._resolve(args["path"])
        if not path.is_file():
            raise ToolError(f"not a file: {args['path']}")
        text = path.read_text(encoding="utf-8", errors="replace")
        self._read_mtimes[path] = path.stat().st_mtime
        return text

    def write_file(self, args: dict[str, Any]) -> str:
        path = self._resolve(args["path"])
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(args["content"], encoding="utf-8")
        self._read_mtimes[path] = path.stat().st_mtime
        return f"wrote {len(args['content'])} bytes to {args['path']}"

    def edit_file(self, args: dict[str, Any]) -> str:
        path = self._resolve(args["path"])
        if not path.is_file():
            raise ToolError(f"not a file: {args['path']}")
        # Staleness guard: a bash tool could never enforce this.
        last = self._read_mtimes.get(path)
        if last is not None and path.stat().st_mtime > last:
            raise ToolError(
                f"{args['path']} changed since it was last read — re-read before editing"
            )
        old, new = args["old"], args["new"]
        content = path.read_text(encoding="utf-8")
        count = content.count(old)
        if count == 0:
            raise ToolError("old string not found")
        if count > 1:
            raise ToolError(f"old string is not unique ({count} matches)")
        path.write_text(content.replace(old, new), encoding="utf-8")
        self._read_mtimes[path] = path.stat().st_mtime
        return f"edited {args['path']}"

    def list_dir(self, args: dict[str, Any]) -> str:
        path = self._resolve(args.get("path", "."))
        if not path.is_dir():
            raise ToolError(f"not a directory: {args.get('path', '.')}")
        entries = sorted(
            f"{p.name}/" if p.is_dir() else p.name for p in path.iterdir()
        )
        return "\n".join(entries) if entries else "(empty)"

    def search(self, args: dict[str, Any]) -> str:
        """Recursively grep file contents for a substring (case-sensitive)."""
        root = self._resolve(args.get("path", "."))
        needle = args["query"]
        glob = args.get("glob", "*")
        hits: list[str] = []
        for dirpath, _dirs, files in os.walk(root):
            for name in files:
                if not fnmatch.fnmatch(name, glob):
                    continue
                fp = Path(dirpath) / name
                try:
                    for i, line in enumerate(
                        fp.read_text(encoding="utf-8", errors="replace").splitlines(), 1
                    ):
                        if needle in line:
                            rel = fp.relative_to(self.workdir)
                            hits.append(f"{rel}:{i}: {line.strip()}")
                except OSError:
                    continue
                if len(hits) >= 200:
                    hits.append("... (truncated at 200 matches)")
                    return "\n".join(hits)
        return "\n".join(hits) if hits else "(no matches)"

    def run_shell(self, args: dict[str, Any]) -> str:
        cmd = args["command"]
        parts = cmd.split()
        if not parts:
            raise ToolError("empty command")
        if parts[0] not in self.allowed_shell:
            raise ToolError(
                f"command {parts[0]!r} is not on the allowlist {self.allowed_shell}"
            )
        try:
            proc = subprocess.run(
                parts,
                cwd=self.workdir,
                capture_output=True,
                text=True,
                timeout=args.get("timeout", 60),
            )
        except subprocess.TimeoutExpired:
            raise ToolError("command timed out")
        out = (proc.stdout or "") + (proc.stderr or "")
        return out.strip() or f"(no output, exit code {proc.returncode})"

    # -- registry ------------------------------------------------------------

    def tools(self) -> list[Tool]:
        """The default tool surface. Read-only tools are parallel-safe;
        mutating / shell tools require a permission decision."""
        return [
            Tool(
                name="read_file",
                description="Read a UTF-8 text file relative to the working directory.",
                input_schema={
                    "type": "object",
                    "properties": {"path": {"type": "string"}},
                    "required": ["path"],
                },
                handler=self.read_file,
            ),
            Tool(
                name="list_dir",
                description="List the entries of a directory (directories end with '/').",
                input_schema={
                    "type": "object",
                    "properties": {"path": {"type": "string", "default": "."}},
                },
                handler=self.list_dir,
            ),
            Tool(
                name="search",
                description=(
                    "Recursively search file contents for a substring. Optionally "
                    "restrict to files matching a glob (e.g. '*.py'). Use this to "
                    "locate code before reading whole files."
                ),
                input_schema={
                    "type": "object",
                    "properties": {
                        "query": {"type": "string"},
                        "path": {"type": "string", "default": "."},
                        "glob": {"type": "string", "default": "*"},
                    },
                    "required": ["query"],
                },
                handler=self.search,
            ),
            Tool(
                name="write_file",
                description="Create or overwrite a text file. Use for new files.",
                input_schema={
                    "type": "object",
                    "properties": {
                        "path": {"type": "string"},
                        "content": {"type": "string"},
                    },
                    "required": ["path", "content"],
                },
                handler=self.write_file,
                parallel_safe=False,
                requires_permission=True,
            ),
            Tool(
                name="edit_file",
                description=(
                    "Replace an exact, unique substring in an existing file. The "
                    "edit is rejected if the file changed since it was last read."
                ),
                input_schema={
                    "type": "object",
                    "properties": {
                        "path": {"type": "string"},
                        "old": {"type": "string"},
                        "new": {"type": "string"},
                    },
                    "required": ["path", "old", "new"],
                },
                handler=self.edit_file,
                parallel_safe=False,
                requires_permission=True,
            ),
            Tool(
                name="run_shell",
                description=(
                    "Run a single allowlisted shell command in the working "
                    "directory. Shell operators (&&, |, ;) are not supported."
                ),
                input_schema={
                    "type": "object",
                    "properties": {
                        "command": {"type": "string"},
                        "timeout": {"type": "integer", "default": 60},
                    },
                    "required": ["command"],
                },
                handler=self.run_shell,
                parallel_safe=False,
                requires_permission=True,
            ),
        ]

    def read_only_tools(self) -> list[Tool]:
        """The subset safe to hand to a sub-agent that should not mutate state."""
        return [t for t in self.tools() if not t.requires_permission]
