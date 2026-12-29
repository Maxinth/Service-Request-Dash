# Service Request Operations Dashboard — Component Architecture

This document explains how the application is structured, how React components communicate, and how UI state flows through TanStack Query, Next.js route handlers, the mock store, and the live-event simulator.

## 1. High-level architecture

```mermaid
flowchart TD
    Browser[Browser]
    Login[app/login/page.tsx]
    Dashboard[app/page.tsx]
    Requests[components/Requests.tsx]
    Detail[components/Detail.tsx]
    Providers[components/ProviderMap.tsx]
    Query[TanStack Query cache]
    Live[lib/useLive.ts]
    API[Next.js API route handlers]
    Auth[lib/auth.ts]
    Store[lib/store.ts]
    Sync[lib/sync.ts]

    Browser --> Login
    Browser --> Dashboard
    Dashboard --> Requests
    Dashboard --> Detail
    Dashboard --> Providers
    Dashboard --> Live
    Login -->|POST /auth/login| API
    Requests -->|GET /requests| Query
    Detail -->|GET or POST /requests| Query
    Providers -->|GET /providers| Query
    Live -->|GET /events| Query
    Query --> API
    API --> Auth
    API --> Store
    Live --> Sync
    Store --> Sync
```

The application separates concerns into four main layers:

1. **Routing and page composition** — Next.js App Router pages under `app/`.
2. **Reusable presentation components** — components under `components/`.
3. **Client state and server synchronization** — TanStack Query and `lib/useLive.ts`.
4. **Mock backend behavior** — route handlers under `app/api/` backed by `lib/store.ts` and `lib/auth.ts`.

## 2. Application bootstrap

### `app/layout.tsx`

`app/layout.tsx` is the root layout for every route. It:

- Creates one `QueryClient` instance for the browser session.
- Provides that client to descendants through `QueryClientProvider`.
- Imports `app/globals.css` globally.
- Configures the default query retry count.
- Defines the HTML document title and viewport metadata.

The `QueryClient` is the central server-state cache. Its named keys determine which components invalidate or update the same data.

### Important cache keys

- `["me"]` — the signed-in user and role.
- `["requests", params]` — a specific server-paginated, filtered, sorted request page.
- `["request", id]` — one request detail object.
- `["providers"]` — the provider list and live coordinates.

## 3. Authentication flow

### `app/login/page.tsx`

The login page is a client component responsible only for credentials and sign-in UX.

**Local state:**

- `busy` disables the submit button and shows a loading label.
- `error` displays session-expiration or authentication errors.
- `showPassword` switches the password input between masked and visible text.

**Submit flow:**

1. The form prevents the browser's default submission.
2. Email and password are read from the named form inputs.
3. `api("/auth/login", ...)` sends `POST /api/auth/login`.
4. A successful login sets the HttpOnly `sid` cookie and redirects to `/`.
5. A failed login displays the API error and re-enables the submit button.

If the URL contains `expired=1`, the component displays a session-ended message.

### Session protection

`middleware.ts` only redirects `/` when the browser has no `sid` cookie. The actual route handlers call `getUser()` and are therefore independently responsible for rejecting unauthenticated requests. This prevents client-side-only route protection from becoming the security boundary.

### `lib/auth.ts`

`lib/auth.ts` contains:

- The two synthetic accounts.
- Session creation and expiry.
- Session lookup from the `sid` cookie.
- Cross-origin POST validation.
- A shared JSON error helper.

The session is stored in a process-level map and expires after 15 minutes.

### `app/api/auth/[action]/route.ts`

This route supports:

- `GET /api/auth/me` — returns the current user or `401`.
- `POST /api/auth/login` — validates credentials and creates a session.
- `POST /api/auth/logout` — ends the session and clears the cookie.

## 4. Dashboard composition

### `app/page.tsx`

The dashboard is the top-level authenticated workspace. It owns:

