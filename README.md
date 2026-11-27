# ai-driven-architecture

> Classic UI, classic API, but the business logic lives in **AI-executed skills**.

**The question we want to answer:**

> Can I replace feature-specific backend code with a generic API that executes a predefined Skill using an AI agent, and still produce useful, reliable results?

## Introduction

A standard web application is built in layers: a frontend, a backend API, a service layer and a data-access layer.
The main idea of this AI-driven architecture is to keep the frontend and the API, and to **replace the service and
data-access layers with a set of well-defined skills** executed by an AI agent.

```
Classic:     Angular UI → Quarkus API → Service layer → Data-access layer → Database
AI-driven:   Angular UI → Quarkus API → Agent + Skill → Controlled tools  → Database
```

The business logic does not disappear. It is **moved** into skills (business rules), tool contracts and output
definitions, all written in a form that the product owner can read and maintain.

This is **not a chat application**. The user works with a normal client GUI: forms, choices, and tables with
filters. Only the backend changes.

![AI_native_capabilities_architecture-AI-driven reporting architecture.drawio.png](diag/AI_native_capabilities_architecture-AI-driven%20reporting%20architecture.drawio.png)

## Architecture

### Frontend (e.g. Angular)
A classic client application with forms, dropdowns/choices and data tables with filters.
Every user action is a **typed REST call**. There is no free-text prompt and no intent guessing.

### API (Quarkus REST)
A standard Quarkus REST API. **The endpoint determines the skill**, for example
`POST /api/reports/{skill}` with a typed request DTO. The API validates the inputs and hands the work to the agent,
together with the selected skill.

### Agent orchestrator
Runs the selected skill: plans the steps, calls the allowed tools, and assembles the result.

### Skills (business rules)
Versioned files in this repository. Each one describes:
- the business rules, written directly from the Jira description
- the tools the skill is allowed to use
- the input contract (parameters) and the output contract (columns, types, template placeholders)

Examples: *Query Data*, *Resolve Period*, *Generate CSV*.

### Controlled tools
Deterministic, governed building blocks used by the agent:
- read-only database access
- validated query execution with row limits
- permission and tenant checks
- file creation (CSV / XLSX / PDF)

**Principle: constraints are enforced in the tools, not in the prompts.**

### Data model (owned by the client)
The data model is **defined by hand**: SQL `CREATE TABLE` scripts with all constraints (keys, foreign keys, checks,
indexes). This is the proprietary core of the client's application and the source of truth. The agent reads it,
but never defines or changes it.

### Output
- JSON for the tables in the UI
- CSV / XLSX / PDF exports
- an audit trail and a downloadable result

## Design principles

- **The agent plans, the tools move the data.** The LLM never handles bulk rows. It chooses or writes a validated
  query, and the tools stream the results directly into the response or file writer. Splitting big reports into
  parallel workers, to reach a given generation time, is a tool feature.
- **Shared types and contracts.** Specific files or types (column definitions, PDF templates with placeholders)
  give everyone a common understanding and make the answers consistent and displayable.
- **Validate before returning.** Every result is checked against the output contract. If the check fails, the agent
  retries or returns a clear error.
- **Everything is auditable.** Each run records its inputs, the skill version, the executed queries and a result hash.

## From Jira to skill: the product owner workflow

A good Jira description already contains the business rules and the acceptance criteria. Instead of translating it
into code, we use it **directly as the skill**. This saves a lot of time between specification, implementation and
testing.

```
Jira story + acceptance criteria
        ↓
Skill file (business rules)
        ↓
Acceptance tests derived from the criteria
        ↓
Test run ── OK ──→ done
   │
   └─ not OK → the PO slightly adjusts the skill (with AI-assisted prompt help) → rerun
```

The goal is that the PO can own the whole loop. When a test fails, they only have to refine the skill wording.

**Governance** (because editing a skill is effectively programming):
- skills are versioned in git, and changes go through review
- the full acceptance test suite runs on **every** skill change, to catch regressions in other features
- tests are deterministic: given this data and these inputs, we expect exactly this output

## Concrete example: a monthly report

1. In the UI, the user fills in a form: period, filters, output format.
2. The frontend calls `POST /api/reports/monthly-report` with these parameters.
3. The agent runs the *monthly-report* skill, which defines:
   - the rows and columns needed in the exported file
   - the filter parameters
   - the PDF template whose placeholders have to be filled
4. The agent resolves the period, gathers the data in the most efficient way through the controlled tools, transforms
   it according to the known types and puts the right data in the right placeholders.
5. The result is shown in a filterable table in the UI and can be downloaded as CSV / XLSX / PDF.

## How we answer the question (evaluation)

We build the same report twice:
- **Baseline**: a classic Quarkus implementation (service + data-access layer)
- **AI-driven**: the generic API + agent + skill

We then compare:
- **Correctness**: diff of the outputs
- **Latency**: time to generate the report
- **Cost** per run
- **Reproducibility**: same result over N runs
- **Lead time**: from Jira story to passing acceptance tests

## Planned stack

- **Frontend**: Angular
- **Backend**: Quarkus (standard REST API)
- **Database**: relational, with hand-written DDL scripts and constraints
- **AI**: agent + skills (provider to be defined)
- **Diagrams**: draw.io sources in `diag/`

## Roadmap

1. README and architecture diagram
2. Data model (DDL) and seed data
3. Baseline report (classic implementation)
4. Quarkus agent endpoint and first skill
5. Angular UI (forms + filterable table)
6. Acceptance tests derived from a Jira story
7. Evaluation and conclusions
