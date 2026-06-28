# Companies to Study for Building an HR/IT AI Agent

> Source: Crunchbase Unicorn Board (last updated 06/27/2026). This filters the
> ~1,800-company list down to the SaaS companies most worth studying if you are
> building an AI agent that automates **HR and/or IT** work (onboarding,
> helpdesk/service-desk, provisioning, payroll/benefits questions, recruiting,
> access management, etc.).
>
> For each company: valuation, what they do, and **what to actually study** from
> them for your agent.

---

## Tier 0 — The blueprint companies (HR + IT unified in one platform)

These two are the closest existing thing to "HR/IT in one system." Study their
data models, onboarding/offboarding workflows, and how they tie a *person* to
their *payroll, apps, and devices*. This is the spine of an HR/IT agent.

| Company | Val | Why study it |
|---|---|---|
| **Rippling** | $17B | The single most relevant company. Unifies HRIS + payroll + IT (device/MDM, app/SSO provisioning) + spend on one employee graph. Study how one "hire" event cascades into payroll, app access, and a shipped laptop — that workflow *is* your agent's job. |
| **Deel** | $17B | Global payroll/EOR/contractor management that has expanded into IT device management (Hofy acquisition). Study cross-border compliance + the HR↔IT bridge. |

---

## Tier 1 — AI agent platforms & infra (how the agent layer is actually built)

Study these for the *agent mechanics*: retrieval/grounding, tool-calling,
guardrails, escalation/deflection, eval, and human handoff.

| Company | Val | Why study it |
|---|---|---|
| **Glean** | $7B | Closest model to an internal HR/IT helpdesk assistant: enterprise search + permissions-aware RAG + agents grounded on company knowledge (Workday, ServiceNow, Slack, etc.). Study connectors, permissions enforcement, and answer grounding. |
| **Sierra** | $16B | Bret Taylor's conversational AI agent platform. Study agent orchestration, guardrails, and outcome-based design. |
| **Decagon** | $5B | AI customer-support agents focused on autonomous resolution. Study deflection rate, resolution workflows, and confidence/escalation. |
| **Cresta** | $2B | Contact-center AI (real-time agent assist + automation). Study intent detection and agent-assist UX. |
| **Parloa** | $3B | Conversational AI for service; strong on voice. Study multi-channel (voice + chat) service automation. |
| **ASAPP** | $2B | Contact-center AI/automation. Study large-scale ticket automation. |
| **Resolve.ai** | $2B | AI SRE / IT-operations agent (incident investigation). Study autonomous IT-ops reasoning — directly relevant to the "IT" half. |
| **Writer** | $2B | Full-stack enterprise generative-AI platform with governance. Study how regulated enterprises deploy LLM apps safely. |
| **Cohere** | $7B | Enterprise LLM provider (private deployment, RAG). Study enterprise model deployment/security posture. |
| **LangChain** | $1B | Agent framework + observability (LangSmith). Study agent tooling, tracing, and eval patterns. |
| **Cognition** | $26B | Devin — autonomous coding agent. Study long-horizon autonomous task execution (relevant to IT automation). |
| **Adept AI** | $1B | Action/agent models that operate software UIs. Study "agent that clicks through apps" for legacy IT systems with no API. |
| **EliseAI** | $2B | Vertical AI agent (housing → healthcare). Study how a *vertical* AI agent goes to market and stays in-domain. |

---

## Tier 2 — HR core platforms (HRIS): domain model + system of record

Your agent must read/write these. Study their data models, APIs, and the
events (hire, promote, leave, terminate) that trigger downstream work.

| Company | Val | Niche |
|---|---|---|
| **Personio** | $9B | All-in-one HR for European SMB/mid-market |
| **Gusto** | $3B | US SMB payroll + HR + benefits |
| **Remote** | $3B | Global HR/payroll/EOR |
| **HiBob** | $3B | Modern HRIS ("Bob") for mid-market |
| **Factorial** | $3B | SMB HR suite (Spain/EU) |
| **SmartHR** | $2B | HR platform leader in Japan |
| **Employment Hero** | $2B | HR + payroll (Australia/SEA) |
| **Darwinbox** | $1B | Enterprise HCM (India/APAC) |

---

## Tier 3 — Talent acquisition & recruiting AI (high-value agent use cases)

Recruiting is where "HR AI" is most mature. Study screening, matching, sourcing,
and candidate chatbots — directly reusable agent patterns.

| Company | Val | Why study it |
|---|---|---|
| **Eightfold AI** | $2B | AI talent-intelligence (skills graph, matching, internal mobility). The most "AI-native" HR company on the list. |
| **Phenom** | $1B | Talent-experience platform with chatbots, screening, and candidate/employee assistants. |
| **SeekOut** | $1B | AI sourcing/recruiting + talent analytics. |
| **Beamery** | $1B | Talent CRM + AI skills/matching. |
| **iCIMS** | $3B | Enterprise ATS — the system of record recruiting agents must integrate with. |
| **Handshake** | $4B | Early-career talent marketplace + AI. |
| **Karat** | $1B | Technical-interview-as-a-service; study structured assessment automation. |
| **Turing** | $2B | AI-vetted developer hiring/matching. |
| **Andela** | $2B | Global tech-talent marketplace. |