- The selected request ID for the detail dialog.
- The current user and role query.
- The live connection state.
- Dashboard layout, navigation, and account menu.

The component renders:

```text
Dashboard
├── Sidebar
├── Header
│   ├── Live status
│   └── Radix account dropdown
├── Requests
├── ProviderMap
└── Detail, only when selected is not null
```

### Selected request flow

1. `Requests` receives `onOpen={setSelected}`.
2. Clicking or keyboard-activating a request row calls `setSelected(row.original.id)`.
3. The dashboard renders `Detail` with that ID.
4. `Detail` closes by calling `onClose`, which sets the selected ID to `null`.
5. Closing the dialog unmounts `Detail`.

### Role flow

The dashboard runs `/api/auth/me` through TanStack Query:

```tsx
useQuery({ queryKey: ["me"], queryFn: () => api<User>("/auth/me") });
```

It passes `canCancel={me.data?.role === "admin"}` to `Detail`. This removes the admin-only cancellation UI for viewers, while the API independently prevents viewer cancellation.

### Radix account menu

The Radix Dropdown Menu provides:

- Keyboard navigation.
- Accessible menu roles and focus behavior.
- Collision-aware positioning.
- Sign-out functionality.

The sign-out handler calls `POST /api/auth/logout`, then navigates to `/login`.

## 5. Request list component

### `components/Requests.tsx`

`Requests` is the most stateful list component. It owns search, status filtering, page number, and sorting state.

### State and query parameters

Each change updates one or more state values:

- Search text.
- Status filter.
- Page number.
- Sorting column and direction.

These values are serialized into `params` and sent to `/api/requests`:

```text
search=...&status=...&page=...&sort=...&dir=...
```

The query key includes the complete parameter string. Therefore, different searches or pages become separate TanStack Query entries. The server decides which rows to return.

### TanStack Query behavior

```tsx
useQuery({
  queryKey: ["requests", params],
  queryFn: () => api<RequestPage>(`/requests?${params}`),
  placeholderData: keepPreviousData,
});
```

- `isPending` indicates no usable current data.
- `isFetching` indicates a background request is active.
- `isError` indicates a failed request.
- `placeholderData` keeps the previous page visible while a new page loads.
- `refetch()` powers the Retry button.

### Summary cards

The four status cards map over `STATUSES` and read counts from `data.counts`.

Clicking a card toggles the corresponding status filter:

- First click filters to that status.
- Clicking the active card again clears the filter.
- The page resets to `1` whenever the filter changes.

These cards improve discoverability but do not maintain their own server state.

### Search

The search input sends its value to the API on change. It is not currently debounced. The clear button resets search to an empty string and returns to page one.

Search is performed server-side against:

- Request ID.
- Customer name.
- Provider ID or “Unassigned.”

### Status selection

The Radix Select provides the All/Pending/Accepted/Completed/Cancelled menu.

It normalizes `"all"` to an empty status parameter and resets pagination to page one.

### TanStack Table

TanStack Table owns table row/cell rendering and sorting behavior, but it is explicitly configured for server-side operations:

- `manualSorting: true` — the server performs sorting.
- `manualPagination: true` — the server returns only the requested page.
- `getCoreRowModel()` — TanStack creates the visible row model.
- Sorting changes reset the page to `1`.

The table columns expose:

- Request ID.
- Customer.
- Assigned provider.
- Status badge.
- Creation time.
- Last update time.

### Shared status badges

`lib/status.ts` owns `STATUS_STYLES`. Both `Requests` and `Detail` use the same classes, keeping status colors consistent.

- Pending — amber.
- Accepted — indigo.
- Completed — emerald.
- Cancelled — slate.

### Row interaction

Each `<tr>` has:

- `role="button"`.
- `tabIndex={0}`.
- An accessible label.
- An `onClick` handler.
- Enter and Space keyboard handling.

