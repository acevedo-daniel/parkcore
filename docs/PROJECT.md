# ParkCore - Project

> Product scope, actors, domain model, and durable business rules.

## Product

ParkCore is a bilingual app for everyday parking operations. Owners can manage facilities and vehicle stays, while visitors can browse facilities listed for public discovery. The catalog uses fictional `SHOWCASE` data, and the in-app demo gives each owner session its own isolated workspace.

The product focuses on the operational state of a parking facility: whether it is open for intake, how much capacity remains, which vehicles are currently inside, and how an individual stay is completed or cancelled.

## Problem

The operator needs a clear view of active facilities, vehicles on site, available capacity, and the rate attached to each stay. ParkCore brings these tasks into one workflow.

## Actors

| Actor          | Capabilities                                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Public visitor | Browse, search, filter, and view eligible parking facilities.                                                                          |
| Owner/operator | Register with first name, last name, email, password, and timezone; manage a profile and owned parkings; and operate parking sessions. |

The API also distinguishes non-credentialed `DEMO` and `SHOWCASE` identities. Demo access is time-bounded; showcase identities cannot operate or edit parking data.

Driver information can be recorded as visit data during check-in, but drivers do not have ParkCore accounts or direct API access.

## Scope

### In scope

#### Public experience

- List active parking facilities.
- Search and filter the catalog by address and hourly rate.
- View public parking details.
- Estimate an advisory stay cost from a facility's current hourly rate.
- Open Google Maps directions from a facility's public coordinates.
- Navigate paginated catalog results.
- Receive a public not-found state for unavailable facilities.
- Start an isolated operator demo without exposing its facilities through public discovery.

#### Owner experience

- Register and authenticate as an owner with a valid IANA timezone. The browser supplies its timezone when available, and the API falls back to `America/Argentina/Buenos_Aires`.
- Use a responsive operations shell with persistent wide navigation and compact top and bottom navigation.
- Manage the owner profile.
- Create and edit owned parking facilities.
- Activate or deactivate a parking.
- Scan server-derived facility state, occupancy, capacity, publication, neighborhood, and address with separate operation, edit, and history actions.
- View occupancy and active sessions.
- Check vehicles in.
- Complete or cancel active sessions.
- Review paginated session history.

#### Operational model

- Reuse a parking-scoped vehicle identity across visits.
- Track `ACTIVE`, `COMPLETED`, and `CANCELLED` sessions.
- Calculate capacity from concurrent active sessions.
- Preserve the hourly rate and currency that applied when a session started.
- Review history by parking-local today, 7-day, and 30-day periods.
- Export complete filtered history and view revenue grouped by currency.

#### Client preferences

- The web client supports Spanish (`es-AR`) and English (`en-US`), with Spanish as the default.
- Appearance supports `system`, `light`, and `dark` preferences.
- Language and appearance preferences persist in the browser and apply without changing the current route or form state.
- The system appearance follows the operating system only while `system` is selected.
- Shared navigation, appearance, loading, error, and feedback messages use parity-checked Spanish and English catalogs.
- Shared authentication, profile, parking, check-in, occupancy, and session workflows use the same catalogs for labels, validation, recovery messages, status announcements, and accessible names. Changing language revalidates visible form feedback without remounting the form or losing entered values.

### Out of scope

ParkCore does not include:

- reservations or advance booking;
- payments or payment-provider integrations;
- a multi-sided marketplace;
- registered driver/customer accounts;
- employees, additional operator roles, or RBAC;
- reviews, public feedback, or moderation;
- physical slots, floors, sectors, or numbered spaces;
- public hard deletion of parkings.

## Domain model

### User and Parking

`User` is an identity with one of three kinds: `OWNER`, `DEMO`, or `SHOWCASE`. Owners authenticate with credentials. Demo and showcase identities have no credentials; demo identities include an expiration time. Every `Parking` belongs to exactly one user.

`Parking.isActive` controls operational availability:

- active parkings may accept new check-ins and can appear publicly when listed and owned by an eligible identity;
- inactive parkings remain visible to their owner but are hidden from public discovery and reject new check-ins.

`Parking.isListed` is stored publication state. Public discovery includes only parking owned by `SHOWCASE` identities when `isListed=true` and `isActive=true`. OWNER and DEMO identities can store `isListed`, but in this demo it never publishes their parking. Public responses expose a restrained showcase marker, derived availability, available spaces, occupancy, and next opening without exposing owner identity or credentials.

Protected owner parking responses also expose the server-derived operational snapshot: active session count, free capacity, occupancy percentage, schedule open state, availability state including `PAUSED`, and the next opening when the facility is scheduled and currently closed. The snapshot is calculated from active sessions scoped to the facility and is returned by owner listing, create, and update operations.

Check-in eligibility is evaluated again at the database write boundary. The API returns stable conflict codes for inactive, closed, full, duplicate-active, and concurrent check-in outcomes; a closed response may include the parking-local next opening timestamp. A rejected check-in does not create a vehicle or change its stable metadata.

A parking also owns its configured capacity, hourly rate, currency, location, and the vehicles and sessions associated with that facility.

