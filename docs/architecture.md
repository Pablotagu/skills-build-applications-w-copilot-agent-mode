# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use one capability page per route and the shared API client; show accessible loading, error, empty, and populated states.
- Logic tier decision: Keep route handlers thin and implement validation and behavior in the existing service module; return deliberate 4xx responses for invalid or unknown records.
- Data tier decision: Enforce required model fields and value constraints in Mongoose schemas; preserve the existing idempotent, non-destructive seed.
- Activity tracking approach: Validate IDs and positive minutes, verify referenced user/team exist, then save an activity with points derived from minutes and a server-generated timestamp.
- Team management approach: Require a non-empty name, keep submitted mascot and member IDs, and rely on schema validation for persisted records.
- Leaderboard approach: Aggregate activity points per team, sort descending, and assign 1-based ranks.
- Workout suggestions approach: Find the user by email, prefer workouts matching recent activity or their goal, and include a reason for each suggestion.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — failures indicate missing schema constraints or seed behavior regressions.
- API command: `npm run test:api --prefix octofit-tracker/backend` — failures indicate incorrect route/service behavior, response shape, or input handling.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — failures indicate broken API rendering or missing accessible loading, empty, or error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — failures indicate TypeScript errors in backend code.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — failures indicate TypeScript or production-bundling errors.

Latest results: all three contract suites and both builds passed. `node --test tests/exercise-validation.test.mjs` still reports unrelated exercise-template issues in the README, step files, workflow configuration, and Codespaces settings.
