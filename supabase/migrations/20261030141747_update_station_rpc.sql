-- Station bearbeiten (Button in der Stationskarte, nur Admins und Superadmins).
-- Standort, Name, Adresse, Betreiber, Status und Werkzeuge in einer Funktion, damit nie
-- eine halb gespeicherte Station entsteht. Die Werkzeugliste ersetzt die bisherige:
-- Werkzeuge, die nicht darin stehen, gelten danach als unbekannt (keine Zeile in
-- station_tools). Werkzeuge kommen als zwei gleich lange Listen: tool_ids[i] hat den
-- Status tool_statuses[i].
-- Meldungen bleiben, wie sie sind; offene Meldungen schließt weiter „Fehler behoben“
-- auf der Seite „Meldungen“ (resolve_problem).

create function public.update_station(
  target_station_id bigint,
  station_lat double precision,
  station_lng double precision,
  station_name text,
  station_address text,
  station_operator text,
  station_status public.station_status,
  tool_ids bigint[],
  tool_statuses public.tool_status[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Nur Admins und Superadmins dürfen Stationen bearbeiten'
      using errcode = 'insufficient_privilege';
  end if;

  if cardinality(tool_ids) <> cardinality(tool_statuses) then
    raise exception 'tool_ids und tool_statuses müssen gleich lang sein'
      using errcode = 'invalid_parameter_value';
  end if;

  -- Leere Felder als „keine Angabe“ speichern, wie in create_station
  update public.stations
  set
    lat = station_lat,
    lng = station_lng,
    name = nullif(trim(station_name), ''),
    address = nullif(trim(station_address), ''),
    operator = nullif(trim(station_operator), ''),
    status = station_status,
    -- Datum nur beim Wechsel, wie in apply_report und resolve_problem
    status_updated_at = case when status = station_status then status_updated_at else now() end
  where id = target_station_id;

  -- z. B. inzwischen von einem anderen Admin gelöscht
  if not found then
    raise exception 'Die Station gibt es nicht mehr'
      using errcode = 'no_data_found';
  end if;

  delete from public.station_tools where station_id = target_station_id;

  insert into public.station_tools (station_id, tool_id, status)
  select target_station_id, entry.tool_id, entry.status
  from unnest(tool_ids, tool_statuses) as entry (tool_id, status);
end;
$$;

revoke execute on function public.update_station(
  bigint, double precision, double precision, text, text, text, public.station_status,
  bigint[], public.tool_status[]
) from public, anon;
grant execute on function public.update_station(
  bigint, double precision, double precision, text, text, text, public.station_status,
  bigint[], public.tool_status[]
) to authenticated;
