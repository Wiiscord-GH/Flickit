# CLAUDE.md

Project notes for Claude Code. Keep this file up to date: add non-obvious decisions,
conventions, gotchas and new tables/routes here.

## Project

**Flickit** (from *flicken*; official name in the team's deliverables:
"Fahrradreparaturstationen-Community") – university team project (FHV, course
"Projektbasierter Einstieg ins Software Engineering", Team A). Stack: React 19 + TypeScript
+ Vite 8, MUI 9 (light/dark follows the OS), React Router 8, Supabase (cloud, no local Docker).
Early stage: app shell with two tabs – **Karte** (Leaflet map with the repair stations from Supabase, tool filter, user location, bike routes and problem reports) and **Anleitungen** (menu to narrow down the problem → step-by-step repair guides, see *Repair guides*). Optional login (account entry in the navigation, see *Accounts*); admins and superadmins get the pages „Meldungen“ (see *Reports*) and „Station anlegen“ (see *Adding stations*), superadmins a page „Konto anlegen“ (see *Accounts*). Tables: `stations`, `tools`, `station_tools`, `guides`, `guide_steps`, `guide_tools`, `guide_menu`, `profiles`, `reports`.

[README.md](README.md) only has the background and a short install guide for humans; the DB workflow lives under *Commands* and *Database rules* below.

### Working rules from the course

- Requirements come from the team's analysis, not from the lecturer. Don't invent features; build what the vision/backlog below says and ask when unclear.
- Analysis and justified decisions count more than technical completeness.
- AI-generated code must stay understandable for the team: keep it simple and readable, and explain non-obvious choices.

## Product

### Vision (chosen variant: "Werkzeug zuerst")

> Hilft **zeitkritischen Radfahrenden**, die bei fehlendem Werkzeug an einer
> Reparaturstation ohne Zeitverlust eine Ausweichstation mit der benötigten
> (Spezial-)Ausstattung finden möchten, indem sie Fehlfahrten und Suchaufwand vermeidet und
> gezielt zu Stationen mit passender Ausstattung navigiert. Anders als statische Karten
> ohne Echtzeit-Werkzeugstatus.

Rejected: "Karte zuerst" (manual searching) and "Problem zuerst" (needs a diagnosis first).

### Personas

- **Annett (primary):** 53, not technical and not handy → very simple UI, easy repair guides. Frustrated by wrong/outdated station data and complex software.
- **Alex (secondary):** 26, international student, tech-savvy and impatient, road bike that needs a special valve adapter → tool filter, live tool status, **no mandatory login**.

### User stories

- 1.1 Step-by-step repair guide for a concrete problem (Annett)
- 1.2 Find out which tools a defect requires (Annett)
- 1.3 See nearby stations matched against the needed tools (Annett)
- 2.1 Search all stations' inventory for a specific special tool (Alex)
- 2.2 Report a missing/defective tool instantly and **anonymously**; status updates for everyone (Alex)
- 2.3 After a report, get the nearest working alternative station + route (Alex)

### MVP flow (storyboard)

1. "Welches Werkzeug brauchst du?" – tool checkboxes (Pumpe, Reifenadapter, Schraubenzieher, Inbus) → "Suchen"
2. "Passende Stationen" – only stations that have **all** selected tools working, sorted by distance (browser geolocation)
3. Station detail with per-tool status → "Mangel melden" (pick tool, "Meldung senden", no login) – done, see *Reports*
4. "Alternative Station" – nearest station with that tool + "Route zeigen" (handing off to the maps app would be enough; the app draws the route in the map instead, see *Map*)

Later: repair guides per defect (Annett), ratings, photos, maintenance dashboard for station operators (ÖAMTC), English UI/pictograms.

**Non-functional:** core flow works without an account; very simple (used outdoors under time pressure); show how fresh the data is (for tools currently **not** met, see *Open points*).

### Mobile first (team decision)

