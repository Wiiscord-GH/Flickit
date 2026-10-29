-- Status der Station: ob sie gerade benutzbar ist (nicht z. B. bei Baustelle,
-- Wintersperre oder Vandalismus) und seit wann dieser Status gilt. Der Status der
-- einzelnen Werkzeuge steht weiter in station_tools (status, last_confirmed_at).
-- Wird in der App noch nicht angezeigt.

create type public.station_status as enum ('verfügbar', 'nicht verfügbar');

-- Kein Trigger für status_updated_at: Wer den Status ändert, setzt auch das Datum
-- (wie last_confirmed_at in station_tools). updated_at gilt weiter für jede Änderung.
alter table public.stations
  add column status public.station_status not null default 'verfügbar',
  add column status_updated_at timestamptz not null default now();
