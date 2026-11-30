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

This is **not a chat application** and **not a BI tool**. It is a complete three-tier business web application:
the user works with a normal client GUI, with forms to enter and edit data, choices, statistics computed from the
data, filterable tables and downloadable reports. Only the backend changes: every feature is backed by a skill.

Reporting is the **first proof case**, because it is read-only and easy to verify. It is not the end goal.

![AI_native_capabilities_architecture-AI-driven reporting architecture.drawio.png](diag/AI_native_capabilities_architecture-AI-driven%20reporting%20architecture.drawio.png)

## Architecture

### Frontend (e.g. Angular)
A classic client application with forms, dropdowns/choices and data tables with filters.
Every user action is a **typed REST call**. There is no free-text prompt and no intent guessing.

### API (Quarkus REST)
A standard Quarkus REST API. **The endpoint determines the skill**, for example
`POST /api/features/{skill}` with a typed request DTO:
- `POST /api/features/create-order` (data entry form)
- `POST /api/features/order-statistics` (computed statistics)
- `POST /api/features/monthly-report` (report / export)

The API validates the inputs, checks permissions, **selects the skill**, and passes it to the agent orchestrator
together with the parameters and the context (user, tenant, locale). This part stays fully under our control.

### Agent orchestrator
Executes the selected skill: plans the steps, calls the allowed tools, and assembles the result. It never chooses
the skill itself.

### Skills (business rules)
Versioned files in this repository. Each one describes:
- the business rules, written directly from the Jira description
- the tools the skill is allowed to use
- the input contract (parameters) and the output contract (fields, types, template placeholders)

There are three kinds of skills:
- **Command skills** (write): validation rules, derived fields, and which entity is created or updated.
  Example: *create-order*.
- **Query / statistics skills** (read + compute): KPIs, aggregations, formulas.
  Example: *order-statistics*.
- **Report skills**: field definitions (where each field is located, or whether it is a concatenation or calculated
  from other fields), filters and template. Example: *monthly-report*.

### Controlled tools
Deterministic, governed building blocks used by the agent. Skills define *what* to do; tools do it.

**Read tools**
- validated, read-only query execution with row limits
- deterministic calculations and aggregations for statistics
- file creation (CSV / XLSX / PDF)

**Write tools**
- typed commands per entity (e.g. `createOrder`). There are no raw SQL writes.
- transactions and idempotency keys (no duplicated writes on retry)
- an audit log of every change

**All tools:** permission and tenant checks.

**Principle: constraints are enforced in the tools, not in the prompts.**

### Data model (owned by the client)
The data model is **defined by hand**: SQL `CREATE TABLE` scripts with all constraints (keys, foreign keys, checks,
indexes). This is the proprietary core of the client's application and the source of truth. The agent reads it,
but never defines or changes it.

For writes, these constraints are the **last line of defence**: whatever the agent does, the database rejects
invalid data.

### Output
- JSON for forms, statistics and tables in the UI
- CSV / XLSX / PDF exports with a download link
- an audit trail for every run

## Design principles

- **The agent plans, the tools move the data.** The LLM never handles bulk rows. It chooses or writes a validated
  query, and the tools stream the results directly into the response or file writer. Splitting big reports into
  parallel workers, to reach a given generation time, is a tool feature.
- **Shared types and contracts.** Specific files or types (column definitions, PDF templates with placeholders)
  give everyone a common understanding and make the answers consistent and displayable.
- **Validate before returning.** Every result is checked against the output contract. If the check fails, the agent
  retries or returns a clear error.
- **Writes are stricter than reads.** The agent only *proposes* a command. The write tools validate it, and the
  database constraints enforce it. If needed, the user confirms in the UI first (preview before save).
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
   └─ not OK → the PO/BA/Testing could slightly adjusts the skill (with AI-assisted prompt help) → rerun
