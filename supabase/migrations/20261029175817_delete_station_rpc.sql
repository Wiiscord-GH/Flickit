-- Station löschen (Button in der Stationskarte, nur Admins und Superadmins).
-- Als Funktion statt als Lösch-Policy: Ohne Berechtigung gibt es einen Fehler, statt
-- dass still nichts gelöscht wird. Werkzeugangaben (station_tools) und Meldungen
-- (reports) der Station löscht die Datenbank mit (on delete cascade).
-- Gibt es die Station schon nicht mehr (z. B. von einem anderen Admin gelöscht), passiert
-- nichts.

create function public.delete_station(target_station_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Nur Admins und Superadmins dürfen Stationen löschen'
      using errcode = 'insufficient_privilege';
  end if;

  delete from public.stations where id = target_station_id;
end;
$$;

revoke execute on function public.delete_station(bigint) from public, anon;
grant execute on function public.delete_station(bigint) to authenticated;
