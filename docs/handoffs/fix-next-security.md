# Handoff: fix/next-security

- Date: 2026-12-03
- Branch: `fix/next-security` (base: `main`)
- Status: READY FOR REVIEW

## Request and scope

The user asked for the project check findings to be fixed, and for the Claude/Codex review workflow to be set up before any change reaches `main`.

- In scope:
  - Upgrade Next.js 16.4.2 to 16.4.6. `next build` refused to finish on 16.4.2 because of known advisories (affected range 16.0.0–16.4.4).
  - Upgrade `eslint-config-next` to the matching 16.4.6.
  - `npm audit fix` without `--force`, which fixes `cross-spawn` (critical) and `minimatch` (moderate).
  - Remove a stray extra space before `<ImportedMonthsGrid` in `import-workspace.tsx`. The change was uncommitted and unintended.
  - Add the agent roles and release workflow to `AGENTS.md`, plus `docs/handoffs/TEMPLATE.md` (separate commit `chore: define Claude/Codex review workflow`). A follow-up commit makes Codex responsible for merging to `main` after approval, as the user asked.
- Out of scope (follow-ups):
  - `uuid` < 11.1.1 (moderate) via `exceljs`. `npm audit fix --force` would downgrade `exceljs` to 3.4.0, which is a breaking change. Wait for an `exceljs` release that updates `uuid`.
  - `THEME.md` (untracked, not on this branch). The user has not yet decided whether to keep it under `docs/` or delete it.
  - Next.js 16.5.0 minor upgrade.

## Changes

| File | Change |
|---|---|
| `package.json` | `next` and `eslint-config-next` pinned 16.4.2 → 16.4.6 |
| `package-lock.json` | Lockfile update from the upgrade and `npm audit fix` (cross-spawn 7.1.2, patched minimatch) |
| `src/features/printer-dashboard/presentation/import-workspace.tsx` | Line ~532: no net change from `main`; the stray whitespace edit in the working copy was removed, so this file does not appear in the branch diff |
| `AGENTS.md` | New section "Agent roles and release workflow" |
| `docs/handoffs/TEMPLATE.md` | New handoff template |
| `docs/handoffs/fix-next-security.md` | This file |

## Verification (Claude)

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass, 40/40 |
| `npm run build` | Pass (was blocked by the Next.js security check on 16.4.2) |
| `npm audit --omit=dev` | 2 moderate (`uuid` via `exceljs`), 0 high, 0 critical |
| Manual check in browser | Not done |

## Deployment notes

- New or changed dependencies: `next` 16.4.6, `eslint-config-next` 16.4.6, transitive `cross-spawn` and `minimatch` patches. No new packages.
- Environment variables: none changed.
- Data / storage impact (`.data/`, imported months): none. No code paths changed.
- Rollback plan: revert the dependency commit and run `npm ci`.

## Risks and questions for the reviewer

- Patch-level Next.js upgrade only. Please smoke-test `/dashboard`, `/summary` and `/printer/import` (including one Excel import) with `npm run build && npm start`, since no browser check was done.
- Confirm whether accepting the remaining `uuid` moderate advisory is acceptable for deployment.

## Codex review

- Verdict:
- Scope check:
- Deployment readiness:
- Items to fix:
  1.