**Primary target is the mobile view (phone, portrait); the desktop web view comes second
but must still work.**
- Design and build every screen for ~360–430 px width first, then extend it with MUI breakpoints (`sx={{ … , md: … }}`) for larger screens. Never the other way round.
- Large touch targets (≥ 48 px), main actions within thumb reach (bottom area), no hover-only interactions.
- One column on mobile; extra columns or side panels only from `md` up.
- Check every change in the browser's device emulation (e.g. iPhone/Pixel) **and** at desktop width.
- **Navigation (team decision):** two tabs – **Karte** and **Anleitungen** – plus the account entry (`accountItem` in `RootLayout`): third tab on mobile, bottom of the side drawer on desktop, labelled „Anmelden“ or the username. To add a tab, extend `navItems` in `RootLayout` and add the route. Admin pages (`adminItems`): the desktop drawer also shows **„Meldungen“** and **„Station anlegen“** (admins + superadmins) and **„Konto anlegen“** (superadmins only) below Anleitungen; on mobile there is no extra tab, the pages are reached through buttons on the account page (hidden from `md` up) and highlight the account tab. Their back arrow is shown on mobile only.
- iPhone safe area: `viewport-fit=cover` is set; anything fixed at the bottom needs `env(safe-area-inset-bottom)`.

### Domain / data model

Implemented (details under *Current schema*):
- `stations` – name, lat/lng, address, operator, status (verfügbar/nicht verfügbar, e.g. construction or winter closure) + status_updated_at. Unavailable stations stay on the map as a **red** marker (without filter) and are hidden as soon as a tool filter is active; available stations with a tool that fehlt/defekt are **yellow**, see *Map*.
- `tools` – catalogue: Pumpe, Ventiladapter, Reifenheber, Inbus, Torx T25, Konusschlüssel 8/10 + 9/11, Steuersatz-/Pedalschlüssel, Schraubenzieher (based on ÖAMTC station equipment)
- `station_tools` – station × tool, status (vorhanden/fehlt/defekt). Availability lives here, not on the tool.
- `guides`, `guide_steps`, `guide_tools`, `guide_menu` – repair guides, see *Repair guides*
- `reports` – problem reports for a station or a tool, see *Reports*

Not stored: route, user location and bike.

### Reports (Probleme melden)

