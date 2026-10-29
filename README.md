# Flickit

Web-App mit React, TypeScript und Vite. UI mit MUI, Backend mit Supabase.

## Tech-Stack

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) als Build-Tool
- [MUI](https://mui.com/material-ui/) (Material UI) mit Roboto-Schrift
- [Supabase](https://supabase.com/) als Backend (gehostet in der Supabase-Cloud)
- [React Router](https://reactrouter.com/) für das Routing
- [Leaflet](https://leafletjs.com/) mit [OpenStreetMap](https://www.openstreetmap.org/) für die Karte, Fahrradrouten über [OSRM](https://routing.openstreetmap.de/) (beides ohne API-Key); die Reparaturstationen liegen in Supabase

## Einrichtung

1. Abhängigkeiten installieren (inklusive Supabase-CLI):

   ```bash
   npm install
   ```

2. `.env.example` nach `.env.local` kopieren und die Supabase-Werte eintragen
   (zu finden im Supabase-Dashboard unter *Project Settings → API Keys*):

   ```bash
   cp .env.example .env.local
   ```

3. Entwicklungsserver starten:

   ```bash
   npm run dev
   ```

   Die App läuft dann unter <http://localhost:5173> und verbindet sich direkt
   mit dem Supabase-Cloud-Projekt. Ein lokales `supabase start` (Docker) ist
   **nicht** nötig.

## Datenbank (Supabase-CLI)

Das Datenbank-Schema wird über Migrationen in `supabase/migrations/` verwaltet
und per CLI in die Cloud übertragen.

### Einmalig: CLI mit dem Projekt verknüpfen

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
```

Die `<project-ref>` ist der Teil vor `.supabase.co` in `VITE_SUPABASE_URL`.

### Datenbank-Passwort

`db push` braucht das Datenbank-Passwort (*Project Settings → Database*).
Ohne Passwort versucht die CLI, einen temporären Login-User anzulegen – das
endet aktuell mit `Connection timed out`. Deshalb das Passwort pro
Terminal-Sitzung setzen:

```bash
export SUPABASE_DB_PASSWORD='dein-db-passwort'
```

> Das DB-Passwort gehört **nicht** in `.env.local` – diese Datei ist für das
> Frontend gedacht und darf nur den Publishable Key enthalten.

### Migrationen

| Datei                                | Inhalt                                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `20261007074305_create_profiles.sql` | Tabelle `profiles` (1:1 zu `auth.users`) und Funktion `set_updated_at()`; `profiles` ist inzwischen wieder entfernt |
| `20261007205007_create_stations_and_tools.sql` | Tabellen `stations`, `tools` (Werkzeugkatalog) und `station_tools` (Werkzeugstatus pro Station), für alle lesbar |
| `20261007205009_seed_stations_vorarlberg.sql` | Startdaten: 74 Reparaturstationen in Vorarlberg, einmalig aus OpenStreetMap importiert |
| `20261007210145_drop_profiles.sql` | Entfernt `profiles` samt Registrierungs-Trigger; `set_updated_at()` bleibt (wird von `stations` genutzt) |

### Anleitung: Neue Migration erstellen und einspielen

1. **Migration anlegen.** Den Namen in `snake_case` wählen und so, dass er die
   Änderung beschreibt (z. B. `create_movies`, `add_opening_hours_to_stations`):

   ```bash
   npm run db:migration -- create_movies
   ```

   Die CLI legt `supabase/migrations/<zeitstempel>_create_movies.sql` an. Der
   Zeitstempel bestimmt die Reihenfolge, in der Migrationen ausgeführt werden.

2. **SQL schreiben.** Für jede neue Tabelle in `public` gilt:
   - Row Level Security einschalten (`alter table … enable row level security;`)
     und passende Policies anlegen. Ohne Policies ist die Tabelle über die API
     nicht erreichbar, ohne RLS ist sie für **alle** les- und schreibbar.
   - In Policies `(select auth.uid())` statt `auth.uid()` verwenden (bessere
     Performance).
   - Funktionen mit `set search_path = ''` anlegen und Objekte voll
     qualifizieren (`public.stations`).

3. **Status prüfen.** Zeigt, welche Migrationen lokal und in der Cloud
   vorhanden sind:

   ```bash
   npm run db:status
   ```

4. **Probelauf.** Zeigt, welche Migrationen übertragen würden, ohne etwas zu
   ändern:

   ```bash
   npx supabase db push --dry-run
   ```

5. **In die Cloud übertragen.** Das Passwort muss gesetzt sein (siehe oben):

   ```bash
   npm run db:push
   ```

   Schlägt eine Migration fehl, wird sie komplett zurückgerollt. Dann das SQL
   korrigieren und erneut pushen.

6. **TypeScript-Typen aktualisieren** und die Änderungen committen
   (Migration **und** `src/lib/database.types.ts`):

   ```bash
   npm run db:types
   ```

> **Wichtig:** Bereits gepushte Migrationen nie nachträglich ändern oder
> löschen. Die Cloud-Datenbank merkt sich, welche Dateien ausgeführt wurden;
> Änderungen daran werden nicht erneut angewendet. Korrekturen immer als neue
> Migration anlegen. Schema-Änderungen auch nicht direkt im Dashboard machen,
> sonst laufen Cloud und `supabase/migrations/` auseinander.

## Edge Functions

Code, der den geheimen Supabase-Schlüssel braucht (z. B. Konten anlegen), läuft als
Edge Function auf Supabase, nicht im Browser. Die Functions liegen in
`supabase/functions/<name>/index.ts`. Nach einer Änderung neu deployen:

```bash
npx supabase functions deploy create-user --use-api
```

`--use-api` baut die Function auf dem Server, Docker ist nicht nötig.

## Scripts

| Befehl                         | Beschreibung                                         |
| ------------------------------ | ---------------------------------------------------- |
| `npm run dev`                  | Startet den Entwicklungsserver                       |
| `npm run build`                | Typprüfung und Produktions-Build                     |
| `npm run lint`                 | Prüft den Code mit ESLint                            |
| `npm run preview`              | Zeigt den Produktions-Build lokal an                 |
| `npm run db:migration -- name` | Legt eine neue Migration an                          |
| `npm run db:push`              | Überträgt Migrationen ins Supabase-Cloud-Projekt     |
| `npm run db:status`            | Zeigt lokale und Cloud-Migrationen im Vergleich      |
| `npm run db:types`             | Generiert `src/lib/database.types.ts` aus dem Schema |

## Ordnerstruktur

```
src/
├── components/
│   ├── EmptyState.tsx      # Hinweis für Bereiche ohne Inhalt
│   ├── StationCard.tsx     # Details zur ausgewählten Station auf der Karte
│   └── ToolFilterSheet.tsx # Werkzeugauswahl für die Karte („Welches Werkzeug brauchst du?“)
├── hooks/
│   ├── useGeolocation.ts   # Standort des Geräts (wird nicht gespeichert)
│   └── useStations.ts      # Lädt Reparaturstationen und Werkzeugkatalog aus Supabase
├── layouts/
│   ├── RootLayout.tsx      # Grundgerüst: Tab-Leiste unten (mobil) bzw. Seitenleiste (Desktop)
│   └── bottomNav.ts        # Maße der Tab-Leiste, Abstand für scrollbare Seiten
├── pages/
│   ├── MapPage.tsx         # Kartenansicht (/)
│   ├── GuidesPage.tsx      # Anleitungen (/anleitungen)
│   ├── NotFoundPage.tsx    # 404-Seite
│   └── ErrorPage.tsx       # Fehlerseite bei unerwarteten Fehlern
├── lib/
│   ├── supabaseClient.ts   # Supabase-Client (typisiert)
│   ├── database.types.ts   # Generierte DB-Typen (npm run db:types)
│   ├── stations.ts         # Abfrage der Stationen samt Werkzeugstatus
│   ├── routing.ts          # Fahrradrouten (OSRM)
│   ├── toolFilter.ts       # Werkzeugfilter in der URL (/?werkzeug=1), Link auf die gefilterte Karte
│   └── mapIcons.ts         # Marker-Symbole für die Karte
├── router.tsx              # Routen-Definition
├── theme.ts                # MUI-Theme
├── main.tsx                # Einstiegspunkt
└── vite-env.d.ts           # Typen für Umgebungsvariablen
supabase/
├── config.toml             # CLI-Konfiguration
├── functions/
│   └── create-user/        # Edge Function: neues Konto anlegen (nur Superadmins)
└── migrations/             # SQL-Migrationen (über npm run db:migration)
```

## Neue Seite anlegen

1. Komponente in `src/pages/` anlegen, z. B. `src/pages/BeispielPage.tsx`.
2. Route in `src/router.tsx` unter `children` eintragen:

   ```tsx
   { path: 'beispiel', element: <BeispielPage /> },
   ```

Die Seite wird automatisch innerhalb von `RootLayout` gerendert. Links
zwischen Seiten über `Link` aus `react-router` setzen, bei MUI-Komponenten
z. B. `<Button component={Link} to="/beispiel">`.