This makes the entire row open the detail dialog instead of requiring the request-ID text to be clicked.

### Pagination

`pages` is calculated from `data.total / data.pageSize`.

Previous is disabled when:

- The current data page is page `1`.
- The current response contains no items.
- A request is fetching.

Next is disabled when:

- The current page is the last page.
- The current response contains no items.
- A request is fetching.

Disabled controls use `cursor-not-allowed` and reduced opacity.

Both buttons use functional state updates and clamp the destination page within valid bounds.

### Loading, error, and empty states

- Loading: skeleton placeholders.
- Error: an accessible alert and Retry button.
- Empty: “No requests found” copy.
- Success: summary cards and table data.

## 6. Request detail component

### `components/Detail.tsx`

`Detail` renders a Radix Dialog for one selected request ID.

**Data flow:**

```text
Dashboard selected ID
  -> Detail query key ["request", id"]
  -> GET /api/requests/:id
  -> request object
  -> dialog content
```

The query supports:

- Loading skeleton.
- API error state.
- Retry action.
- Detailed request content.

### Displayed fields

- Customer.
- Request status badge.
- Pickup latitude and longitude.
- Destination latitude and longitude.
- Assigned provider or “Unassigned.”
- Creation timestamp.
- Last-update timestamp.

### Cancellation flow

Only a pending request belonging to an admin exposes cancellation controls.

1. The admin clicks **Cancel request**.
2. `confirming` becomes `true`.
3. A confirmation panel appears.
4. **Keep request** cancels the local confirmation state.
5. **Confirm cancellation** invokes `cancel.mutate()`.
6. `cancel.isPending` disables repeat submissions.
7. The mutation calls `POST /api/requests/:id/cancel`.
8. `onSettled` invalidates:
   - `["request", id]`.
   - `["requests"]`.
9. The request detail and list are refetched after success or failure.

If the API rejects the cancellation, `cancel.isError` renders the API message.

The dialog prevents repeat submission by disabling confirmation controls while `cancel.isPending` is true.

## 7. Provider component

### `components/ProviderMap.tsx`

This component combines a coordinate-style SVG map with a provider status list.

It runs two state mechanisms:

- TanStack Query fetches `/api/providers`.
- A one-second clock updates stale-location evaluation.

### Provider fetching

`["providers"]` contains the provider array. The component renders:

- Loading skeletons.
- Error and Retry state.
- An empty state.
- A map and provider list.

### Coordinate map

Providers are transformed into fixed SVG coordinates with:

```text
x = longitude offset
 y = inverse latitude offset
```

The values are clamped to keep markers inside the view.

Markers use status colors:

- Available — emerald.
- Busy — amber.
- Offline — slate.

Stale provider locations reduce marker opacity.

### Provider status badges

The provider list uses badges matching the map status colors:

- Available — emerald badge.
- Busy — amber badge.
- Offline — slate badge.

Each provider entry also shows its last update time and a stale indicator after 15 seconds.

## 8. Live synchronization

### `lib/useLive.ts`

This hook starts a polling loop on mount.

Every two seconds it requests:

```text
GET /api/events?after=<last-sequence>
```

The response contains:

- The server's current sequence number.
- New events since the provided sequence.

The hook tracks connection state:

- `connecting` — before the first successful result.
- `live` — event feed is reachable.
- `reconnecting` — polling failed.

### Event handling

For provider events, the hook updates the cached provider array with `applyEvent()`.

For request events, it updates a loaded request detail cache entry and invalidates the request list when a request status changed.

The hook invalidates all queries after:

- A prior network failure.
- The server sequence moves backward.

This resynchronization recovers from server restarts and missed events.

### `lib/sync.ts`

`applyEvent()` prevents stale or duplicate updates:

```text
if event.seq <= entity.seq -> ignore
else apply event data and update entity.seq
```

The event's timestamp becomes `updatedAt`, so stale-location calculations and UI timestamps remain consistent.

