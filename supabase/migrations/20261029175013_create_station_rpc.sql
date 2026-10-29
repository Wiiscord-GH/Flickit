-- Neue Station anlegen (Seite „Station anlegen“, nur Admins und Superadmins).
-- Station und Werkzeuge in einer Funktion, damit nie eine halbe Station entsteht.
-- Angehakte Werkzeuge gelten als vorhanden, alle anderen bleiben unbekannt (keine
-- Zeile in station_tools). Neue Stationen sind „verfügbar“ (Standardwert).

create function public.create_station(
  station_lat double precision,
  station_lng double precision,
  station_name text default null,
  station_address text default null,
  station_operator text default null,
  tool_ids bigint[] default '{}'
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_station_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Nur Admins und Superadmins dürfen Stationen anlegen'
      using errcode = 'insufficient_privilege';
  end if;

  -- Leere Felder als „keine Angabe“ speichern
  insert into public.stations (name, lat, lng, address, operator)
  values (
    nullif(trim(station_name), ''),
    station_lat,
    station_lng,
    nullif(trim(station_address), ''),
    nullif(trim(station_operator), '')
  )
  returning id into new_station_id;

  insert into public.station_tools (station_id, tool_id, status)
  select distinct new_station_id, selected.tool_id, 'vorhanden'::public.tool_status
  from unnest(tool_ids) as selected (tool_id);

  return new_station_id;
end;
$$;

revoke execute on function public.create_station(double precision, double precision, text, text, text, bigint[])
  from public, anon;
grant execute on function public.create_station(double precision, double precision, text, text, text, bigint[])
  to authenticated;
