# Smart Campus Room Availability Checker

Team repository for **AI-Driven Software Engineering, Practice #13: Team Workflow and Collaboration** (KBTU).
It continues the Smart Campus project from Practices #09 to #12 and is used to practice the full cycle:
issue, branch, commit, pull request, code review, tests and a safe merge.

The app decides whether a fictional campus room is **Available** or **Unavailable** for a requested
interval. It never creates, saves or changes a booking. All rooms, bookings and people are fictional.

## Team

| Member | GitHub | Role in this practice |
|---|---|---|
| Radmir Assimzhanov (24B031653) | [@asimzhanovvv](https://github.com/asimzhanovvv) | Author (code change for Issue #1, opens the PR) |
| Nizhat Yussupzhanov | [@Nizhatt](https://github.com/Nizhatt) | Reviewer and test owner (regression test for Issue #2, PR review) |

## Tech stack

React 18, TypeScript, Vite 5, Tailwind CSS, Vitest. No backend, no database, no API keys.

## Setup

Requirements: Node.js 18 or newer and npm.

```bash
git clone https://github.com/asimzhanovvv/smart-campus-team-workflow.git
cd smart-campus-team-workflow
npm ci
npm run dev        # opens the app on http://localhost:5173
```

## Tests and checks

```bash
npm test               # Vitest, all unit tests (same as: npx vitest run)
npm run typecheck      # TypeScript, no emit
npm run lint           # ESLint
npm run build          # production build into dist/
```

Baseline (commit before any Practice #13 change): **91 tests passed**, typecheck, lint and build pass.

## Shared acceptance criteria

- **AC1** start time is in the future.
- **AC2** duration is > 0 and <= 120 minutes.
- **AC3** overlapping bookings are unavailable (touching end points are allowed).
- **AC4** a blocked room is unavailable.
- **AC5** the result is clear; bookings remain unchanged.
- **AC6** invalid inputs show understandable feedback.

## Project structure

```
src/
  App.tsx                     page with the original checker and the Practice 12 checker
  data.ts                     fictional rooms and bookings (do not edit)
  lib/validation.ts           original deterministic rules (minutes after midnight)
  lib/bookingRules.ts         small rule predicates
  lib/p12/contract.ts         Practice 12 contract: types, limits, frozen fictional bookings
  lib/p12/rules.ts            Practice 12 checker: checkP12(input) -> { available, reasonCode, message }
  lib/p12/*.test.ts           Vitest tests for the checker
  lib/explain/                mock "explain" feature (no real AI calls)
  components/                 presentation only
AGENTS.md                     rules for humans and AI agents working in this repository
```

## Team workflow

1. Every change starts with an issue (problem, current vs expected behaviour, acceptance criteria, owner, labels).
2. Work happens on a feature branch, for example `fix/duration-feedback`. Nobody pushes changes directly to `main`.
3. Commit messages reference the issue (`#1`, `#2`).
4. A pull request describes the problem, changed files, test evidence and risks, and links the issues.
5. A teammate reviews it. The author never approves their own PR.
6. Merge only after human approval and passing tests. If a gate fails, the PR stays open and the blocker is documented.

## Safety rules

- Fictional data only, no secrets in the repository (`.env*` files are ignored).
- Booking decisions and fixture bookings must not change in a feedback-only fix.
- AI assistants may review a diff in read-only mode; every AI finding is verified by a human before it is accepted.