`isStale()` compares an update time with the current clock. Provider locations older than 15 seconds are stale.

## 9. Mock API and state store

### `lib/store.ts`

The mock store seeds:

- 32 requests across four statuses.
- Six providers.
- An empty event log.
- A shared sequence number.

It is attached to `globalThis` so it remains stable across Next.js route modules and development reloads.

### Deterministic simulator

A lazy simulator advances every two seconds based on elapsed wall-clock time. It:

- Moves one of the five reporting providers.
- Adds provider coordinate events.
- Periodically changes selected request statuses.
- Leaves `REQ-1001` through `REQ-1008` unchanged for stable testing.
- Retains the last 500 events.

Calling API routes invokes `tick()`, so the simulator advances when APIs are read.

### Request API

The request route handlers provide:

- `GET /api/requests` — server search/filter/sort/pagination.
- `GET /api/requests/:id` — request details or `404`.
- `POST /api/requests/:id/cancel` — admin-only cancellation or `401`, `403`, `404`, `409`.
- `GET /api/providers` — provider list.
- `GET /api/events` — sequence-based event feed.

### API response metadata

`GET /api/requests` returns:

- `items` — the current page rows.
- `total` — total matching rows.
- `page` — current server-confirmed page.
- `pageSize` — rows per page.
- `counts` — all-status counts independent of the current filter.

The list clamps invalid page numbers against the available number of result pages.

## 10. Shared types and utilities

### `lib/types.ts`

The shared TypeScript types define:

- Roles.
- Request statuses.
- Request and provider entities.
- Search page metadata.
- Live event variants.

Keeping these types shared prevents route responses and React components from drifting apart.

### `lib/status.ts`

This module centralizes request status badge classes so table and dialog status badges stay visually identical.

### `lib/client.ts`

The API wrapper:

- Prefixes relative paths with `/api`.
- Parses successful JSON responses.
- Parses API error JSON.
- Creates typed `ApiError` instances.
- Redirects protected API calls to `/login?expired=1` on `401` responses.

## 11. Component interaction walkthrough

### Login

1. User enters credentials.
2. Login route validates the account.
3. A session cookie is set.
4. Browser redirects to `/`.

### Opening a request

1. `useQuery` loads the requests page.
2. User activates a table row.
3. `selected` changes in `Dashboard`.
4. `Detail` loads `GET /api/requests/:id`.
5. The dialog displays the request data.

### Cancelling a request

1. An admin sees cancellation controls.
2. Confirmation is displayed before mutation.
3. The cancel mutation disables repeated submission.
4. The API validates session, role, origin, ID, and status.
5. A sequence event is appended.
6. Detail and list caches are invalidated and refreshed.

### Receiving live updates

1. `useLive` polls `/api/events` every two seconds.
2. Provider events update provider coordinates in the cache.
3. Request events update loaded details or invalidate list data.
4. Duplicate and older events are ignored by sequence number.
5. Provider stale indicators are recalculated every second.

## 12. Testing architecture

### Vitest

`tests/ops.test.ts` covers:

- Server-side filtering and pagination.
- Cancellation roles and invalid cancellation outcomes.
- Duplicate and outdated event protection.

### Playwright

`e2e/ops.spec.ts` covers a critical browser flow:

- Login.
- Request API error recovery.
- Retry.
- Search for `REQ-1001`.
- Open the full row.
- Confirm cancellation.
- Verify the cancelled status in the dialog.

## 13. Summary

The application is organized around a clear server-state flow:

```text
User interaction
  -> React component state
  -> TanStack Query request
  -> Next.js route handler
  -> Auth/session validation
  -> Mock store or simulator
  -> JSON response or live event
  -> Cache update or invalidation
  -> React UI rerender
```

Each page and component owns a focused part of that flow, while shared utilities keep authentication, API calls, status styling, event ordering, and stale-data rules consistent across the application.
