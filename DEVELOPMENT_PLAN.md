# RumahCare3D — Development Plan

**Status:** P0 is implemented and verified locally. M0–M3 are complete. M4 local browser, embedded database, Supabase Auth, Data API, and security advisor checks passed. Hosted deployment and deployed verification remain pending.

## 1. Delivery principle
Ship a reliable vertical slice before investing in detailed 3D visuals. The core proof is: **select room → inspect overdue task → complete task → database transaction → refresh and verify**. A list-based interface must remain usable if 3D fails.

## 2. Stack
- **Client:** Vite + React + TypeScript, React Router only if routing becomes necessary, CSS modules or lightweight styling.
- **3D:** `three`, `@react-three/fiber`, `@react-three/drei`. Start with procedural low-poly room geometry; use vetted licensed GLB assets only if needed.
- **Data/auth:** Supabase Auth + PostgreSQL + RLS; `@supabase/supabase-js` with public publishable key only.
- **Testing:** Vitest + React Testing Library for rules/components, Playwright for browser journey, database authorization tests using two households.
- **Deployment:** Static hosting (e.g., Vercel) + Supabase; choose after checking current free-tier terms and environment configuration.
- **AI:** Not needed in P0. ECC is a development workflow aid, not a runtime AI dependency.

## 3. Architecture and trust boundaries
```text
Browser (React UI + 3D scene + accessible list)
     | room selected / task action
Task application service (typed validation + UI state)
     | authenticated Supabase client, publishable key
Supabase Data API + Auth
     | Postgres RLS (household membership and allowed operations)
PostgreSQL tables + atomic completion operation
```
- 3D components receive room state and emit `onSelectRoom(roomId)`; they do **not** write to database.
- React application services handle queries and commands; no business rules hidden in rendering code.
- A server-authorized atomic completion path (transaction/RPC or server-side endpoint) validates membership, prevents duplicates, records completion and advances due date.
- RLS and database constraints, not UI filtering, enforce tenant isolation.

## 4. Data and authorization design
Schema entities: `profiles`, `households`, `household_members`, `rooms`, `tasks`, `task_completions` (see PRD). Use SQL migrations under version control; create with current Supabase CLI conventions. Never assume the database is already provisioned.

**Required policy matrix:**
- `profiles`: users can read/update own profile; shared display-name reads only if needed and scoped to household.
- `households`: members can read; creation by authenticated user; edits by owner.
- `household_members`: members can read their own household membership; adding/removing members via owner-authorized invitation flow, not arbitrary client inserts.
- `rooms`/`tasks`: only members of matching household can read; changes limited to authorized members/owners as specified.
- `task_completions`: members can read own household history; creation through verified completion operation only; no direct arbitrary inserts/updates by client.
- Avoid recursive RLS policies; design helper access carefully, review function privilege and schema exposure. Prefer security invoker. Any security-definer helper must be justified, constrained, and independently audited.
- Confirm `USING` and `WITH CHECK` on update policies, and test both read and write isolation.

## 5. Milestones and gates
### M0 — Requirements and scaffold (0.5 day)
- Confirm PRD, demo flow, acceptance criteria and deadline.
- Initialize repo, React/TS/Vite, lint, formatter, tests, `.env.example`, `.gitignore`, README.
- Record selected ECC skills and Codex compatibility; no blanket activation of every hook.
**Gate:** clean install, lint and build pass; no secrets committed.

### M1 — Data/auth and list-based vertical slice (1–1.5 days)
- Provision Supabase project with user approval; create migration, constraints and RLS.
- Implement auth, demo household/rooms/tasks, 2D list view.
- Implement atomic idempotent completion and recurrence.
**Gate:** two-account test verifies same-household access and cross-household denial; refresh persists completed task.

### M2 — 3D house (1 day)
- Render four furnished rooms with materials derived from texture maps. Provide a cutaway floor plan, an eye-level view of each selected room, and constrained orbit/zoom controls.
- Map stable `template_key` values to scene groups. Keep the interior materials visually neutral and show task status on the room label and floor edge.
- Ensure selected room synchronizes with task panel and list; reduced motion/2D fallback.
**Gate:** clicking all rooms works, state matches list, keyboard alternative works, mobile frame rate acceptable.

