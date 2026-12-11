# RumahCare3D

RumahCare3D helps housemates see what needs doing, who is assigned, and when a chore is due. Browse a furnished 3D house or use the room list, complete a chore, and see when it comes due again.

| 🏠 House overview                                                                 | 🛋️ Inside the living room                                                   |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| ![Four-room cutaway with overdue bathroom chores](docs/images/house-overview.jpg) | ![Eye-level view of the furnished living room](docs/images/living-room.jpg) |

## 🧹 What you can do

- Select the kitchen, bathroom, bedroom, or living room from the 3D floor plan, then switch to an [eye-level interior view](docs/images/living-room.jpg). The room list supports keyboard navigation and works without WebGL.
- See which chores are overdue, due today, or upcoming, along with each chore's assignee and time estimate.
- Complete a chore, check who completed it in **Activity**, and see its next due date.
- Create a shared household and invite housemates with a private code when Supabase is configured.

## How a chore moves through the app

```mermaid
flowchart LR
    House["3D house"] --> Chore["Open a room's chores"]
    List["Room list"] --> Chore
    Chore --> Complete["Mark a chore complete"]
    Complete --> History["Record it in Activity"]
    Complete --> Schedule["Set the next due date"]
```

🔴 **Overdue** · 🟠 **Due today** · 🟢 **On track**

## 🚀 Quick start

Use Node.js 22.12 or newer on the 22.x line, or Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. With the Supabase environment variables empty, the app opens in the **Browser demo** as fictional housemate Maya Tan. If the app is already configured for Supabase, choose **Explore the browser demo** on the sign-in screen.

1. Select **Living room → Enter living room**. Drag to look around, then choose **Back to floor plan**.
2. Select **Bathroom** and complete **Scrub the shower**.
3. Open **Activity** to see the completion. Reload the page to check that the event and the updated due date are still there.

On mobile, the app opens in the room list by default. Demo progress is stored in IndexedDB in the current browser. Use a fresh browser profile to restart the example from its original state.

## 👥 Set up shared household mode

1. Start a Docker-compatible container runtime, then run `npx supabase start`. On Apple silicon macOS or supported Linux, you can also use the native stack:

   ```sh
   SUPABASE_EXPERIMENTAL_STACK_ENABLED=1 npx supabase start --runtime native \
     --exclude realtime,storage,functions,studio,mail,analytics,pooler
   ```

   Both options apply the migration in [supabase/migrations](supabase/migrations).

2. Copy [`.env.example`](.env.example) to `.env.local`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the local project URL and public publishable key. Restart Vite.
3. Sign up and create a household. It starts with four rooms and five fictional chores.
4. Open **Invite a housemate** and share the invitation code privately. It is valid for seven days. In another browser profile, sign up with a second account and join using that code.
5. Complete a chore as the second account. Refresh the first account and check **Activity** to see the same event.

Shared chores and history are stored in PostgreSQL. Dates are stored in UTC and shown in Asia/Kuala_Lumpur. A chore becomes overdue at local midnight after its due date. A recurring chore's next date is based on when it was completed.

The browser uses only the public publishable key. Household reads are scoped by row level security, and completion is recorded in one database transaction using the signed-in user's identity. Retrying the same occurrence returns the existing event. Keep `rumah_private` outside the exposed Data API schemas.

To stop the local stack, run `npx supabase stop`. If you used the native stack, set `SUPABASE_EXPERIMENTAL_STACK_ENABLED=1` on the stop command as well.

## 🧪 Development checks

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

For the browser demo tests, build with the Supabase variables empty, then run:

```sh
npx playwright install chromium
npm run test:e2e
```

For Auth and Data API checks, use a disposable local Supabase stack with `.env.local` configured. These checks create fictional accounts and households.

```sh
npm run test:supabase
npm run build -- --outDir dist-supabase
RUMAH_E2E_MODE=supabase npm run test:e2e
```

Set `RUMAH_CHROME_CHANNEL=chrome` to use installed Chrome. Set `RUMAH_E2E_PORT=4175` if a preview is already using port 4173.

## 📁 Project layout

| Path                                       | Purpose                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| [src/app](src/app)                         | Sign-in, household setup, chore dashboard, and activity                  |
| [src/features/house](src/features/house)   | Three.js house geometry, furnishings, materials, and camera controls     |
| [src/features/chores](src/features/chores) | Chore status, date, and recurrence rules                                 |
| [src/lib](src/lib)                         | Browser demo storage and Supabase client                                 |
| [supabase](supabase)                       | Local configuration, schema, access policies, and completion transaction |
| [tests](tests) and [e2e](e2e)              | Database authorization, integration, and browser checks                  |

The prototype uses React, TypeScript, Vite, Three.js, React Three Fiber, and Supabase. See the [material credits](public/materials/README.md), [product requirements](PRD.md), and [development plan](DEVELOPMENT_PLAN.md) for details.

The required prototype flows were verified locally. Public deployment remains pending. Task editing, assignment changes, and notifications are outside the current prototype.