```

The goal is that the PO can own the whole loop. When a test fails, they only have to refine the skill wording.

**Governance** (because editing a skill is effectively programming):
- skills are versioned in git, and changes go through review
- the full acceptance test suite runs on **every** skill change, to catch regressions in other features
- tests are deterministic: given this data and these inputs, we expect exactly this output

## Concrete example: a monthly report

1. In the UI, the user fills in a form: period, filters, output format.
2. The frontend calls `POST /api/features/monthly-report` with these parameters.
3. The agent runs the *monthly-report* skill, which defines:
   - the rows and columns needed in the exported file
   - the filter parameters
   - the PDF template whose placeholders have to be filled
4. The agent resolves the period, gathers the data in the most efficient way through the controlled tools, transforms
   it according to the known types and puts the right data in the right placeholders.
5. The result is shown in a filterable table in the UI and can be downloaded as CSV / XLSX / PDF.

## How is this different from BI tools (Apache Superset, Metabase)?

BI tools already do filterable tables, charts and exports very well. This project targets something else.

A full GUI client oriented application backed with an api full of skills, agents and tool to use.

They can complement each other: a BI semantic layer (datasets, metrics) could become one of the controlled read
tools.

## How we answer the question (evaluation)

We build the same features twice, one of each kind:
- a **data entry form** (command skill)
- a **statistic** (query / statistics skill)
- a **report** (report skill)

The two versions:
- **Baseline**: a classic Quarkus implementation (service + data-access layer)
- **AI-driven**: the generic API + agent + skill

We then compare:
- **Correctness**: diff of the outputs
- **Data integrity** (for writes): constraint violations, rejected or duplicated writes
- **Latency**: response / generation time
- **Cost** per run
- **Reproducibility**: same result over N runs
- **Lead time**: from Jira story to passing acceptance tests

## Planned stack

- **Frontend**: Angular
- **Backend**: Quarkus (standard REST API)
- **Database**: relational, with hand-written DDL scripts and constraints
- **AI**: agent + skills (provider to be defined)
- **Diagrams**: draw.io sources in `diag/`

## Getting started

The current version is a minimal skeleton: an Angular page with one button that calls the Quarkus API and shows a
welcome message. `GET /api/welcome` is the placeholder for the first skill-backed endpoint.

**Prerequisites:** Java 21 and Maven 3.9 (versions pinned in `.tool-versions` for asdf), Node 24 / npm.

```bash
# Terminal 1: backend on http://localhost:8080
cd backend
./mvnw quarkus:dev

# Terminal 2: frontend on http://localhost:4200 (proxies /api to the backend)
cd frontend
npm install
npm start
```

Open http://localhost:4200 and click **Say hello**.

**Tests:** `cd backend && ./mvnw test` and `cd frontend && npm test`.

## Roadmap

0. Skeleton: Angular page → Quarkus `GET /api/welcome` ✅
1. README and architecture diagram
2. Data model (DDL) and seed data
3. Baseline report (classic implementation)
4. Quarkus agent endpoint and first report skill
5. First command skill (data entry form) and first statistics skill
6. Angular UI (forms, statistics, filterable tables)
7. Acceptance tests derived from Jira stories
8. Evaluation and conclusions

still to translate in draw.io:

┌──────────────────────────────────────────────┐
│ Angular UI  (forms · choices · tables)       │
│ "Report A" · param b · param c               │
└──────────────────────┬───────────────────────┘
│ POST /api/reports/report-a {b, c}
┌──────────────────────▼───────────────────────┐  ┐
│ Quarkus API  (controlled)                    │  │ CONTROLLED
│ validate · permissions · select skill        │  │ (deterministic
└──────────────────────┬───────────────────────┘  │  code)
│ skill "report-a" + {b, c} + context
┌──────────────────────▼───────────────────────┐  ┐
│ Agent Orchestrator                           │  │
│ executes the selected skill                  │  │ AI-DRIVEN
└───────┬──────────────────────────────┬───────┘  │
│ reads                        │ uses     │
┌───────▼──────────────┐   ┌───────────▼───────┐  │
│ Report Skill A       │   │ Controlled Tools  │  ┐
│ fields:              │   │ query · calculate │  │ CONTROLLED
│  · source table.col  │   │ write CSV/XLSX/PDF│  │
│  · concat            │   │ permissions       │  │
│  · calculated        │   └─────────┬─────────┘  │
│ rules · template     │             │ read-only  │
└───────▲──────────────┘   ┌─────────▼─────────┐  │
│                  │ Database          │  │
Jira story / PO          │ client-owned DDL  │  │
└───────────────────┘  │
...
Report generated → download link → UI

## License

Copyright 2026 Frédéric Nell

Licensed under the [Apache License, Version 2.0](LICENSE).
