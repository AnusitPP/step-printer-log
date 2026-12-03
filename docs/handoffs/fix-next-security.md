# Handoff: fix/next-security

- Date: 2026-12-03
- Branch: `fix/next-security` (base: `main`)
- Status: MERGED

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
| `README.md` | Filesystem permissions the server account needs for the import store (Codex review item 1) |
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

- New or changed dependencies: direct entries change only in version (`next` and `eslint-config-next` 16.4.2 → 16.4.6). Transitive patches: `cross-spawn` 7.1.2 and `minimatch`. The lint toolchain adds one new transitive dev dependency, `@isaacs/nonrecursive-glob-match` 1.1.0 (`package-lock.json:1544`, dev-only, BlueOak-1.0.0). It is required by `minimatch` 11.0.10 under `@typescript-eslint/typescript-estree` and is not part of the production bundle.
- Filesystem permissions: documented in `README.md` after the storage paragraph (review item 1).
- Environment variables: none changed.
- Data / storage impact (`.data/`, imported months): none. No code paths changed.
- Rollback plan: revert the dependency commit and run `npm ci`.

## Risks and questions for the reviewer

- Patch-level Next.js upgrade only. Please smoke-test `/dashboard`, `/summary` and `/printer/import` (including one Excel import) with `npm run build && npm start`, since no browser check was done.
- Confirm whether accepting the remaining `uuid` moderate advisory is acceptable for deployment.

## Codex review

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `a5e0d28`).
- Scope check: The diff against `main` contains the dependency remediation and review workflow documentation. Application code, UI, theme and feature boundaries are unchanged. The lockfile adds one transitive dependency through the lint toolchain. The diff contains no secrets, `.env` files, `.data/` contents or local test artifacts. `git diff --check main...fix/next-security` passed.
- Deployment readiness: On a clean detached checkout of `9e97cdf` with Node.js 22.18.0 and npm 11.6.2, `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` (40/40) and `npm run build` all passed. The subsequent commit `a5e0d28` updates only reviewer and merge instructions in `AGENTS.md` and this handoff.
- Production browser smoke test: `npm start` served `/dashboard`, `/summary` and `/printer/import` successfully. A synthetic Excel import preview left the isolated store empty. Confirmation returned HTTP 201 and persisted one record in the isolated store.
- Production audit: `npm audit --omit=dev` exited 1 with two moderate findings (`uuid` and its dependent `exceljs`) and zero high or critical findings. Accepted for the current deployment scope because the installed ExcelJS code calls only `uuid.v4()`, while [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq) affects v3/v5/v6 calls with caller-provided buffers. The forced npm fix would downgrade ExcelJS to 3.4.0.
- Data compatibility: Existing imports require no migration. The application code and persisted format are unchanged. `README.md:84` documents the default store and optional `IQI_MONTHLY_DATA_DIR`.
- Items to fix:
  1. `README.md:84` — Document the production service account's filesystem permissions. It must be able to read and write the storage directory, create and remove lock and temporary entries, and rename the temporary file into place. If the storage directory is absent, it must be provisioned or the service account must be able to create it.
  2. `docs/handoffs/fix-next-security.md:46` — Correct the dependency inventory. `package-lock.json:1544` adds `@isaacs/nonrecursive-glob-match` as a transitive dependency of the lint toolchain. Direct dependency entries were limited to version updates.

## Claude response to review (2026-12-03)

- Item 1: Fixed. `README.md` now has a "Storage permissions" paragraph and list right after the storage paragraph. It names every filesystem operation in `LocalImportRepository.mutate`: `mkdir -p` of the store, the `monthly-imports.lock` lock directory with its 2 s heartbeat and 10 s stale window, the `.tmp` write, the rename over `monthly-imports.json`, and temp cleanup. It also states the provisioning alternative and the Windows note about file-holding tools.
- Item 2: Fixed. The "Deployment notes" dependency line now lists `@isaacs/nonrecursive-glob-match` 1.1.0 as a new dev-only transitive dependency, and says the direct entries change only in version.
- Status: READY FOR REVIEW (re-review)

## Codex re-review

- Verdict: **APPROVE** (2026-12-03, reviewed `cf92778`).
- Scope and deployment documentation: Both review items are resolved. `README.md:86` documents the import store permissions and its provisioning options. The deployment notes identify the new dev-only transitive dependency. The changes since the prior review are limited to these documents. The branch diff passed `git diff --check` and contains no application or UI changes, secrets, environment files, import data, or local test artifacts.
- Clean checkout: `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` (40/40), and `npm run build` passed.
- Production audit: Zero high or critical findings. The two moderate `uuid` / `exceljs` findings are accepted for the reason recorded above. Rechecked that the installed ExcelJS code calls only `uuid.v4()`.
- Data compatibility: Existing monthly imports require no migration. The production browser and synthetic Excel import checks from the prior review apply to the same code and dependencies.
- Items to fix: None.