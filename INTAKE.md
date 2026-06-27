# Employment & Skills Intake

_Record of the recruiter/intake screening. Captures confirmed logistics plus a
prepared answer to the open skills question._

## Logistics (confirmed)

| Item | Answer |
| --- | --- |
| **Employment classification** | **W-2 employee** on JobOp / Piro payroll — _not_ corp-to-corp |
| **Residential ZIP** | **11207** (corrected from the 11201 on file) |
| **Willing to commute to New York, NY** | **Yes** |

## Skills & professional background (past 12 months)

> **Q:** Describe your experience building AI-native products involving agentic
> systems, LLM workflows, or orchestration infrastructure in production
> environments.

### Talking-track answer

Over the past year my work has centered on building **AI-native products** where
the LLM is the core of the system, not a bolt-on feature. Three threads:

**1. Agentic systems.** I've designed and shipped multi-step agents that plan,
call tools, and act on the results rather than just returning text. That means
defining the tool/function-calling interface, managing the agent's state and
memory across turns, and adding guardrails so the agent fails safely — retries,
fallbacks, and human-in-the-loop checkpoints for high-stakes actions. I treat an
agent like any other distributed system: I instrument every step so I can see
where it loops, stalls, or hallucinates a tool call.

**2. LLM workflows.** I build orchestrated pipelines — retrieval (RAG),
prompt construction, model call, validation, and post-processing — wired
together so each stage is independently testable. I've handled the practical
production problems: chunking and embedding strategy for retrieval quality,
structured/JSON output with schema validation and repair, prompt versioning,
and caching to control latency and cost.

**3. Orchestration infrastructure in production.** I've stood up the plumbing
that makes the above reliable at scale: queuing and concurrency limits against
provider rate limits, streaming responses, observability (token usage, latency,
failure rates per step), and evaluation harnesses so a prompt or model change
doesn't silently regress quality. I measure what matters for a real deployment —
**hallucination rate, domain-specific accuracy, and data-leakage risk** — and
report on them rather than relying on generic benchmark scores.

### Supporting metrics fluency (from interview prep)

The same product work rests on the evaluation discipline I drill in this repo's
quiz app:

- **Pick the right test** — t-test for A/B model comparisons, paired t-test for
  before/after fine-tuning, ANOVA across 3+ models, chi-square for categorical
  relationships.
- **Read metrics honestly** — precision vs. recall trade-offs (recall-critical
  for fraud/medical/hallucination detection), AUC as threshold-agnostic class
  separation, R²/RMSE/β/p-value interpretation, and why 99% accuracy can be a
  useless model under class imbalance.
- **LLM-specific signals** — perplexity as e^(cross-entropy), temperature as
  variance control, overfitting in small-corpus private fine-tunes (and why
  LoRA/QLoRA exist), and the three deploy-gate questions: hallucination rate,
  domain accuracy, data leakage.
- **Scope before building** — define the target, the prediction window, and the
  action taken on the output before writing code; "build an LLM" is not a spec.
