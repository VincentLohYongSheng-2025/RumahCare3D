# Codex Project Instructions — RumahCare3D

## Mission
Build a secure, testable, hackathon-ready responsive web app for shared-house chores, with a ready-made four-room interactive 3D house. The 3D view is a navigation and status interface, not a real-home scan or cleanliness sensor.

## Source of truth
1. `PRD.md` — user needs, P0/P1 scope, acceptance criteria and non-goals.
2. `DEVELOPMENT_PLAN.md` — architecture, milestones, tests and security gates.
3. Existing repository code and verified environment — implementation reality.
If documents disagree or an assumption is unsupported, flag it before implementing. Do not silently expand scope.

## Working protocol
- Begin every substantive task by checking git status, relevant files and the current milestone.
- State a short plan and acceptance tests before edits. Work on one vertical slice at a time.
- Prefer minimal, reversible changes; do not replace functioning code without evidence.
- Use TypeScript types and small pure functions for due-date/status logic.
- Keep Three.js rendering separate from domain logic and Supabase queries.
- Maintain a usable list view and mobile fallback; never make WebGL mandatory to complete a chore.
- Run relevant tests, lint, typecheck and production build; report actual outcomes, never claim unrun checks passed.
- Update README and milestone status when implementation changes.
- Do not deploy, provision paid services, alter global Codex settings, or run remote installation scripts without approval.

## ECC integration
- ECC is installed externally in the user's Codex environment. Discover actual accessible ECC skills before invoking them; do not invent skill names.
- Apply selectively: planning/architecture before schema changes; React/TypeScript patterns during implementation; TDD for task rules; security review for auth/RLS/API changes; E2E and verification before release.
- No dedicated Three.js/React Three Fiber or Supabase ECC skill was found in the user's previous inspection. Use official docs and verify APIs; do not install additional skill packs unless a demonstrated gap warrants it.
- ECC does not replace runtime dependencies, database authorization, real tests or deployment verification.

## Security invariants — mandatory
- Every table exposed via Supabase Data API must have RLS and scoped policies; authenticated alone is not authorization.
- Verify household membership for every read/write and prevent cross-household IDOR/BOLA.
- Never put service-role/secret keys in client code or commits; only publishable keys in frontend env.
- Do not trust `user_metadata` for authorization; do not trust client-supplied `completed_by`, membership roles or household ownership.
- For updates use appropriate `USING` and `WITH CHECK` and test cross-tenant writes.
- Avoid unreviewed `SECURITY DEFINER` functions; if unavoidable, minimize exposure and audit privileges.
- Make task completion atomic/idempotent and auditable; avoid duplicate events on retries.
- No real household addresses, personal photos, or other sensitive demo data.
- Ask before making changes to production database, credentials, or authentication settings.

## Definition of done per milestone
- Feature matches named PRD acceptance criteria.
- Tests for changed business logic and security boundaries exist and pass.
- Lint, typecheck and build pass (or precise blockers documented).
- Responsive/accessibility and error/loading states considered.
- No new critical/high security issue or exposed secret.
- Report changed files, commands run, test results, remaining risks, and next milestone.

## Preferred first task
Read all three project documents, inspect the empty or existing repo, verify installed ECC capabilities, and propose M0 scaffolding. Do not start M1 or modify the database until M0 is reviewed.