---

## Tier 4 — Performance, engagement, analytics, comp & learning

The "people data" your agent reasons over, plus adjacent workflows.

| Company | Val | Niche |
|---|---|---|
| **BetterUp** | $5B | AI-enabled coaching at scale |
| **Lattice** | $3B | Performance / OKRs / engagement (+ HR AI) |
| **Culture Amp** | $2B | Employee engagement & people analytics |
| **Visier** | $1B | People analytics / workforce intelligence (great "reasoning data" source) |
| **Pave** | $2B | Real-time compensation benchmarking |
| **Degreed** | $2B | Learning experience platform |
| **Multiverse** | $2B | Apprenticeships / skills training |
| **Guild** | $4B | Employer-funded education & upskilling |
| **MindTickle** | $1B | Sales readiness / enablement & training |
| **Workhuman** | $1B | Recognition & rewards |
| **Awardco** | $1B | Recognition & rewards |
| **Staffbase** | $1B | Employee communications/intranet |
| **Deputy** | $1B | Frontline workforce scheduling/time |

---

## Tier 5 — Payroll, EOR, benefits, staffing, compliance

Operational HR plumbing + compliance automation an agent must trigger.

| Company | Val | Niche |
|---|---|---|
| **Papaya Global** | $4B | Global payroll/payments platform |
| **G-P / Globalization Partners** | $4B | Employer of Record (EOR) |
| **Oyster** | $1B | Global employment/EOR |
| **DailyPay** | $2B | Earned-wage access |
| **Checkr** | $5B | Background checks (compliance automation — onboarding gate) |
| **Wellhub (Gympass)** | $2B | Employee wellness benefits |
| **Job&Talent** | $1B | Staffing marketplace |
| **IntelyCare / Clipboard Health / Incredible Health / ShiftKey** | $1–2B | Healthcare workforce staffing (vertical labor marketplaces) |

---

## Tier 6 — IT / ITSM / endpoint / identity / automation (the "IT" half)

Study these for device management, provisioning/deprovisioning, identity,
service-desk, and the integration/automation layer an agent acts through.

| Company | Val | Why study it |
|---|---|---|
| **NinjaOne** | $12B | Endpoint management / RMM / patching. Core "manage every device" layer for IT automation. |
| **Tanium** | $9B | Endpoint management + security at scale. Study real-time endpoint visibility/control. |
| **1Password** | $7B | Identity/access & secrets. Study access provisioning + enterprise password/identity. |
| **JumpCloud** | $3B | Cloud directory: unified identity, SSO, device + user provisioning. Directly the IT-onboarding engine. |
| **Electric** | $1B | IT support/management for SMBs — onboarding, app/device provisioning, helpdesk. One of the most HR/IT-agent-adjacent companies. |
| **Nerdio** | $1B | Virtual desktop / Azure & Microsoft 365 management. |
| **Pax8** | $2B | Cloud-software marketplace for MSPs (IT procurement/provisioning). |
| **Automation Anywhere** | $7B | RPA — study how legacy systems get automated without APIs. |
| **Workato** | $6B | iPaaS / workflow automation — the integration glue that lets an agent act across HR + IT systems. |
| **Harness** | $6B | Software delivery / DevOps automation. |
| **DevRev** | $1B | AI-native support + dev workflow platform. |

---

## Tier 7 — Security & compliance (frequently inside IT-agent scope)

| Company | Val | Why study it |
|---|---|---|
| **Vanta** | $4B | Compliance automation (SOC 2, access reviews, offboarding evidence). Relevant to IT access governance. |
| **Drata** | $2B | Compliance automation / continuous control monitoring. |

---

## Recommended short list (if you only study 8)

1. **Rippling** — the HR+IT unified data model & onboarding cascade (your spine).
2. **Glean** — permissions-aware RAG assistant over enterprise knowledge (your brain).
3. **Sierra** / **Decagon** — agent orchestration, guardrails, deflection/escalation (your agent loop).
4. **Eightfold AI** — the most AI-native HR domain application (HR reasoning).
5. **JumpCloud** or **Electric** — IT identity + provisioning/deprovisioning (the IT half).
6. **Workato** — the integration/automation layer your agent executes actions through.
7. **Resolve.ai** — autonomous IT-ops agent reasoning.
8. **Vanta** — access governance / offboarding compliance.

### How the pieces map to an HR/IT agent architecture
- **System of record / actions:** Rippling, JumpCloud, Personio, iCIMS, Gusto
- **Knowledge & answers (RAG):** Glean
- **Agent loop (plan → act → escalate):** Sierra, Decagon, Resolve.ai
- **Action execution / integrations:** Workato, Automation Anywhere, Adept
- **Domain intelligence:** Eightfold (talent), Visier (analytics), Pave (comp)
- **Governance / compliance:** Vanta, Drata, Checkr
