# Flickit

Web-App mit React, TypeScript und Vite. UI mit MUI, Backend mit Supabase.

## Tech-Stack

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) als Build-Tool
- [MUI](https://mui.com/material-ui/) (Material UI) mit Roboto-Schrift
- [Supabase](https://supabase.com/) als Backend
- [React Router](https://reactrouter.com/) für das Routing

## Einrichtung

1. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

2. `.env.example` nach `.env.local` kopieren und die Supabase-Werte eintragen
   (zu finden im Supabase-Dashboard unter *Project Settings → API*):

   ```bash
   cp .env.example .env.local
   ```

3. Entwicklungsserver starten:

   ```bash
   npm run dev
   ```

## Scripts

| Befehl            | Beschreibung                          |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Startet den Entwicklungsserver        |
| `npm run build`   | Typprüfung und Produktions-Build      |
| `npm run lint`    | Prüft den Code mit ESLint             |
| `npm run preview` | Zeigt den Produktions-Build lokal an  |

## Ordnerstruktur

```
src/
├── lib/
│   └── supabaseClient.ts   # Supabase-Client
├── App.tsx                 # Haupt-Komponente
├── main.tsx                # Einstiegspunkt (MUI-Theme)
└── vite-env.d.ts           # Typen für Umgebungsvariablen
```
