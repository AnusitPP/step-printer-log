<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Primary UI approach

Use the user's installed `shadcn` skill at `C:/Users/Acer/.codex/skills/shadcn/SKILL.md` for UI implementation, redesign, and component work. Prefer official shadcn/ui components and composition patterns, reuse existing customized primitives, and inspect current APIs before adding missing components. Preserve the requested scope and existing feature-first architecture.

For this dashboard, keep most content surfaces white, use black for structure/text and yellow for accents as specified by the PDF. Apply colors through semantic theme tokens; shadcn examples do not replace this palette. A request to learn or install a skill does not authorize a UI refactor.

## Agent roles and release workflow

Two agents work on this repo with separate responsibilities. Never commit directly to `main`.

### Claude (developer)

1. Create a branch from `main` named `feat/<topic>`, `fix/<topic>` or `chore/<topic>`.
2. Implement the scope defined by Codex. Bring proposed scope changes back to Codex and record out-of-scope work as a follow-up.
3. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. All four must pass before handoff. Add or update tests for changed behavior.
4. Commit on the branch, then write the handoff file `docs/handoffs/<branch-name-with-slashes-as-dashes>.md` from `docs/handoffs/TEMPLATE.md` and commit it.
5. Hand off to Codex for review. Address every `CHANGES REQUESTED` item on the same branch, rerun the checks, and update the handoff file.
6. Claude does not merge to `main`; Codex merges after approval. Once Codex reports the merge, Claude verifies the merged result by rerunning the four checks on `main`.

### Codex (scope owner and reviewer)

Codex defines the scope and acceptance criteria from the user's request and adjusts them as needed during planning and review. Claude develops the feature. Fixes that block approval go back to Claude as `CHANGES REQUESTED`.

1. Read the handoff file and `git diff main...<branch>`.
2. **Scope check:** every change maps to the stated request; nothing missing; no unrequested refactors, UI changes or dependency changes; feature-first architecture and theme rules in this file are followed.
3. **Deployment readiness check:**
   - `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass on a clean checkout of the branch.
   - `npm audit --omit=dev` shows no high or critical issues (moderate issues are listed with a reason if accepted).
   - No secrets, `.env` files, `.data/` contents or local test files are committed.
   - Required environment variables, data directories and file-write permissions (monthly imports are stored locally) are documented.
   - Migration or data-compatibility impact on existing imported months is stated.
4. Record the verdict in the `Codex review` section of the handoff file: `APPROVE` or `CHANGES REQUESTED` with a numbered list of items, each with file and line. Commit it on the branch.
5. **Merge (only on `APPROVE`):** set the handoff status to `MERGED`, commit on the branch, then `git checkout main` and `git merge --no-ff <branch>`. Rerun `npm run build` on `main`. If anything fails, abort or revert the merge and record `CHANGES REQUESTED`. Push `main` to `origin` only when the user asks.
