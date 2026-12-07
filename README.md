# ParkCore

[![CI](https://github.com/acevedo-daniel/parkcore/actions/workflows/ci.yml/badge.svg)](https://github.com/acevedo-daniel/parkcore/actions/workflows/ci.yml)

> A bilingual demo app for everyday parking operations.

ParkCore lets owners manage facilities, check vehicles in, follow active stays, and complete or cancel them using the rate recorded at check-in. Visitors can browse a public catalog of fictional sample facilities.

**[Open the live demo](https://parkcore-app.vercel.app/)**

The API runs on a free Render instance that sleeps when idle, so the first request after a quiet period can take up to a minute.

The public catalog uses a stable fictional `SHOWCASE` scenario. The in-app demo creates an isolated four-hour `DEMO` workspace for owner workflows. Its facilities never appear in public discovery.

## Screenshots

### Public discovery

| Landing page                                                                                                         | Public catalog                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| ![ParkCore Spanish landing page with the parking cost estimator in the dark theme](docs/screenshots/public-home.png) | ![ParkCore Spanish public catalog of fictional Demo facilities with availability badges in the dark theme](docs/screenshots/public-catalog.png) |

### Owner operations

![ParkCore Spanish owner operations overview with live occupancy, daily revenue, and attention items in the dark theme](docs/screenshots/owner-parking-overview.png)

![ParkCore Spanish Central Corrientes parking operation with occupancy and active stays in the light theme](docs/screenshots/owner-parking-operation.png)

![ParkCore Spanish Central Corrientes parking operation with occupancy and active stays in the dark theme](docs/screenshots/owner-parking-operation-dark.png)

| Vehicle check-in                                                                                                                    | Checkout summary                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| ![ParkCore Spanish check-in sheet recognizing a fictional registered vehicle in the dark theme](docs/screenshots/check-in-flow.png) | ![ParkCore Spanish operational receipt with the recorded rate and final amount in the dark theme](docs/screenshots/checkout-summary.png) |

## Key capabilities

- **Public discovery:** Search facilities by name, neighborhood, or address, and filter by currency, hourly rate, and current availability.
- **Parking lifecycle:** Owners manage facilities and control whether they are active and eligible for new check-ins. In this demo, public discovery lists only the fictional SHOWCASE facilities.
- **Session operations:** Check vehicles in, monitor active sessions, complete or cancel stays, and review session history.
- **Vehicle recognition:** Normalize license plates and reuse parking-scoped vehicle identity across repeat visits.
- **Pricing snapshots:** Store the hourly rate and currency at check-in so completed totals remain historically correct.

## Engineering highlights

- **Domain rules stay at the API boundary.** A parking must be active to accept check-ins, and only its owner can operate the parking or its sessions.
- **Capacity is protected under concurrent check-ins.** Serializable persistence work and a database constraint prevent over-capacity and duplicate active vehicles for the same parking.
- **Historical pricing stays stable.** Checkout uses the rate and currency captured when the session started rather than the parking's current configuration.
- **The web client is contract-driven.** `@parkcore/api-client` is generated from the API's OpenAPI artifact, while `pnpm contract:check` detects API/client drift.
- **Verification covers different system boundaries.** PostgreSQL-backed API tests exercise persistence behavior, web tests cover components and routes, and Playwright covers mocked browser flows, a local real-stack workflow, and an optional check against the deployed demo.

## Architecture

```text
Browser -> Vercel web (React/Vite + @parkcore/api-client) -> Render API -> Neon PostgreSQL
```

- **API (`apps/api`):** Owns authentication, domain rules, authorization, and Prisma persistence.
- **Web (`apps/web`):** Owns public discovery and owner operations, with React Router for navigation and TanStack Query for server state.
- **API client (`packages/api-client`):** Provides the generated TypeScript contract used by the browser application.

The web application does not import API internals or Prisma types; it communicates with the API through the generated client. See [Architecture](docs/ARCHITECTURE.md) for dependency rules, data flow, and contract generation.

## Technology stack

- **Web:** React, Vite, React Router, TanStack Query, React Hook Form, Tailwind CSS, and Zod.
- **API:** Node.js, Express 5, Prisma, PostgreSQL, Zod, and OpenAPI.
- **Tooling:** pnpm workspaces, Vitest, Playwright, ESLint, Prettier, and Docker Compose.

## Repository structure

| Path                  | Responsibility                                                              |
| --------------------- | --------------------------------------------------------------------------- |
| `apps/api`            | Express API, Prisma schema and migrations, OpenAPI artifact, and API tests. |
| `apps/web`            | Public discovery and owner operations React application.                    |
| `packages/api-client` | Generated OpenAPI types and typed browser API client.                       |

## Local development

Prerequisites: Node.js 24, pnpm 10, and Docker Desktop.

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
pnpm install --frozen-lockfile
pnpm docker:up
pnpm db:setup
pnpm dev
```

On macOS or Linux, replace `Copy-Item` with `cp`. The API starts at `http://localhost:3000`; the web application normally starts at `http://localhost:5173`.

## Quality

```bash
pnpm preflight
```

`pnpm preflight` reproduces every check aggregated by the required `CI Gate` (quality, API and web tests with coverage, contract, browser, and production checks) against disposable services. See [Testing](docs/TESTING.md) for its requirements and the CI contract.

## Documentation

- [Project](docs/PROJECT.md): product scope, users, and durable domain rules.
- [Architecture](docs/ARCHITECTURE.md): system boundaries, data flow, and dependency rules.
- [Development](docs/DEVELOPMENT.md): local environment and workspace workflow.
- [Testing](docs/TESTING.md): test strategy, database setup, and quality gates.
- [Deployment](docs/DEPLOYMENT.md): production configuration, migrations, and validation.

## License

[MIT](LICENSE)
