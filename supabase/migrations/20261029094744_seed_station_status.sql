-- Stationsstatus für die bestehenden Stationen. Wie in seed_station_tools sind die
-- Angaben ausgedacht, aber so gewählt, dass sie der Wirklichkeit entsprechen könnten.
-- Vor einem echten Betrieb zurücksetzen: alle Stationen auf 'verfügbar'.

-- Verfügbar seit der letzten Bestätigung eines Werkzeugs: Wer dort war, hat gesehen,
-- dass die Station steht
update public.stations
set status_updated_at = confirmed.last_confirmed_at
from (
  select station_id, max(last_confirmed_at) as last_confirmed_at
  from public.station_tools
  group by station_id
) as confirmed
where confirmed.station_id = stations.id;

-- Einzelne Stationen sind gerade nicht benutzbar
update public.stations
set status = 'nicht verfügbar', status_updated_at = data.changed_on::timestamptz
from (
  values
    ('node/11198488877', '2026-10-19'), -- Stutzalpe Mittelberg: Wintersperre der Alpe
    ('node/12096566969', '2026-10-12'), -- Wormser Höhenweg: Wintersperre
    ('node/13049832135', '2026-10-26'), -- Toraseeweg Innerberg: Wintersperre
    ('node/12057430534', '2026-09-15'), -- Bachgasse Lauterach: Baustelle
    ('node/8917390854', '2026-10-06') -- Strandweg Bregenz: beschädigt, abgebaut
) as data (osm_id, changed_on)
where stations.osm_id = data.osm_id;