User story 2.2. Two entry points in the `StationCard`: the warning icon in the header (problem with the whole station) and a tap on a tool chip (problem with that tool). Both open `ReportSheet` (bottom drawer like the tool filter): pick the kind, optional description (required for „Anderes Problem“), „Meldung senden“.
- Kinds: station `beschädigt`/`gesperrt`/`abgebaut`/`sonstiges`, tool `fehlt`/`defekt` (labels in `lib/reports.ts`; the DB checks that kind and target match).
- **Works without an account.** The reporter comes from the session (`reported_by` default `auth.uid()`, null = anonymous); the API can't set it (column grants).
- **Team decision:** a report by a signed-in user (any role) changes the status at once – the station becomes „nicht verfügbar“, the tool „fehlt“/„defekt“ (trigger `apply_report`). An anonymous report is **only stored** and changes nothing, so nobody can take stations off the map without an account. This deviates from story 2.2 („status updates for everyone“) on purpose. The form tells the user which case applies.
- After sending, the map reloads the stations in the background (`reload` in `useStations`), so the marker and chips show the new status. `MapPage` stores only the selected station's id for this.
- **Admin page „Meldungen“** (`/meldungen`, `ReportsPage`): for admins and superadmins only. **Desktop:** entry „Meldungen“ in the side drawer, content as a **table** (columns Was, Station, Status, Offene Meldungen, button). **Mobile:** no tab – button „Meldungen bearbeiten“ on the account page (`/anmelden`, hidden from `md` up), back arrow to it, content as a **list** (a table doesn't fit 360 px). Table vs. list is chosen with `useMediaQuery` (`md`). Both show one row per problem – a station that is nicht verfügbar, a tool that fehlt/defekt, or anything with **open** reports (`collectProblems` in `lib/reports.ts`), newest report first. Each row: tool or „Ganze Station“, current status, station name + address, the open reports (kind, note, date, username or „anonym“) and a button **„Fehler behoben“** (in the list below the text on phones, on the right from `sm`).
- „Fehler behoben“ (after a confirmation dialog) calls the RPC `resolve_problem`: it sets all **open** reports for that station (only the station-level ones) or that tool to **`erledigt`** – reports are never deleted, so the history stays – and sets the status back to „verfügbar“ / „vorhanden“ (also for a tool without status, which then counts as vorhanden). The page only loads `offen` reports (`fetchOpenReports`); done ones are only visible in the dashboard so far.
- Other users never see reports (RLS); the page shows them „Nur für Admins“. The role check in the frontend (`isAdmin` in `lib/auth.ts`) is only for display, the DB checks it again (`private.is_admin()`).

### Adding stations (Station anlegen, bearbeiten, löschen)

- Page `/station-anlegen` (`CreateStationPage`) for **admins and superadmins**; desktop: entry in the side drawer, mobile: button „Station anlegen“ on the account page (back arrow to it, mobile only). Others see „Nur für Admins“.
- Form, one column (max. 560 px from `sm`, a bit wider than the other forms so the map is big enough): **Standort** (required) – `LocationPicker`, a small Leaflet map: tap to set the position (marker = `newStationIcon`), or „Mein Standort“ (asks for the location only on that tap, then zooms to 17); then **Name** (optional, empty = „Reparaturstation“), **Adresse**, **Betreiber**, and checkboxes **Werkzeuge vor Ort** (ticked = vorhanden, the rest stays unknown).
- Saving calls the RPC `create_station` (`createStation` in `lib/stations.ts`), so station and tools are created together and the DB checks the role. Success and error messages sit right above the button (on phones that's where you are); the form is cleared for the next station. The map shows the new station the next time it is opened (it loads stations on mount).
- **Deleting:** red delete icon („Station löschen“ as tooltip/label) in the header of the `StationCard`, left of the report icon (order: bearbeiten, löschen, melden, schließen; on request icon only, no text button), only for admins and superadmins. A dialog asks first („… wird mit allen Werkzeugangaben und Meldungen endgültig gelöscht“), then the RPC `delete_station` (`deleteStation` in `lib/stations.ts`) deletes it; `station_tools` and **all its reports** (also the `erledigt` ones) go with it via `on delete cascade`. The map closes the card and reloads the stations.
- **Editing:** pencil icon („Station bearbeiten“ as tooltip/label) in the `StationCard` header, left of the delete icon, only for admins and superadmins. It opens `EditStationSheet` (bottom drawer like `ReportSheet`, max. 560 px from `md` because of the map): Standort (`LocationPicker`, starts zoomed onto the station), Name, Adresse, Betreiber, Status (verfügbar/nicht verfügbar) and one select per catalogue tool (Vorhanden/Fehlt/Defekt/**Unbekannt** = no `station_tools` row). „Speichern“ calls the RPC `update_station` (`updateStation` in `lib/stations.ts`), which replaces all fields and the whole tool list at once. The sheet closes, the map reloads the stations and drops a shown route (it could lead to the old position). **Reports are not touched:** open reports stay open on „Meldungen“ until someone taps „Fehler behoben“, even if the edit already fixed the status. `StationCard` gets the tool catalogue as `tools` prop from `MapPage` (already loaded by `useStations`).
- On phones the header has four 48 px icons for admins, leaving only ~110 px for the title at 360 px width, so the title hyphenates (`hyphens: auto`, works because `<html lang="de">`) instead of overflowing.
- Not built (not requested): address lookup from the position, warning about a station that already exists nearby.

### Repair guides (Anleitungen)

Covers user stories 1.1–1.3 and is the bridge for Annett (she doesn't know which tool she needs).
- **Menu** to narrow down the problem: a tree with any number of levels (`guide_menu.parent_id`), e.g. „Reifen & Schlauch“ → „Reifen ist platt“ → guide. An entry either has children or opens a guide (`guide_id`); several entries may open the same guide. Problems are phrased in everyday language.
- **Guide page:** „Das brauchst du“ at the top – tools at the station (`guide_tools`, as chips) + button „Passende Stationen finden“ (`mapLinkForTools`, hidden if no tool is needed) and material to bring along (`guides.materials`, plain text because the map can't filter for it) – then the steps as a plain numbered **list** (no step-by-step mode).
- **No bike types** (decided): no selector, no per-type variants. Guides are written so they work for all common bikes, e.g. the wheel never has to be removed (hard with hub gears or an e-bike motor).
- A tool that is only *sometimes* needed (e.g. Ventiladapter, Inbus for some pedals) is only mentioned in a step's text and **not** added to `guide_tools`, otherwise the map filter is stricter than necessary for everyone.
- Text only for now, no images. Content comes through migrations (`seed_guides`), linked by title, not by id.
- With the invented tool data (`seed_station_tools`) every guide has matches (e.g. „Schlauch flicken“ 55 stations, „Pedal festziehen“ 20). A map with 0 matches and the „Filter aufheben“ notice is still possible with combined tool filters; that's a data problem (solved by reports/confirmations), not a UI bug.

### Open points

- The primary persona (Annett) isn't served by the chosen vision, which focuses on Alex. The bridge is the Anleitungen tab (problem → guide → map filtered on the needed tools, see *Repair guides*).
- Crowdsourced data can't *guarantee* equipment, so show status age and confirmations instead. **Decided 2026-10-29:** the tool confirmation date („Zuletzt bestätigt“, `station_tools.last_confirmed_at`) was removed from the station card and dropped from the DB (`drop_last_confirmed_at`), because nothing else used it and the values were mostly invented. Only stations still have a date (`status_updated_at`, „nicht verfügbar seit …“). How fresh the tool data is, is open again; it would need a new column.
- Anonymous reports can be abused. They no longer change any status (see *Reports*), but they can still flood the table. Still open: rate limits, admin review, and what to do with anonymous reports (e.g. confirmation by other users).
- Which valve types/adapters should the catalogue track? Road bikes usually have Presta/Sclaverand valves, others Schrader or Dunlop.
- The start data (74 stations in Vorarlberg) was imported once from OpenStreetMap: ODbL licence, so the "© OpenStreetMap" attribution must stay visible. OSM only says clearly whether there is a pump (and, rarely, a screwdriver), so every other tool is unknown (no `station_tools` row) until someone confirms it. To make filter and guides usable, `seed_station_tools` adds **invented but plausible** tool data (a typical kit per station type, a few fehlt/defekt; 5 stations stay unknown). It deliberately looks real in the app, but it isn't – remove it before real operation (how: comment in the migration; when re-running the `station_tools` part of `seed_stations_vorarlberg`, leave out `last_confirmed_at`/`confirmed_on`, the column no longer exists). The OSM rows were left unchanged. The same goes for the station status from `seed_station_status` (5 stations nicht verfügbar: 3 winter closures in the mountains, 1 construction site, 1 removed; the others verfügbar since their latest tool confirmation). Addresses are the nearest street from Nominatim. Admins add stations on the page „Station anlegen“ (see *Adding stations*); admins edit and delete them with „Station bearbeiten“/„Station löschen“ in the `StationCard` (see *Adding stations*).
- Accounts exist now (see *Accounts*), but login stays **optional**: the core flow runs as `anon` (reading stations/tools, sending reports). Being signed in matters for reports (status changes at once); admins and superadmins also get the page „Meldungen“. Admin and superadmin don't differ yet.

### Accounts

- **Supabase Auth** does login, password and session (decided instead of an own password table: bcrypt hash in `auth.users.encrypted_password`, refresh tokens, rate limiting, and RLS knows the user via `auth.uid()` – a role kept only in the browser could be faked). `profiles` only holds username and role.
- Login is by **username + password**. Supabase Auth needs an e-mail, so every account's address is `<username>@flickit.invalid` (`.invalid` is reserved, no mail is ever sent there); `signIn` in `lib/auth.ts` builds it. The username is the part before the @.
- Roles: `superadmin`, `admin`, `user` (UI labels in `ROLE_LABELS`). **Only superadmins create accounts** (team decision), there is no registration in the app. Public sign-up must stay **off** in the Supabase dashboard (Authentication → Sign In / Providers → „Allow new users to sign up“), otherwise anyone could take a username via the API.
- **Creating an account:** page „Konto anlegen“ (`/konto-anlegen`, `CreateAccountPage`, superadmins only): name, password (min. 8 characters), role (User/Admin/Superadmin, default User). Creating auth users needs the secret key, so the page calls the **Edge Function `create-user`** ([supabase/functions/create-user/index.ts](supabase/functions/create-user/index.ts)) through `createAccount` in `lib/auth.ts`. The function uses `withSupabase({ auth: 'user' })` from `@supabase/server` (checks the caller's JWT, handles CORS, gives an admin client from `SUPABASE_SECRET_KEYS`), checks that the caller's profile is `superadmin`, validates name/password/role again, calls `auth.admin.createUser` with `<username>@flickit.invalid` and `email_confirm`, then sets a higher role in `profiles` (if that fails it deletes the new account again). Errors come back as `{ error: '<code>' }` and are translated by `createAccountErrorMessage`. `@supabase/server` needs the new asymmetric JWT signing keys (the project uses ES256) – legacy HS256 JWTs aren't supported.
- Fallback without the app: Supabase dashboard → Authentication → Users → „Add user“ → „Create new user“ with `<username>@flickit.invalid`, a password and „Auto Confirm User“. The trigger creates the profile with role `user`; a higher role is set in the SQL editor: `update public.profiles set role = 'admin' where username = '…';`
- „Abmelden“ only signs out this device (`scope: 'local'`), so shared test accounts aren't logged out elsewhere.
- Wrong username and wrong password get the same message („Name oder Passwort ist falsch.“), so nobody can find out which usernames exist.

## Language

UI text, README, code/SQL comments, policy names and commit messages are **German**.

## Commands

- `npm run dev` – dev server at http://localhost:5173 (uses the cloud DB)
- `npm run build` / `npm run lint` – no tests yet; verify changes with both
- `npm run db:migration -- name` → `db:status` → `npx supabase db push --dry-run` → `db:push` → `db:types`
- Edge Functions: `npx supabase functions deploy <name> --use-api` (bundles on the server, no Docker needed). `verify_jwt` stays on (default), user-facing functions get a user JWT.

## Structure

- [src/router.tsx](src/router.tsx) – all pages are children of `RootLayout`; add new routes above the `*` route. `/` = `MapPage`, `/anleitungen` = `GuidesPage` (top menu level), `/anleitungen/thema/:entryId` = `GuidesPage` (entries below a menu entry), `/anleitungen/:guideId` = `GuidePage`, `/anmelden` = `LoginPage` (login form, or the own account with „Abmelden“ when signed in, plus „Meldungen bearbeiten“/„Station anlegen“ for admins), `/meldungen` = `ReportsPage` (admins only, see *Reports*), `/station-anlegen` = `CreateStationPage` (admins only, see *Adding stations*), `/konto-anlegen` = `CreateAccountPage` (superadmins only, see *Accounts*)
- [src/layouts/RootLayout.tsx](src/layouts/RootLayout.tsx) – app navigation from the `navItems` array: **floating, pill-shaped bottom tab bar on mobile** (translucent with blur), permanent side drawer from `md` up. No global AppBar – each page renders its own header. `main` is a flex column, so a page can fill the screen with `flex: 1` (as the map does). `main` has **no bottom padding** – content runs behind the floating tab bar; scrollable pages must reserve space themselves with `bottomNavSpace` from [src/layouts/bottomNav.ts](src/layouts/bottomNav.ts) (`pb`/`mb`).
- [src/pages/](src/pages/) – one file per page. Page headers/text use `<Container maxWidth="md" sx={{ mx: 0, px: { md: 4 } }}>` – left-aligned next to the desktop drawer. Empty states are centred in the whole remaining area (`flex: 1` box), not inside the container. Pages with a title use `PageHeader` (with `backTo` it shows a back arrow that works like the browser's back button and falls back to `backTo` when the page was opened directly).
- [src/components/](src/components/) – shared components (`AuthProvider`, `EditStationSheet`, `EmptyState`, `LocationPicker`, `PageHeader`, `PasswordField`, `ReportSheet`, `StationCard`, `ToolFilterSheet`)
- [src/hooks/](src/hooks/) – `useGeolocation` (browser location, never stored), `useStations` (loads all stations and the tool catalogue from Supabase; `reload` refreshes in the background), `useGuideMenu` (loads the whole guide menu once and keeps it in a module variable, so browsing levels and „back“ need no loading), `useGuide` (one guide with steps and tools), `useAuth` (login status + own profile from `AuthProvider`, which wraps the router in `main.tsx`), `useProblems` (stations + tools + reports for the admin page, with `reload`)
- [src/theme.ts](src/theme.ts) – MUI theme: light/dark follows the OS (`colorSchemes` + `cssVariables`), primary green, `warning` amber-yellow instead of MUI orange (yellow markers, also warning alerts), radius 12. Use theme tokens (`primary.main`, `action.selected`, `var(--mui-palette-…)`) instead of hard-coded colours.
- [src/lib/supabaseClient.ts](src/lib/supabaseClient.ts) – typed `supabase` client
- [src/lib/stations.ts](src/lib/stations.ts), [src/lib/routing.ts](src/lib/routing.ts), [src/lib/mapIcons.ts](src/lib/mapIcons.ts), [src/lib/toolFilter.ts](src/lib/toolFilter.ts), [src/lib/guides.ts](src/lib/guides.ts), [src/lib/auth.ts](src/lib/auth.ts), [src/lib/reports.ts](src/lib/reports.ts), [src/lib/leafletStyles.ts](src/lib/leafletStyles.ts) – station/tool queries + `createStation`/`updateStation`/`deleteStation` (Supabase), bike routing, marker icons, tool filter (see *Map* below), guide/menu queries, sign-in/out + profile, sending/reading/resolving reports, shared Leaflet styles (`leafletStyles(theme)`, used by `MapPage` and `LocationPicker`)
- [src/lib/database.types.ts](src/lib/database.types.ts) – **generated** by `db:types`, never edit by hand
- [supabase/migrations/](supabase/migrations/) – the source of truth for the schema
- [supabase/functions/](supabase/functions/) – Edge Functions (Deno, run on Supabase): `create-user`. Not part of the Vite build/`tsc`.

## Code style

- No semicolons, single quotes, 2-space indent, trailing commas.
- Components: `function Name() { … }` + `export default Name`.
- MUI from the barrel (`@mui/material`), style via `sx`, no CSS files. Responsive values mobile-first: the base value is for phones, overrides go in `sm`/`md`.
- Router APIs from `react-router`; links on MUI components via `component={Link} to="…"`.
- `verbatimModuleSyntax` → `import type` for type-only imports.

## Map

- **Leaflet + react-leaflet** with OpenStreetMap tiles: free, no API key, simple API. `leaflet/dist/leaflet.css` is imported in `MapPage` and `LocationPicker` – the one allowed CSS import (both, so a page with a map works when opened directly).
- Stations come from our own `stations` table (with `station_tools` → `tools` embedded), **all at once** when the page opens. The API returns at most 1000 rows by default, so once there are more stations, load only the visible map area (filter on `lat`/`lng`).
- External services, both free without a key but only meant for light use (replace before real operation):
  - Routes: FOSSGIS OSRM bike profile (`routing.openstreetmap.de/routed-bike`), drawn in the map. There is deliberately no hand-off to a navigation app (removed on request). The route is calculated once from the location at the time of the tap and does **not** follow the user while riding (decided to keep it that way). Below the bike time the `StationCard` shows the time on foot (e.g. pushing a broken bike): only an estimate along the bike route at 5 km/h (`walkingDuration` in `lib/routing.ts`, same speed as OSRM's foot profile), no second request for a real walking route.
  - Tiles: `tile.openstreetmap.org`; the attribution "© OpenStreetMap" must stay visible (ODbL, also covers the imported station data). The optional "Leaflet" prefix is switched off (`prefix={false}`) on request.
- **Tool filter** (MVP steps 1–2): the selection lives in the URL, `/?werkzeug=<tool id>` (repeatable, ids from `tools`). With a filter, a station matches only if it is `verfügbar` and **all** selected tools have status `vorhanden`; defect, missing and unknown don't count (`matchesToolFilter`). Without a filter all stations are shown. Marker colours (`stationIcon` in `lib/mapIcons.ts`): **green** = verfügbar, **yellow** = verfügbar but at least one tool fehlt or is defekt (class `limited`; unknown tools don't count; also shown with an active filter, even if the broken tool isn't one of the filtered ones), **red** = nicht verfügbar (class `unavailable`; the `StationCard` explains it with „Diese Station ist seit … nicht verfügbar“). Tool chips in the card: green = vorhanden, red = fehlt/defekt (told apart by text and icon). Any page can link to the filtered map with `mapLinkForTools([toolId])` from `lib/toolFilter.ts` – used by the button in `GuidePage`. Filter changes use `replace`, so "back" leaves the map instead of undoing each change.
- `ToolFilterSheet` is a bottom drawer ("Welches Werkzeug brauchst du?") with a station count per tool; "N Stationen anzeigen" applies it and is disabled at 0 matches. A link can still lead to 0 matches → the map shows a notice with "Filter aufheben". The filter button is hidden while a `StationCard` is open (not enough space on phones).
- **„Nächste Station“** (FAB above the filter button, same paper look, hidden while a `StationCard` is open): selects the nearest **verfügbar** station that matches the active filter (straight-line distance; unavailable stations are never a target, also not without filter or in the first camera view) and fits it together with the user location (max. zoom 15). It does not start a route; that stays one tap on „Route anzeigen“ in the card. Without a location it searches from the map centre and shows the location notice. Disabled at 0 matches. It uses `flushSync` so the card is rendered before `fitMapTo` measures the bottom overlay.
- Camera: the first view (once location **and** stations are loaded) shows the user plus the nearest matching station, max. zoom 15. Applying a filter with no match in view zooms out to the nearest match.
- Leaflet renders its own HTML, so it is styled with class names (`station-marker`, `user-location`, `route-line`, …), using `var(--mui-palette-…)`: rules for every map (container, controls, attribution, station markers, dark tiles) in `leafletStyles` (`lib/leafletStyles.ts`), map-only rules (user location, route, hidden zoom buttons on phones) in `mapStyles` in `MapPage`. Markers are `divIcon`s (Leaflet's default marker images break in the Vite build). Dark mode darkens the tiles with a CSS filter.
- `MapPage` is full-bleed without a header; overlays (notices top, location button + `StationCard` bottom) sit above the map with `zIndex: 1` (the map container has `zIndex: 0`, so Leaflet's own z-indexes stay inside it). The attribution sits at the very bottom left; on phones it is 10 px text / 12 px high so it fits into the 12 px gap below the floating tab bar (don't make it bigger, it must stay visible).
- Geolocation only works on **HTTPS or localhost**. On a phone over `vite --host` (plain http) the location stays unavailable.
- Firefox logs "MouseEvent.mozPressure / mozInputSource sollte nicht mehr verwendet werden" on map clicks. It comes from Leaflet 1.9.4 itself (it copies every click event with `extend({}, e)` for its `preclick` event), is harmless and can't be fixed in our code. Only Leaflet 2 changes this, and react-leaflet 5 doesn't support it yet.

## Environment

- `.env.local` (gitignored): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Only the publishable key may go in the frontend.
- `SUPABASE_DB_PASSWORD` is exported per terminal session for `db:push` (without it the CLI times out).

## Deployment

- **Cloudflare Workers** (static assets only, free), set up in the dashboard with *Import a repository* (Workers Builds): every push to `main` runs `npm run build` and `npx wrangler deploy`. Config in [wrangler.jsonc](wrangler.jsonc): uploads `dist`, `not_found_handling: single-page-application` so deep links like `/anleitungen` work after a reload.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set as **build** variables in Cloudflare (Vite bakes them in at build time; runtime variables don't reach the frontend).
- Served over HTTPS, so geolocation works on phones (unlike `vite --host`). Testers use the same cloud DB as development.
- Chosen over Vercel (Hobby blocks deploys of commits by other people in a private repo) and Netlify (free plan ≈ 20 production deploys/month).
- Check config without uploading: `npx wrangler deploy --dry-run` (after `npm run build`).

## Database rules

- Schema changes only through new migrations. Never change things in the dashboard, and never edit or delete a pushed migration.
- Commit the migration and `database.types.ts` together.
- Every `public` table: enable RLS and add policies; use `(select auth.uid())` in policies.
- Functions: `set search_path = ''` and fully qualified names.

### Current schema

- `public.set_updated_at()` – trigger function that sets `updated_at`. It comes from the first `create_profiles` (that `profiles` table was removed by `drop_profiles`); `stations` and `profiles` use it – don't drop it.
- `public.stations` – `id` (bigint identity), `name` (nullable, most stations have none → UI shows "Reparaturstation"), `lat`/`lng` (double precision), `address`, `operator`, `osm_id` (unique, origin of imported rows), `status` (enum `station_status`: verfügbar/nicht verfügbar, default verfügbar), `status_updated_at` (no trigger – whoever changes the status sets it: `apply_report`, `resolve_problem`, `update_station`), timestamps (`updated_at` via `set_updated_at()`, changes on every update).
- `public.tools` – catalogue (`id`, unique `name`); the id order is the display order.
- `public.station_tools` – PK (`station_id`, `tool_id`), `status` (enum `tool_status`: vorhanden/fehlt/defekt). Cascade delete with the station. No row = status unknown. (`last_confirmed_at` was dropped in `drop_last_confirmed_at`.)
- `public.guides` – `id`, `title` (unique, used to link seed data), `materials` (text[], to bring along).
- `public.guide_steps` – `guide_id` (cascade), `position` (unique per guide), `title`, `body`.
- `public.guide_tools` – PK (`guide_id`, `tool_id`), cascade delete with the guide.
- `public.guide_menu` – `parent_id` (self reference, null = top level, cascade), `title`, `guide_id` (nullable), `position` (order within a level).
- `public.profiles` (`create_profiles_with_roles`) – `id` (= `auth.users.id`, cascade), `username` (unique, `^[a-z0-9._-]{3,30}$`), `role` (enum `user_role`: superadmin/admin/user, default user), timestamps. Only `authenticated` may read: the own row, admins/superadmins all rows (`admin_resolve_reports`, one combined policy); no write policies, so role and username can only be changed with SQL. Rows come from the trigger `on_auth_user_created` → `public.handle_new_user()` (security definer): username = part of the e-mail before the @, role always `user` (never from user metadata – users can edit that themselves).
- `public.reports` (`create_reports`) – `station_id` (cascade), `tool_id` (null = whole station), `kind` (enum `report_kind`, check against the target), `note` (≤ 500 chars, required for `sonstiges`), `reported_by` (→ `profiles`, default `auth.uid()`, set null when the account is deleted), `status` (enum `report_status`: offen/erledigt), `created_at`. `anon` and `authenticated` may only **insert**, and only `station_id`, `tool_id`, `kind`, `note` (column grants); only admins/superadmins may **select** (policy with `private.is_admin()`); nobody may update/delete through the API. Trigger `reports_apply_report` → `public.apply_report()` (security definer) applies reports with a `reported_by` to `stations.status` (and `status_updated_at`) / `station_tools` (upsert, also for tools without a row). Current version in `drop_last_confirmed_at`.
- `public.create_station(station_lat, station_lng, station_name, station_address, station_operator, tool_ids)` (`create_station_rpc`) – RPC for „Station anlegen“: security definer, checks `private.is_admin()` itself (`insufficient_privilege` otherwise), execute for `authenticated` only. Inserts the station (empty texts → null, status default verfügbar) and one `station_tools` row with `vorhanden` per tool id (duplicates ignored), in one transaction. Returns the new id.
- `public.delete_station(target_station_id)` (`delete_station_rpc`) – RPC for „Station löschen“: security definer, checks `private.is_admin()` (`insufficient_privilege` otherwise; an RPC instead of a delete policy, because RLS would silently delete nothing), execute for `authenticated` only. Cascades to `station_tools` and `reports`; a station that no longer exists is no error.
- `public.update_station(target_station_id, station_lat, station_lng, station_name, station_address, station_operator, station_status, tool_ids, tool_statuses)` (`update_station_rpc`) – RPC for „Station bearbeiten“: security definer, checks `private.is_admin()` (`insufficient_privilege` otherwise), execute for `authenticated` only. Overwrites all station fields (empty texts → null, `status_updated_at` only when the status changes) and **replaces** the station's `station_tools` with the given list (two arrays of equal length, `tool_ids[i]` has `tool_statuses[i]`; missing tools become unknown). Raises `no_data_found` if the station no longer exists. Reports stay unchanged.
- `public.resolve_problem(target_station_id, target_tool_id default null)` – RPC for „Fehler behoben“ (current version in `drop_last_confirmed_at`; since `resolve_marks_reports_done` reports → `erledigt` instead of deleting; security definer, checks `private.is_admin()` itself, raises `insufficient_privilege` otherwise; execute for `authenticated` only). See *Reports*.
- Schema `private` (`admin_resolve_reports`) – helper functions that must not be callable through the API (only `public` is exposed). `private.is_admin()` (security definer, so a policy on `profiles` can use it without recursion): is the current user admin or superadmin? `authenticated` has usage + execute.
- `stations`, `tools`, `station_tools`, `guides`, `guide_steps`, `guide_tools`, `guide_menu`: `anon` and `authenticated` may only **read** (select policies + grants). There are no write policies; data comes through migrations, the `apply_report` trigger, `resolve_problem`, `create_station`, `update_station` and `delete_station`.
