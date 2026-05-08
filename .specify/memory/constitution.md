<!--
## Sync Impact Report

Version change: (template — no prior version) → 1.0.0
Modified principles: N/A (initial ratification from template)
Added sections:
  - Core Principles (5 principles: Clean Code, TypeScript Strict Mode,
    Architecture Separation, Testing Discipline, Simplicity)
  - Technology Stack
  - Development Workflow
  - Governance
Removed sections: N/A
Templates requiring updates:
  - ✅ .specify/templates/plan-template.md — Constitution Check gates reference
    "[Gates determined based on constitution file]"; no edits required; gates will
    be derived from this document at planning time.
  - ✅ .specify/templates/spec-template.md — Requirement format compatible with
    new principles; no edits required.
  - ✅ .specify/templates/tasks-template.md — Task categorization compatible;
    no edits required.
  - ✅ .specify/templates/commands/ — Directory does not exist; skip.
  - ✅ README.md — File does not exist in project root; skip.
Follow-up TODOs:
  - TODO(PACKAGE_MANAGER): Confirm preferred package manager (npm / yarn / pnpm)
    before first feature spec is created.
-->

# tdahouse Constitution

## Core Principles

### I. Clean Code

All code MUST follow clean code principles:

- Names for variables, functions, classes, and modules MUST be meaningful and
  self-documenting; cryptic abbreviations are PROHIBITED.
- Functions MUST do one thing and one thing only; no hidden side effects beyond
  their stated purpose.
- Files MUST NOT exceed 300 lines; extract to smaller modules when approaching
  the limit.
- Dead code and commented-out blocks are PROHIBITED; version control is the
  history.
- Every exported function, class, or module MUST have a single, stated
  responsibility.

**Rationale**: Readable code reduces onboarding time, defect density, and
cognitive load across the full project lifecycle.

### II. TypeScript Strict Mode

TypeScript MUST be used in strict mode across all projects (frontend and
backend):

- `strict: true` MUST appear in every `tsconfig.json`; no exceptions.
- The `any` type is PROHIBITED; use `unknown` with type narrowing when the
  type is genuinely dynamic.
- All function parameters and return types MUST be explicitly typed.
- Object shapes MUST use interfaces; type aliases MUST be reserved for unions,
  intersections, and mapped types.
- Numeric magic values are PROHIBITED; use `const enum` or string literal
  unions instead.

**Rationale**: Strict typing surfaces bugs at compile time, serves as inline
documentation, and enables confident large-scale refactoring.

### III. Architecture Separation

The system MUST maintain clear boundaries between the frontend (mobile app)
and backend (API):

- The frontend MUST communicate with the backend exclusively through versioned
  API contracts (REST or GraphQL).
- Business logic MUST NOT live in UI components; it MUST be extracted to
  dedicated service or hook layers.
- Direct database access from the frontend is PROHIBITED.
- Shared types (DTOs, enums, contract interfaces) MUST live in a shared
  package or contract definition file; duplication across layers is
  PROHIBITED.

**Rationale**: Decoupled layers allow independent deployment, testing, and
team ownership without cascading breakage.

### IV. Testing Discipline

Automated tests are REQUIRED for all non-trivial logic:

- Unit tests MUST cover all service-layer functions and utility modules.
- Integration tests MUST cover all API endpoints and critical data flows.
- A feature is NOT considered complete until its acceptance scenarios have
  passing tests.
- Tests MUST be co-located with source or in a parallel `tests/` directory;
  orphaned test files are PROHIBITED.
- Flaky tests MUST be fixed or deleted; indefinite skipping is PROHIBITED.

**Rationale**: Tests are the safety net that lets the codebase evolve without
regressions and serve as living documentation of expected behaviour.

### V. Simplicity (YAGNI)

Complexity MUST be justified by a current, demonstrated need:

- Abstractions MUST NOT be built for hypothetical future requirements.
- Three similar inline expressions are preferable to a premature helper.
- Dependencies MUST be added only when the need is clear and hand-rolling the
  solution would be materially worse.
- Performance optimizations MUST be driven by measured profiling data, not
  speculation.

**Rationale**: Unnecessary complexity is a liability. Simple code is easier
to maintain, test, debug, and hand off.

## Technology Stack

- **Language**: TypeScript (strict mode) across all layers.
- **Frontend**: React Native (mobile — iOS and Android targets).
- **Backend**: Node.js API (framework selected per feature planning, e.g.,
  NestJS, Fastify, or Express).
- **Testing**: Jest for unit and integration tests; Detox or equivalent for
  mobile end-to-end tests.
- **Package manager**: TODO(PACKAGE_MANAGER): confirm preferred package
  manager (npm / yarn / pnpm) before first feature spec.
- **Shared contracts**: Shared TypeScript package or dedicated contract
  definitions directory shared between frontend and backend.

## Development Workflow

- Feature branches MUST branch from `main` and follow the naming convention
  `###-feature-name`.
- All code MUST pass linting (`eslint`) and type-checking (`tsc --noEmit`)
  before a pull request is opened.
- Pull requests MUST include passing tests and a description of which
  acceptance scenarios were validated.
- Breaking changes to any API contract MUST be versioned and documented in
  the spec before the breaking change is merged.
- Commits MUST be atomic and descriptive; "WIP", "fix", or "misc" commits
  are PROHIBITED on `main`.

## Governance

This constitution supersedes all other practices, prior conventions, and
individual preferences. Amendments require:

1. A written rationale explaining what changes and why.
2. A version increment following semantic versioning rules:
   - **MAJOR**: Backward-incompatible principle removals or redefinitions.
   - **MINOR**: New principle or section added or materially expanded.
   - **PATCH**: Clarifications, wording, or non-semantic refinements.
3. `LAST_AMENDED_DATE` MUST be updated to the ISO date of the change.
4. All dependent templates (plan, spec, tasks) MUST be reviewed and updated
   to reflect the amendment before it is ratified.

All code reviews MUST verify compliance with the Core Principles above.
Violations MUST be documented in the feature plan's Complexity Tracking table
with explicit justification. Runtime development guidance is in `CLAUDE.md`.

**Version**: 1.0.0 | **Ratified**: 2026-05-07 | **Last Amended**: 2026-05-07