The canonical SHOWCASE identity is a stable, non-credentialed account created by database setup. It owns six fictional Buenos Aires facilities: five listed active facilities used by public discovery and one paused unlisted facility retained as operational proof. The `showcase:refresh` maintenance command rebases its time-dependent sessions around an optional reference time without changing facility or asset identity. SHOWCASE data is read-only through the application and is always marked as fictional demonstration data in public responses.

Each demo entry creates an isolated four-hour DEMO sandbox with its own canonical facilities, vehicles, and sessions. Reset restores only the authenticated sandbox without extending its expiry. Expired or deleted DEMO access is rejected with a machine-readable `DEMO_EXPIRED` authentication error, and the browser clears the stale session so the visitor can start a new demo.

### Vehicle

`Vehicle` represents stable vehicle identity within one parking.

Its identity is parking-scoped, so the same normalized plate may exist independently at different facilities. Plate normalization trims the input, uppercases it, and removes non-alphanumeric characters. A returning check-in can update the vehicle's type, brand, or model from the values confirmed for that visit. Customer name, phone, and notes belong to the visit and are not copied from earlier sessions.

### ParkingSession

`ParkingSession` represents one actual stay.

A session owns visit-specific data such as:

- start and end time;
- customer name and phone when provided;
- operational notes;
- status;
- hourly-rate and currency snapshot;
- final amount when completed.

The lifecycle is deliberately small:

```text
check-in -> ACTIVE

ACTIVE --checkout--> COMPLETED
ACTIVE --cancel----> CANCELLED
```

`COMPLETED` and `CANCELLED` are terminal states.

An `ACTIVE` session has no `endTime`. Both terminal transitions record the time they occur; cancellation leaves `totalAmountCents` null.

Network analytics use the owner's IANA timezone. Parking history periods, displayed session times, and CSV timestamps use the parking's IANA timezone. Revenue summaries never combine ARS and USD amounts into one total.

The owner overview summarizes network activity: vehicles on site, free capacity, facility status, completed stays, and revenue trends. It flags full or nearly full facilities, paused facilities, and long-running stays. Revenue is shown by currency. If an analytics section is unavailable, parking operations remain accessible.

## Capacity and pricing

Capacity is the maximum number of simultaneous `ACTIVE` sessions in a parking. ParkCore does not model individual physical spaces.

Money is stored in integer cents. ParkCore supports `ARS` and `USD` without exchange-rate conversion.

At check-in, the session snapshots the parking's hourly rate and currency. Checkout therefore uses the terms that applied when the stay began, even if the parking configuration changes later.

Billing uses started hours with a one-hour minimum:

```text
elapsedHours = (checkoutTime - startTime) / 3,600,000
chargedHours = max(1, ceil(elapsedHours))
totalAmountCents = chargedHours * hourlyRateCents
```

The public estimator applies the same started-hour rule to the facility's current rate. It is advisory only: it does not reserve capacity or create a session.

## Business rules

- Public parking reads use one eligibility pipeline: eligible owner kind, listed state, active state, text search across title, neighborhood, and address, currency-safe price filtering, derived availability filtering and ordering, then pagination.
- Public availability is ordered as `AVAILABLE`, `LIMITED`, `FULL`, and `CLOSED`; a public price range requires an explicit currency context.
- Credential login is available only to `OWNER` identities.
- Only an authenticated `OWNER` or unexpired `DEMO` identity may modify a parking or operate its sessions.
- `SHOWCASE` identities cannot reach owner mutation or operation paths.
- Demo access tokens expire no later than the associated demo identity.
- Each demo entry creates its own four-hour DEMO owner and canonical scenario inside one transaction.
- Demo reset regenerates only the authenticated DEMO owner's scenario and preserves its original expiry.
- Expired or deleted DEMO subjects are rejected with `code=DEMO_EXPIRED`.
- Bounded opportunistic cleanup runs during demo creation, and `demo:cleanup` removes only expired DEMO owners.
- An inactive parking cannot accept a new check-in.
- A parking cannot exceed its configured number of concurrent active sessions.
- The same parking/vehicle pair cannot have more than one active session.
- Checkout and cancellation transition only an `ACTIVE` session.
- Terminal sessions retain their terminal `endTime`; cancelled sessions retain a null amount.
- Checkout calculates from the session's stored pricing snapshot.
- History periods are parking-local `today`, `7d`, or `30d` filters, and aggregates cover every filtered session rather than only the current page.
- History CSV exports use local-offset ISO timestamps, include the parking timezone, exclude default customer contact columns, and leave cancelled totals empty.
- Vehicle identity is managed through the check-in workflow; there is no standalone vehicle CRUD surface.

## Current limitations

- Capacity represents concurrent vehicles, not mapped physical spaces.
- The public experience is discovery-only: it cannot create or alter parking sessions.
- Driver/contact data belongs to an individual stay and does not create a customer account.

## Related documentation

- [README](../README.md)
- [Architecture](ARCHITECTURE.md)
- [Development](DEVELOPMENT.md)
- [Testing](TESTING.md)
- [Deployment](DEPLOYMENT.md)
