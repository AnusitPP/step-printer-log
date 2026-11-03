<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Primary UI approach

Use the user's installed `shadcn` skill at `C:/Users/Acer/.codex/skills/shadcn/SKILL.md` for UI implementation, redesign, and component work. Prefer official shadcn/ui components and composition patterns, reuse existing customized primitives, and inspect current APIs before adding missing components. Preserve the requested scope and existing feature-first architecture.

For this dashboard, keep most content surfaces white, use black for structure/text and yellow for accents as specified by the PDF. Apply colors through semantic theme tokens; shadcn examples do not replace this palette. A request to learn or install a skill does not authorize a UI refactor.
