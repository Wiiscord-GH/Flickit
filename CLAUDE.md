# CLAUDE.md

Project notes for Claude Code. Keep this file up to date: add non-obvious decisions,
conventions, gotchas and new tables/routes here.

## Project

**Flickit** (from *flicken*; official name in the team's deliverables:
"Fahrradreparaturstationen-Community") – university team project (FHV, course
"Projektbasierter Einstieg ins Software Engineering", Team A). Stack: React 19 + TypeScript
+ Vite 8, MUI 9 (dark theme), React Router 8, Supabase (cloud, no local Docker).
Early stage: app shell with two tabs (Karte, Anleitungen – both still placeholders) and a `profiles` table.

Setup and DB workflow for humans: [README.md](README.md).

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
3. Station detail with per-tool status → "Mangel melden" (pick tool, "Meldung senden", no login)
4. "Alternative Station" – nearest station with that tool + "Route zeigen" (handing off to the maps app is enough)

Later: repair guides per defect (Annett), ratings, photos, maintenance dashboard for station operators (ÖAMTC), English UI/pictograms.

**Non-functional:** core flow works without an account; very simple (used outdoors under time pressure); show how fresh the data is.

### Mobile first (team decision)

**Primary target is the mobile view (phone, portrait); the desktop web view comes second
but must still work.**
- Design and build every screen for ~360–430 px width first, then extend it with MUI breakpoints (`sx={{ … , md: … }}`) for larger screens. Never the other way round.
- Large touch targets (≥ 48 px), main actions within thumb reach (bottom area), no hover-only interactions.
- One column on mobile; extra columns or side panels only from `md` up.
- Check every change in the browser's device emulation (e.g. iPhone/Pixel) **and** at desktop width.
- **Navigation (team decision):** two tabs – **Karte** and **Anleitungen**. To add a tab, extend `navItems` in `RootLayout` and add the route.
- iPhone safe area: `viewport-fit=cover` is set; anything fixed at the bottom needs `env(safe-area-inset-bottom)`.

### Domain / data model

Planned tables, **not implemented yet** (discuss with the team before migrating):
- `stations` – name, lat/lng, address, operator
- `tools` – catalogue: Pumpe, Ventiladapter, Reifenheber, Inbus, Torx T25, Konusschlüssel 8/10 + 9/11, Steuersatz-/Pedalschlüssel, Schraubenzieher (based on ÖAMTC station equipment)
- `station_tools` – station × tool, status (vorhanden/fehlt/defekt), last_confirmed_at. Availability lives here, not on the tool.
- `reports` – station, tool, kind, status (offen/erledigt), created_at; anonymous insert allowed
- later: `defects`, `repair_guides` (steps, required tools)
- Route, user location and bike are not stored.

### Open points

- The primary persona (Annett) isn't served by the chosen vision, which focuses on Alex. A possible bridge: an "Ich weiß nicht, welches Werkzeug" path that leads to repair guides.
- Crowdsourced data can't *guarantee* equipment, so show status age and confirmations instead.
- Anonymous reports can be abused. Needs mitigation: rate limits, a "gemeldet" status, confirmation by other users, admin review.
- Which valve types/adapters should the catalogue track? Road bikes usually have Presta/Sclaverand valves, others Schrader or Dunlop.
- `profiles` + auth assume accounts. The core flow needs RLS policies for the `anon` role (read stations, insert reports).

## Language

UI text, README, code/SQL comments, policy names and commit messages are **German**.

## Commands

- `npm run dev` – dev server at http://localhost:5173 (uses the cloud DB)
- `npm run build` / `npm run lint` – no tests yet; verify changes with both
- `npm run db:migration -- name` → `db:status` → `npx supabase db push --dry-run` → `db:push` → `db:types`

## Structure

- [src/router.tsx](src/router.tsx) – all pages are children of `RootLayout`; add new routes above the `*` route. `/` = `MapPage`, `/anleitungen` = `GuidesPage`
- [src/layouts/RootLayout.tsx](src/layouts/RootLayout.tsx) – app navigation from the `navItems` array: **floating, pill-shaped bottom tab bar on mobile** (translucent with blur), permanent side drawer from `md` up. No global AppBar – each page renders its own header. `main` is a flex column, so a page can fill the screen with `flex: 1` (as the map does). `main` has **no bottom padding** – content runs behind the floating tab bar; scrollable pages must reserve space themselves with `bottomNavSpace` from [src/layouts/bottomNav.ts](src/layouts/bottomNav.ts) (`pb`/`mb`).
- [src/pages/](src/pages/) – one file per page. Page headers/text use `<Container maxWidth="md" sx={{ mx: 0, px: { md: 4 } }}>` – left-aligned next to the desktop drawer. Empty states are centred in the whole remaining area (`flex: 1` box), not inside the container.
- [src/components/](src/components/) – shared components (`EmptyState`)
- [src/theme.ts](src/theme.ts) – MUI theme: light/dark follows the OS (`colorSchemes` + `cssVariables`), primary green, radius 12. Use theme tokens (`primary.main`, `action.selected`, `var(--mui-palette-…)`) instead of hard-coded colours.
- [src/lib/supabaseClient.ts](src/lib/supabaseClient.ts) – typed `supabase` client
- [src/lib/database.types.ts](src/lib/database.types.ts) – **generated** by `db:types`, never edit by hand
- [supabase/migrations/](supabase/migrations/) – the source of truth for the schema

## Code style

- No semicolons, single quotes, 2-space indent, trailing commas.
- Components: `function Name() { … }` + `export default Name`.
- MUI from the barrel (`@mui/material`), style via `sx`, no CSS files. Responsive values mobile-first: the base value is for phones, overrides go in `sm`/`md`.
- Router APIs from `react-router`; links on MUI components via `component={Link} to="…"`.
- `verbatimModuleSyntax` → `import type` for type-only imports.

## Environment

- `.env.local` (gitignored): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Only the publishable key may go in the frontend.
- `SUPABASE_DB_PASSWORD` is exported per terminal session for `db:push` (without it the CLI times out).

## Database rules

- Schema changes only through new migrations. Never change things in the dashboard, and never edit or delete a pushed migration.
- Commit the migration and `database.types.ts` together.
- Every `public` table: enable RLS and add policies; use `(select auth.uid())` in policies.
- Functions: `set search_path = ''` and fully qualified names.

### Current schema

- `public.profiles` – 1:1 with `auth.users` (cascade delete): `username` (unique, 3–30 chars), `display_name`, `avatar_url`, timestamps. Authenticated users can read all profiles and update only their own. It is created automatically on sign-up by the trigger `on_auth_user_created` → `handle_new_user()`. `updated_at` is set by `set_updated_at()`.
