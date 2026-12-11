# RumahCare3D — Product Requirements Document

**Status:** P0 prototype implemented and verified locally. Hosted verification is pending.  
**Version:** 0.1 | **Date:** 2026-11-01  
**Primary audience:** Malaysian university students and young working adults sharing rental accommodation  
**Delivery:** Responsive web app with a ready-made interactive 3D house template

## 1. Product thesis
Shared-house residents can lose track of recurring chores and responsibility across rooms. RumahCare3D provides one shared, visual representation of what is due, where, and who owns it. A clickable 3D house is a navigation layer over an auditable task schedule—not a dirt sensor or a digital twin of the user's actual home.

### Evidence and assumptions
- Household planning and unpaid work are real concerns, but **the specific severity among Malaysian shared-house students has not been validated**.
- Existing room-based cleaning products (e.g., Tody) already provide reminders and task tracking. The 3D interaction is a **hypothesis to test**, not proven differentiation.
- Before claiming product-market fit, interview 8–12 shared-house residents and compare task discovery using a list UI versus the 3D UI.

## 2. Users and jobs to be done
- **Housemate:** 'When I have a few minutes, show me what is due in my home and let me complete it quickly.'
- **Household organizer:** 'Show which chores are unassigned or overdue and make responsibility visible without chasing people.'
- **Demo evaluator:** 'Show a believable end-to-end flow with persistence, permission boundaries, and tests.'

## 3. Scope and success definition
### P0: required for a successful MVP
1. Email/password sign-up and sign-in (or preconfigured demo accounts when live auth setup is blocked; clearly labeled).
2. Create/join a household using an invitation code or demo-seeded membership; do not expose codes publicly.
3. Ready-made 3D house with four selectable rooms: kitchen, bathroom, bedroom, living room. Also offer a keyboard-accessible 2D/list alternative.
4. Each room shows a task list, status, due date, assignee and estimated minutes; room color derived from tasks: red = overdue, amber = due today, neutral/green = no overdue/due tasks. Include textual status, never color alone.
5. Mark a due task complete; record completion actor/time; show feedback immediately and persist to database. Refresh must retain state.
6. Support a simple recurring interval in days. After completion, compute the next due date from the **completion timestamp** (no retroactive backlog generation).
7. Enforce household isolation and membership authorization on all reads and writes.
8. Responsive desktop/mobile view, with accessible fallback if WebGL is unavailable.

### P1: only after P0 passes
- Assign tasks to other members; simple in-app due indicators and optional opt-in browser notifications.
- Lightweight task creation/editing and basic household invite management.

### Explicit exclusions for MVP
- AI-generated cleaning advice; camera-based dirt recognition; photogrammetry/real-house reconstruction; arbitrary floor-plan editor; payments; gamification; smart-home integrations; automatic background push when browser is closed.

## 4. Primary user journey and acceptance criteria
**Seeded demonstration:** Two authorized housemates, one household, four rooms, bathroom task overdue, kitchen task due today.

1. Sign in as Housemate A. **AC-01:** User can only view households they belong to.
2. Open dashboard. **AC-02:** 3D model loads; each room is clickable; equivalent room selection is available in a list.
3. Select bathroom. **AC-03:** Show overdue task, assignee, due date and time estimate. Status label and visual state agree.
4. Complete the bathroom task. **AC-04:** Exactly one completion event is recorded, room status recomputes, task's next due date is generated according to the interval.
5. Refresh and sign in again. **AC-05:** Completion history and next due date persist.
6. Sign in as unrelated Housemate B from a different household. **AC-06:** Direct API requests cannot read/update A's household tasks or completion history.
7. On a narrow/mobile viewport or with reduced motion enabled, **AC-07:** Tasks remain usable and legible without 3D interaction.

**Demo integrity:** Distinguish actual database-backed flow from seeded records and any simulated notification.

## 5. Functional rules
- Status is derived from `due_at` relative to the user's displayed local date/time, with dates stored as UTC timestamps. Document the timezone conversion (default display `Asia/Kuala_Lumpur`).
- A room's status is the most urgent outstanding task status; completed task history does not make a room 'clean' in any physical sense.
- Recurrence: `next_due_at = completed_at + interval_days` for a simple day-based interval; avoid multiple future occurrences and catch-up storms.
- A completion is an idempotent server-authorized operation; repeated clicks/network retries must not create duplicate completion events.
- For MVP, household members may complete tasks in their household, but only authorized household members may see them; owner-only administration can be added later.
- User can reverse an accidental completion only if explicitly implemented with a secure audit trail; otherwise omit Undo.

## 6. Conceptual data model
- `profiles`: user_id (auth UID), display_name, created_at.
- `households`: id, name, created_by, created_at.
- `household_members`: household_id, user_id, role (`owner`/`member`), joined_at; unique(household_id,user_id).
- `rooms`: id, household_id, template_key (`kitchen`/`bathroom`/`bedroom`/`living_room`), display_name.
- `tasks`: id, household_id, room_id, title, assigned_user_id nullable, estimated_minutes, interval_days nullable, due_at, active, created_at, updated_at.
- `task_completions`: id, household_id, task_id, completed_by, completed_at, occurrence_key/idempotency_key unique per task occurrence.

Use database constraints to ensure room and task belong to the same household and assignees are household members. A server-side transaction or carefully controlled database function must atomically record completion and update due date. Do not let clients write arbitrary completion actors or reassign tasks across households.

## 7. Nonfunctional requirements
- **Security:** Supabase Auth; RLS on every exposed table; deny-by-default membership policies; no service-role keys in browser; validated inputs; least privilege; test cross-household IDOR attempts.
- **Reliability:** prevent duplicate completions; handle network failures and refresh; no false success state before server confirmation.
- **Performance:** target interactive dashboard within ~3 seconds on a typical laptop under a stable connection (pilot target, not a guarantee); provide 2D fallback on low-end phones.
- **Accessibility:** keyboard navigation, accessible buttons, text status, contrast, reduced motion, focus indication.
- **Privacy:** minimum profile data, no real house photos or precise home addresses; invitation codes treated as secrets.
- **Cost:** prioritize free tiers but verify current quotas, hosting, and push-notification constraints before deployment.

## 8. Validation plan and KPIs
- 8–12 discovery interviews; identify actual missed chores and coordination friction.
- 5+ usability participants; compare list vs 3D room selection using task-finding time, completion errors and subjective preference.
- Engineering gates: P0 acceptance tests pass; zero known cross-household access vulnerabilities; one end-to-end browser test passes; no critical console errors; usable fallback on mobile.
- Pilot metrics (future): weekly active households, task completion rate, overdue tasks per household, reminder opt-in, 3D vs list navigation use.

## 9. Open decisions
- Exact hackathon brief, rubric, team size and deadline: **not provided**.
- Notification provider and hosting: **not selected**; defer until P0 is stable.
- Final invitation mechanism, moderation and account deletion policy: require design before public launch.
- Real user validation and differentiation from competitors: **pending**.

## 10. References for implementation verification
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase security: https://supabase.com/docs/guides/security/product-security
- React Three Fiber: https://r3f.docs.pmnd.rs/
- Three.js glTF loader: https://threejs.org/docs/#examples/en/loaders/GLTFLoader
- Web Push: https://developer.mozilla.org/en-US/docs/Web/API/Push_API
