# Service request operations dashboard (FE-ASMT-001)

## Run

Needs Node 20+. No environment variables.

    npm install
    npm run dev          # http://localhost:3000
    npm run typecheck
    npm test             # Vitest
    npx playwright install chromium && npm run e2e   # stop the dev server first

| Role             | Email             | Password    |
| ---------------- | ----------------- | ----------- |
| Operations Admin | admin@test.local  | admin-demo  |
| Read-only Viewer | viewer@test.local | viewer-demo |

These are synthetic test accounts.

## Architecture

- `app/api`: mock REST API (spec paths under `/api`, plus `/api/events`).
- `lib/store.ts`: in-memory seed data and deterministic simulator. Restarting resets it.
- TanStack Query holds server state; TanStack Table renders server-sorted, server-paginated rows.

## Component architecture

See [Component Architecture Guide](./docs/COMPONENT_ARCHITECTURE.md) for a detailed explanation of every major component, state flow, API integration, live synchronization, and component interaction.

## Synchronization

The client polls the event feed every 2 s. Each event has an ID, entity ID, sequence number and changes.
An event applies only if its sequence is higher than the entity's, so duplicates and late events are ignored.
After a failed poll recovers, or the server sequence goes backwards, all queries are refetched.
Locations older than 15 s are marked stale (PRV-6 is intentionally silent).

## Security

Mock: opaque session ID in an HttpOnly, SameSite=Strict cookie (Secure in production), 15-minute expiry,
role checks in the API, and an Origin check on POSTs.

Production:

- Sessions: HttpOnly, Secure, `__Host-` prefixed cookies; server-side store; idle and absolute expiry; rotation and revocation.
- CSRF: SameSite plus a per-session token and strict Origin validation.
- Authorization: enforced by the backend on every request, per role and tenant, with audit logs for cancellations.
- Login: identity provider or hashed passwords, rate limiting.

## Limitations and assumptions

- In-memory state works for a single server process only.
- Polling stands in for WebSockets. The simulator advances when the API is read.
- REQ-1001 to REQ-1008 are never changed by the simulator.
- The map is a plain coordinate view with a fixed bounding area.
- Search is not debounced. No component tests; list error recovery is covered in the browser test.

## AI assistance

GitHub Copilot was used to assist with debugging, test setup, and documentation. All implementation decisions and generated code were reviewed and validated by the developer.
