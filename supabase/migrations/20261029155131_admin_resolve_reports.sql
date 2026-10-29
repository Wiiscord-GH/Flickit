-- Seite „Meldungen“ für Admins und Superadmins: alle Meldungen lesen (mit Username des
-- Melders) und ein Problem als behoben markieren. „Fehler behoben“ löscht die
-- Meldungen und setzt den Status zurück (resolve_problem unten).

-- Schema für Hilfsfunktionen, die nicht über die API aufrufbar sein sollen (die API
-- zeigt nur public)
create schema private;
grant usage on schema private to authenticated;

-- Ist der angemeldete Nutzer Admin oder Superadmin? security definer, damit die
-- Policy auf profiles unten nicht wieder profiles abfragt (Endlosschleife).
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('admin', 'superadmin')
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Admins sehen alle Meldungen; alle anderen weiterhin keine
grant select on public.reports to authenticated;

create policy "Admins sehen alle Meldungen"
  on public.reports for select
  to authenticated
  using ((select private.is_admin()));

-- Admins sehen alle Profile (für „gemeldet von …“), alle anderen nur das eigene.
-- Eine Policy statt zwei, weil Postgres sonst beide für jede Zeile prüft.
drop policy "Nutzer sehen ihr eigenes Profil" on public.profiles;

create policy "Nutzer sehen ihr eigenes Profil, Admins alle"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

-- „Fehler behoben“ für die Station (target_tool_id null) oder ein Werkzeug: löscht alle
-- Meldungen dazu und setzt den Status auf „verfügbar“ bzw. „vorhanden“, in einem
-- Schritt. security definer, weil niemand sonst Stationen oder Werkzeugstatus ändern
-- darf; darum prüft die Funktion die Rolle selbst.
create function public.resolve_problem(target_station_id bigint, target_tool_id bigint default null)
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
    delete from public.reports
    where station_id = target_station_id and tool_id is null;

    -- Datum nur beim Wechsel, wie in apply_report
    update public.stations
    set status = 'verfügbar', status_updated_at = now()
    where id = target_station_id and status = 'nicht verfügbar';
  else
    delete from public.reports
    where station_id = target_station_id and tool_id = target_tool_id;

    -- Ein Admin hat das Werkzeug geprüft: zählt als Bestätigung, auch wenn der Status
    -- vorher unbekannt war (noch keine Zeile in station_tools)
    insert into public.station_tools (station_id, tool_id, status, last_confirmed_at)
    values (target_station_id, target_tool_id, 'vorhanden', now())
    on conflict (station_id, tool_id) do update
    set status = excluded.status, last_confirmed_at = excluded.last_confirmed_at;
  end if;
end;
$$;

revoke execute on function public.resolve_problem(bigint, bigint) from public, anon;
grant execute on function public.resolve_problem(bigint, bigint) to authenticated;
