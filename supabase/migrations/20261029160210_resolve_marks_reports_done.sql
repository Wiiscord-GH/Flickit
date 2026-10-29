-- „Fehler behoben“ löscht die Meldungen nicht mehr, sondern setzt sie auf „erledigt“.
-- So bleibt nachvollziehbar, was wann gemeldet wurde. Die Admin-Seite zeigt nur
-- offene Meldungen. Sonst wie in admin_resolve_reports; create or replace behält die
-- Rechte (execute nur für authenticated).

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

    -- Ein Admin hat das Werkzeug geprüft: zählt als Bestätigung, auch wenn der Status
    -- vorher unbekannt war (noch keine Zeile in station_tools)
    insert into public.station_tools (station_id, tool_id, status, last_confirmed_at)
    values (target_station_id, target_tool_id, 'vorhanden', now())
    on conflict (station_id, tool_id) do update
    set status = excluded.status, last_confirmed_at = excluded.last_confirmed_at;
  end if;
end;
$$;
