# agent-harness

A small but real **tool-using agent harness** built on the Claude API — a
stripped-down "Claude Code"-style loop you can read in an afternoon. It exists
to demonstrate the parts that make an agent harness an agent harness:

- a **model-driven tool-call loop** written by hand (not the SDK tool-runner),
  so the harness keeps the interception points,
- a **typed tool surface** with JSON-schema definitions and structured tool use,
- **permission gating** for mutating / outward-facing actions,
- **context management** (tool-result truncation + a compaction seam),
- **sub-agent fan-out** with isolated context.

It targets the latest Claude model (`claude-opus-4-8`) with adaptive thinking.

## Install

```bash
cd agent-harness
python -m venv .venv && source .venv/bin/activate
pip install -e .            # or: pip install -r requirements.txt
export ANTHROPIC_API_KEY=sk-ant-...   # or: ant auth login
```

## Run

```bash
python -m agent "summarize what this project does" -C .
python -m agent "add a docstring to the top of utils.py" -C ../some/repo
python -m agent "find every TODO and list them" --yes        # auto-approve tools
```

Flags: `-C/--workdir`, `--model`, `--max-turns`, `--effort`, `--yes`
(non-interactive), `--no-subagents`.

By default, mutating tools (`write_file`, `edit_file`, `run_shell`) prompt for
confirmation before they run.

## Test

The loop is fully testable **without an API key** — a scripted fake client
stands in for the model:

```bash
pip install pytest
pytest
```

## Architecture

```
agent/
  llm.py       LLMClient protocol + AnthropicClient (streaming, adaptive thinking)
  tools.py     ToolKit: read/write/edit/list/search/run_shell, schemas, gating
  context.py   tool-result truncation + Conversation compaction
  harness.py   the manual agent loop + sub-agent fan-out
  cli.py       `python -m agent "..."`
tests/         scripted-client tests, no network required
```

### Context-engineering decisions (the interesting part)

These are the choices a reviewer actually cares about — each is a deliberate
trade-off, called out where it lives in the code.

**Dedicated tools over a single `bash`.** A bash string is opaque: the harness
can't tell a parallel-safe `grep` from a destructive `rm`, can't enforce a
staleness check before an edit, and can't render an action-specific
confirmation. Each action is a typed tool (`tools.py`) so the harness gets an
interception point — gate it, audit it, mark it parallel-safe. `run_shell`
still exists for breadth, but behind an allowlist and a permission gate.

**Manual loop, not the tool-runner.** The SDK's tool-runner would hide exactly
the seams this project is about. The loop in `harness.py` owns permission
decisions, tool-result truncation, usage accounting, compaction, and
`pause_turn` handling — all of which the runner abstracts away.

**Tool-result truncation.** A single large tool result (a 5 MB file, a noisy
log) should not evict the rest of the conversation. `truncate_tool_result`
caps each result and keeps the head and tail — the most useful parts — while
bounding token cost (`context.py`).

**A compaction seam, not a clever compactor.** `Conversation.maybe_compact`
drops the oldest turns once the transcript passes a token budget. The
implementation is intentionally simple and lossy; the point is that the loop
has a *defined place* where server-side compaction or an LLM summariser would
slot in.

**Staleness-checked edits.** `edit_file` records each file's mtime at read time
and refuses to edit if the file changed underneath the agent — an invariant a
bash tool fundamentally cannot enforce.

**Sub-agent fan-out with context isolation.** `spawn_subagent` runs a fresh
`Agent` with a read-only tool subset and its own conversation, returning only
its summary to the parent. Independent investigations stay out of the main
transcript. Delegation is capped at one level.

**Adaptive thinking + effort.** The model layer uses `thinking: adaptive` with
`effort` rather than a fixed token budget, and streams responses so long
agentic turns don't trip the SDK's HTTP timeout (`llm.py`).

## What this is not

A production runtime. There's no sandboxing of `run_shell` beyond an allowlist,
no retry/backoff policy, and the compactor is a stub. Those are the obvious
next steps — and good follow-on portfolio work (e.g. bolting a guardrails layer
in front of the model, or swapping the stub compactor for server-side
compaction).
