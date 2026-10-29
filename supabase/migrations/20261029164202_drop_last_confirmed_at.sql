-- Bestätigungsdatum der Werkzeuge (station_tools.last_confirmed_at) entfernen. Die App
-- zeigt „Zuletzt bestätigt“ nicht mehr an, und sonst hat niemand die Spalte gelesen
-- (Entscheidung im Team; die Werte waren fast alle erfundene Testdaten).
--
-- Achtung beim Entfernen der Testdaten (Anleitung in seed_station_tools): Der
-- station_tools-Teil aus seed_stations_vorarlberg schreibt noch in last_confirmed_at.
-- Beim erneuten Ausführen die Spalte und den Wert confirmed_on weglassen.
--
-- Zuerst die beiden Funktionen ohne die Spalte neu anlegen, sonst schlagen sie danach
-- fehl. create or replace behält die Rechte.

create or replace function public.apply_report()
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
    insert into public.station_tools (station_id, tool_id, status)
    values (new.station_id, new.tool_id, new.kind::text::public.tool_status)
    on conflict (station_id, tool_id) do update
    set status = excluded.status;
  end if;

  return null;
end;
$$;

create or replace function public.resolve_problem(target_station_id bigint, target_tool_id bigint default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Nur Admins und Superadmins dürfen Probleme als behoben markieren'
      using errcode = 'insufficient_privilege';
  end if;

  if target_tool_id is null then
    update public.reports
    set status = 'erledigt'
    where station_id = target_station_id and tool_id is null and status = 'offen';

    -- Datum nur beim Wechsel, wie in apply_report
    update public.stations
    set status = 'verfügbar', status_updated_at = now()
    where id = target_station_id and status = 'nicht verfügbar';
  else
    update public.reports
    set status = 'erledigt'
    where station_id = target_station_id and tool_id = target_tool_id and status = 'offen';

    -- Ein Admin hat das Werkzeug geprüft: gilt als vorhanden, auch wenn der Status
    -- vorher unbekannt war (noch keine Zeile in station_tools)
    insert into public.station_tools (station_id, tool_id, status)
    values (target_station_id, target_tool_id, 'vorhanden')
    on conflict (station_id, tool_id) do update
    set status = excluded.status;
  end if;
end;
$$;

alter table public.station_tools drop column last_confirmed_at;
