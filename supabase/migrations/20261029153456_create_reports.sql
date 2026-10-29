-- Mängelmeldungen zu Stationen und Werkzeugen. Melden geht auch ohne Konto (anonym);
-- mit Konto wird gespeichert, wer gemeldet hat.
--
-- Meldet ein angemeldeter Nutzer (egal welche Rolle), übernimmt der Trigger unten den
-- Status sofort: die Station wird „nicht verfügbar“, das Werkzeug „fehlt“ bzw.
-- „defekt“. Anonyme Meldungen werden nur gespeichert und ändern keinen Status – sonst
-- könnte jeder ohne Konto Stationen von der Karte nehmen.

-- Art des Problems. „fehlt“ und „defekt“ gelten für ein Werkzeug (gleiche Werte wie
-- tool_status), die übrigen für die ganze Station (siehe Check unten).
create type public.report_kind as enum (
  'fehlt',
  'defekt',
  'beschädigt',
  'gesperrt',
  'abgebaut',
  'sonstiges'
);

create type public.report_status as enum ('offen', 'erledigt');

create table public.reports (
  id bigint generated always as identity primary key,
  station_id bigint not null references public.stations (id) on delete cascade,
  -- null = Problem mit der ganzen Station
  tool_id bigint references public.tools (id),
  kind public.report_kind not null,
  note text check (char_length(note) between 1 and 500),
  -- null = anonym gemeldet. Kommt immer aus der Sitzung, über die API lässt sich die
  -- Spalte nicht setzen (siehe Grants). Wird das Konto gelöscht, bleibt die Meldung
  -- anonym erhalten.
  reported_by uuid default auth.uid() references public.profiles (id) on delete set null,
  status public.report_status not null default 'offen',
  created_at timestamptz not null default now(),
  constraint reports_kind_matches_target check (
    case
      when tool_id is null then kind in ('beschädigt', 'gesperrt', 'abgebaut', 'sonstiges')
      else kind in ('fehlt', 'defekt')
    end
  ),
  -- „Anderes Problem“ ohne Beschreibung hilft niemandem
  constraint reports_other_needs_note check (kind <> 'sonstiges' or note is not null)
);

-- Fremdschlüssel indexieren (Meldungen je Station, Löschen von Station oder Konto)
create index reports_station_id_idx on public.reports (station_id);
create index reports_tool_id_idx on public.reports (tool_id);
create index reports_reported_by_idx on public.reports (reported_by);

alter table public.reports enable row level security;

-- Nur melden, nicht lesen: Meldungen sieht man vorerst nur im Supabase-Dashboard.
-- Insert nur auf diese Spalten, damit niemand Melder, Status oder Zeitpunkt selbst setzt.
revoke all on public.reports from anon, authenticated;
grant insert (station_id, tool_id, kind, note) on public.reports to anon, authenticated;

-- Doppelt abgesichert zu den Spalten-Grants: anonym ohne Melder, angemeldet nur mit
-- dem eigenen Konto, neue Meldungen immer „offen“
create policy "Alle dürfen Probleme melden"
  on public.reports for insert
  to anon, authenticated
  with check (reported_by is not distinct from (select auth.uid()) and status = 'offen');

-- Meldung eines angemeldeten Nutzers sofort in den Status übernehmen. security definer,
-- weil anon und authenticated Stationen und Werkzeugstatus selbst nicht ändern dürfen.
-- reported_by ist verlässlich (kommt aus der Sitzung, siehe oben).
create function public.apply_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reported_by is null then
    return null;
  end if;

  if new.tool_id is null then
    -- Nur beim Wechsel, damit „nicht verfügbar seit …“ das erste Datum behält
    update public.stations
    set status = 'nicht verfügbar', status_updated_at = new.created_at
    where id = new.station_id and status = 'verfügbar';
  else
    -- Auch für Werkzeuge ohne bisherigen Status (noch keine Zeile in station_tools)
    insert into public.station_tools (station_id, tool_id, status, last_confirmed_at)
    values (new.station_id, new.tool_id, new.kind::text::public.tool_status, new.created_at)
    on conflict (station_id, tool_id) do update
    set status = excluded.status, last_confirmed_at = excluded.last_confirmed_at;
  end if;

  return null;
end;
$$;

revoke execute on function public.apply_report() from public, anon, authenticated;

create trigger reports_apply_report
  after insert on public.reports
  for each row execute function public.apply_report();
