# Flickit

Web-App mit React, TypeScript und Vite. UI mit MUI, Backend mit Supabase.

## Tech-Stack

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) als Build-Tool
- [MUI](https://mui.com/material-ui/) (Material UI) mit Roboto-Schrift
- [Supabase](https://supabase.com/) als Backend (gehostet in der Supabase-Cloud)
- [React Router](https://reactrouter.com/) für das Routing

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

### Workflow für Schema-Änderungen

```bash
npm run db:migration -- <name>   # neue SQL-Datei in supabase/migrations/ anlegen
# SQL in die neue Datei schreiben
npm run db:push                  # Migrationen in die Cloud übertragen
npm run db:types                 # TypeScript-Typen neu generieren
```

## Scripts

| Befehl                         | Beschreibung                                         |
| ------------------------------ | ---------------------------------------------------- |
| `npm run dev`                  | Startet den Entwicklungsserver                       |
| `npm run build`                | Typprüfung und Produktions-Build                     |
| `npm run lint`                 | Prüft den Code mit ESLint                            |
| `npm run preview`              | Zeigt den Produktions-Build lokal an                 |
| `npm run db:migration -- name` | Legt eine neue Migration an                          |
| `npm run db:push`              | Überträgt Migrationen ins Supabase-Cloud-Projekt     |
| `npm run db:types`             | Generiert `src/lib/database.types.ts` aus dem Schema |

## Ordnerstruktur

```
src/
├── lib/
│   ├── supabaseClient.ts   # Supabase-Client (typisiert)
│   └── database.types.ts   # Generierte DB-Typen (npm run db:types)
├── App.tsx                 # Haupt-Komponente
├── main.tsx                # Einstiegspunkt (MUI-Theme)
└── vite-env.d.ts           # Typen für Umgebungsvariablen
supabase/
├── config.toml             # CLI-Konfiguration
└── migrations/             # SQL-Migrationen (über npm run db:migration)
```
