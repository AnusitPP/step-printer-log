# Printer Dashboard Implementation Plan

**Goal:** Ship the PDF-backed organization printer dashboard.
**Architecture:** Feature-first, domain repository contract, static adapter, server use case and composition root. Keep reported totals and derived amounts distinct.
**Tech Stack:** Next.js, TypeScript, Tailwind, shadcn/ui, Recharts, Lucide.
**Spec:** ../specs/2026-10-22-dashboard-design.md

## Constraints and review focus

No invented source values, no backend, strict TS, small components. Review missing values versus zero, source inconsistencies, filter behavior on both years, mobile overflow and keyboard access.

- [x] Create source models, repository interface, PDF transcription with page provenance and nullable monthly values.
- [x] Add focused tests for totals, comparisons, source gaps and ranking; observe initial failure, implement calculation helpers and use case.
- [x] Compose repository server-side. Build reusable cards and feature charts, URL year filter, team controls and data notes.
- [x] Add loading/error states and source/architecture README.
- [x] Run tests, lint, typecheck and production build. Smoke-check both years and mobile layout.

