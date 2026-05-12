# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**tdahouse** is a personal household chore management app that allows grouping tasks and sharing groups with other users.

Architecture: **React Native + Expo** (iOS + Android, `expo-router` file-based routing) + **NestJS backend API** + **PostgreSQL 16** (via TyoeORM). All code uses **TypeScript strict mode**. Backend runs in Docker; frontend runs natively via Expo CLI during development but will be available on Google and Apple app stores.

The frontend lives under the `mobile` folder. The backend will live under `backend/`. Shared TypeScript types live in `shared/types/` (path-aliased as `@shared` in both tsconfig files).

## Spec-Driven Development Workflow

This project uses [Spec Kit](https://github.com/speckit) for spec-driven development. All features flow through this sequence of slash commands before any implementation:

```
/speckit-constitution   → Define/update project principles (once, or when governance changes)
/speckit-specify        → Write feature spec from a description
/speckit-clarify        → Resolve ambiguities in the spec (interactive Q&A, max 5 questions)
/speckit-plan           → Generate implementation plan, research, data model, contracts
/speckit-tasks          → Generate dependency-ordered task list
/speckit-implement      → Execute tasks one by one
/speckit-analyze        → Cross-artifact consistency check (run before implementation)
```

Supporting commands:

```
/speckit-checklist      → Generate a custom checklist for the current feature
/speckit-taskstoissues  → Sync tasks to GitHub Issues
```

## Key File Locations

| Path                                     | Purpose                                                         |
| ---------------------------------------- | --------------------------------------------------------------- |
| `.specify/memory/constitution.md`        | Project governance & non-negotiable principles                  |
| `.specify/feature.json`                  | Active feature directory pointer (used by all speckit commands) |
| `.specify/extensions.yml`                | Git hook configuration (auto-commit, branch creation triggers)  |
| `.specify/extensions/git/git-config.yml` | Branch numbering strategy (currently: sequential)               |
| `specs/<NNN>-<name>/spec.md`             | Feature specification                                           |
| `specs/<NNN>-<name>/plan.md`             | Implementation plan                                             |
| `specs/<NNN>-<name>/tasks.md`            | Task list                                                       |

## Constitution Summary

The full constitution is at `.specify/memory/constitution.md` (v1.0.0). Key non-negotiables:

- **TypeScript strict mode** everywhere: `strict: true` in all `tsconfig.json` files; `any` is prohibited.
- **Architecture separation**: frontend communicates with backend only through versioned API contracts; no business logic in UI components; shared types live in one shared package — no duplication.
- **Files ≤ 800 lines**; functions do one thing; no dead code.
- **Tests required** for all non-trivial logic: unit tests for service layer, integration tests for all API endpoints.
- **YAGNI**: no speculative abstractions; optimizations require measured data.

Violations must be documented in the plan's Complexity Tracking table.

## Feature Branch Convention

Branches use sequential numbering: `001-feature-name`, `002-feature-name`, etc. The active feature directory is always in `.specify/feature.json`. Prerequisites script resolves all paths:

```bash
bash .specify/scripts/bash/check-prerequisites.sh --json --paths-only
```

## Existing Frontend Structure

The Expo app is already bootstrapped. Key files:

- `mobile/app/(tabs)/index.tsx` — Home tab (to become daily chore list)
- `mobile/app/_layout.tsx` — Root layout (auth guard goes here)
- `mobile/constants/theme.ts` — Colors + fonts (needs update to DESIGN.md tokens; see `research.md` for rpx→pt conversion table)
- `mobile/hooks/` — Custom hooks (add `use-chores.ts`, `use-auth.ts`)
- `mobile/components/ui/` — Shared primitives

## Design System

`DESIGN.md` defines the visual language: teal-coral-gold palette, 8pt base spacing, pill buttons, colored-glow shadows. When building UI components, always reference `DESIGN.md` for colors, typography, spacing, border-radius, and shadow values. The rpx→StyleSheet conversion: font sizes halved (e.g., 28rpx body → 14pt), spacing and radii used 1:1 (8rpx → 8), touch targets minimum 72pt height. Should be used for email templates and any visual stuff the backend might have to handle.

## Active Feature

<!-- SPECKIT START -->

**012-activity-history** (branch: `012-activity-history`) — planning complete (2026-05-11)

- Plan: `specs/012-activity-history/plan.md`
- Spec: `specs/012-activity-history/spec.md`
- Research: `specs/012-activity-history/research.md`
- Data Model: `specs/012-activity-history/data-model.md`
- API Contracts: `specs/012-activity-history/contracts/api.md`
- Quickstart: `specs/012-activity-history/quickstart.md`
- Next step: `/speckit-tasks`
<!-- SPECKIT END -->