### M3 — UX and optional P1 (0.5–1 day)
- Polish empty/loading/error states, task feedback and responsive layout.
- If time remains: assignments and in-app due notifications. Browser push requires separate feasibility test and opt-in; do not promise background delivery.
**Gate:** P0 works on desktop and mobile without optional features.

### M4 — Verification and demo (1 day)
- Unit/component tests, Playwright happy path, RLS negative tests, build/lint/typecheck, accessibility smoke test.
- ECC security review, dependency review, secret scan, README and demo script.
- Deploy, test deployed build, record exactly what is built vs seeded vs simulated.
**Gate:** all P0 ACs pass; no critical security findings; demo reproducible on clean session.

## 6. Test plan
- **Unit:** due/overdue status at midnight; timezone display; room aggregate status; recurrence; invalid interval; duplicate submission behavior.
- **Integration:** auth session, household scoped reads, atomic completion, persistence after reload, failed request rollback.
- **Security:** unauthenticated access denied; unrelated household cannot select/update task by guessed ID; forged `completed_by` rejected; member cannot alter household ID or owner role; invite code abuse reviewed.
- **E2E:** login → bathroom red → click bathroom → inspect task → complete → status update → reload → persisted next due date. Run mobile viewport and fallback check.
- **3D:** WebGL context unavailable, small screen, keyboard fallback, reduced motion, missing asset; no crash.
- **Evidence:** capture terminal output and screenshots; never fabricate test results.

## 7. ECC + Codex execution loop
For each milestone:
1. Inspect current repo, requirements, and relevant installed ECC capabilities; identify exact skills available rather than guessing names.
2. Produce a concise change plan and tests; request approval for broad or destructive changes.
3. Implement smallest coherent slice with tests.
4. Run targeted tests, lint, typecheck and build; fix root causes.
5. Perform code/security review of changed files; report findings and limitations.
6. Commit or present a precise file summary and updated status.

**Useful skill categories:** planning/architecture, React/TypeScript, TDD, security review, E2E, verification. No dedicated Three.js or Supabase ECC skill was found in the user's installed inspection; consult official documentation rather than installing more skills by default.

## 8. Project organization
```text
src/
  app/                 # app bootstrap and auth/session routing
  components/          # reusable UI
  features/chores/     # task lists, completion and status rules
  features/house/      # Three.js scene and room selection
  lib/supabase/        # client and typed data access
  styles/
supabase/migrations/     # versioned schema and RLS
src/**/*.test.ts(x)     # unit/component tests
e2e/                     # Playwright tests
public/models/           # only licensed 3D assets, if used
AGENTS.md
PRD.md
DEVELOPMENT_PLAN.md
README.md
.env.example
```

## 9. Risks and mitigations
| Risk | Mitigation |
|---|---|
| 3D takes too long | Build 2D vertical slice first; use simple geometry |
| Mobile WebGL performance | Cap complexity, test real mobile, offer 2D fallback |
| Cross-household data leak | RLS/constraints, two-account negative tests, review RPC privileges |
| Duplicate completions | Idempotency key and atomic database transaction |
| Timezone and recurrence bugs | UTC storage, explicit local display, unit tests |
| Notifications unreliable | P1 only, explicit permission and supported-browser testing |
| ECC increases overhead | Use selected skills only; track elapsed time and Codex usage |
| Scope creep | P0 freeze; move AI/house builder to future backlog |

## 10. Deployment and demo checklist
- `.env` not committed; only public publishable key in client; privileged keys never in frontend.
- Supabase RLS enabled and tested on every exposed table; verify Data API grants if needed.
- Auth redirect origins and production URL configured; TLS enabled.
- Lockfile committed; dependencies reviewed; no hardcoded secrets.
- Seed only non-sensitive fictional data.
- Live demo tested from a fresh browser session with stable fallback.
- README includes local setup, env vars, schema migrations, demo accounts process, tests, known limitations, deployed URL when available.

## 11. Reference documentation
- https://supabase.com/changelog.md
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/security/product-security
- https://r3f.docs.pmnd.rs/
- https://threejs.org/docs/
- https://playwright.dev/docs/intro
