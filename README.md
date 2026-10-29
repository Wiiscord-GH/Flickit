# Flickit

Flickit (von *flicken*) ist eine Web-App für öffentliche Fahrrad-Reparaturstationen in
Vorarlberg. Sie entsteht als Teamprojekt (Team A) im Kurs „Projektbasierter Einstieg ins
Software Engineering“ an der FHV, im Projekt unter dem Namen
„Fahrradreparaturstationen-Community“.

## Hintergrund

Reparaturstationen helfen nur, wenn das Werkzeug auch da ist. Fehlt die Pumpe oder ist der
Ventiladapter kaputt, steht man mit dem Rad da und sucht auf gut Glück die nächste Station.
Bestehende Karten zeigen, *wo* Stationen sind, aber nicht, *was* dort gerade funktioniert.

Flickit setzt deshalb beim Werkzeug an („Werkzeug zuerst“):

- **Passende Station finden:** Werkzeug auswählen, die Karte zeigt nur Stationen, an denen
  alles Gewählte vorhanden ist, und berechnet die Fahrradroute zur nächsten.
- **Mängel melden:** Fehlt ein Werkzeug oder ist eine Station kaputt, lässt sich das direkt
  in der App melden, auch ohne Konto. Admins bearbeiten die Meldungen und halten den Status
  aktuell.
- **Anleitungen:** Wer nicht weiß, welches Werkzeug ein Defekt braucht, findet über ein Menü
  die passende Schritt-für-Schritt-Anleitung und von dort die Stationen mit dem nötigen
  Werkzeug.

Gebaut ist die App für zwei Personas: **Annett** (53, wenig technikaffin) braucht eine
einfache Bedienung und verständliche Anleitungen, **Alex** (26, Student mit Rennrad) will
schnell und ohne Anmeldung die Station mit seinem Spezialadapter finden. Deshalb gilt
*Mobile first*: Die App ist fürs Handy unterwegs gemacht, funktioniert aber auch am Desktop.
Ein Konto ist nicht nötig; Konten für Admins vergibt ein Superadmin.

Die 74 Stationen stammen aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL). Die
Werkzeugangaben sind derzeit größtenteils **erfundene Testdaten**, weil OpenStreetMap dazu
kaum etwas enthält.

**Technik:** React + TypeScript + Vite, MUI, Supabase (Datenbank und Login),
Leaflet mit OpenStreetMap-Karten, Fahrradrouten über OSRM.

## Installation

Voraussetzungen: [Node.js](https://nodejs.org/) (aktuelle LTS-Version) und Zugang zum
Supabase-Projekt des Teams.

```bash
npm install
cp .env.example .env.local
npm run dev
```

In `.env.local` die Supabase-URL und den Publishable Key eintragen (Supabase-Dashboard →
*Project Settings → API Keys*). Die App läuft dann unter <http://localhost:5173> und nutzt
direkt die Cloud-Datenbank – Docker oder ein lokales Supabase sind nicht nötig.
