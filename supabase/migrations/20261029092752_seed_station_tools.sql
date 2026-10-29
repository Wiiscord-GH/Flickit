-- Werkzeugangaben für die Stationen, damit Werkzeugfilter und Anleitungen Treffer haben.
-- Achtung: Die Angaben sind ausgedacht (keine Erhebung vor Ort), aber so gewählt, dass
-- sie der Wirklichkeit entsprechen könnten. In der App sehen sie aus wie echte Angaben.
-- Vor einem echten Betrieb entfernen: alle Zeilen in station_tools löschen und den
-- station_tools-Teil aus seed_stations_vorarlberg erneut ausführen.
--
-- Jede Station bekommt eine typische Ausstattung (kits), dazu einzelne fehlende oder
-- defekte Werkzeuge (deviations), die später gemeldet wurden. Die Angaben aus
-- OpenStreetMap (Pumpe, Schraubenzieher) bleiben unverändert (on conflict do nothing).
-- Fünf Stationen bleiben ohne neue Angaben, weil noch niemand dort war.

with kits (kit, tool) as (
  values
    -- ÖAMTC-Stationen, Radgeschäfte und Städte: der ganze Katalog
    ('komplett', 'Pumpe'),
    ('komplett', 'Ventiladapter'),
    ('komplett', 'Reifenheber'),
    ('komplett', 'Inbus'),
    ('komplett', 'Torx T25'),
    ('komplett', 'Konusschlüssel 8/10 + 9/11'),
    ('komplett', 'Steuersatz-/Pedalschlüssel'),
    ('komplett', 'Schraubenzieher'),
    -- übliche Station ohne Spezialwerkzeug
    ('standard', 'Pumpe'),
    ('standard', 'Ventiladapter'),
    ('standard', 'Reifenheber'),
    ('standard', 'Inbus'),
    ('standard', 'Torx T25'),
    ('standard', 'Schraubenzieher'),
    -- kleine Station am Land oder am Berg
    ('basis', 'Pumpe'),
    ('basis', 'Reifenheber'),
    ('basis', 'Inbus'),
    ('basis', 'Schraubenzieher'),
    -- reine Luftstation
    ('pumpe', 'Pumpe'),
    ('pumpe', 'Ventiladapter')
),
station_kits (osm_id, kit, confirmed_on) as (
  values
    ('node/13289944940', 'komplett', '2026-10-18'),
    ('node/8898740570', 'komplett', '2026-10-24'),
    ('node/12954727021', 'komplett', '2026-10-11'),
    ('node/13912004997', 'komplett', '2026-09-14'),
    ('node/13110835361', 'komplett', '2026-08-30'),
    ('node/8900331545', 'komplett', '2026-10-05'),
    ('node/9934004297', 'komplett', '2026-10-22'),
    ('node/13911853948', 'komplett', '2026-07-19'),
    ('node/8900331544', 'komplett', '2026-09-27'),
    ('node/8900331546', 'komplett', '2026-10-12'),
    ('node/11251520210', 'komplett', '2026-10-26'),
    ('node/13110867693', 'komplett', '2026-08-09'),
    ('node/9087870520', 'komplett', '2026-10-19'),
    ('node/12964891523', 'komplett', '2026-10-03'),
    ('node/11249051374', 'komplett', '2026-09-08'),
    ('node/9669917186', 'komplett', '2026-10-04'),
    ('node/8841697076', 'komplett', '2026-10-27'),
    ('node/8341410201', 'komplett', '2026-10-15'),
    ('node/8021161026', 'komplett', '2026-10-21'),
    ('node/11465849309', 'komplett', '2026-10-09'),
    ('node/13793762401', 'komplett', '2026-09-26'),
    ('node/12234869629', 'standard', '2026-08-23'),
    ('node/12115365781', 'standard', '2026-07-26'),
    ('node/6346622318', 'standard', '2026-10-07'),
    ('node/9077379295', 'standard', '2026-09-20'),
    ('node/8841750255', 'standard', '2026-06-16'),
    ('node/6865578038', 'standard', '2026-10-14'),
    ('node/12057430534', 'standard', '2026-08-31'),
    ('node/9570974971', 'standard', '2026-10-23'),
    ('node/11985785818', 'standard', '2026-10-01'),
    ('node/13289918393', 'standard', '2026-09-03'),
    ('node/13703948103', 'standard', '2026-05-12'),
    ('node/12328616220', 'standard', '2026-10-17'),
    ('node/11196384574', 'standard', '2026-09-12'),
    ('node/8995822583', 'standard', '2026-10-10'),
    ('node/13085002533', 'standard', '2026-09-29'),
    ('node/11088781033', 'standard', '2026-07-04'),
    ('node/12318418781', 'standard', '2026-10-20'),
    ('node/13255765780', 'standard', '2026-08-16'),
    ('node/6865590389', 'standard', '2026-10-25'),
    ('node/9917092791', 'standard', '2026-06-28'),
    ('node/8841679455', 'standard', '2026-08-02'),
    ('node/13764734637', 'standard', '2026-09-06'),
    ('node/13150842509', 'standard', '2026-09-18'),
    ('node/10555126135', 'standard', '2026-08-12'),
    ('node/11737227761', 'standard', '2026-07-30'),
    ('node/11332916830', 'standard', '2026-10-13'),
    ('node/12078889922', 'standard', '2026-09-24'),
    ('node/10013968145', 'standard', '2026-10-24'),
    ('node/8844305034', 'standard', '2026-09-13'),
    ('node/13815495132', 'standard', '2026-06-09'),
    ('node/11758903618', 'standard', '2026-08-27'),
    ('node/12559486567', 'basis', '2026-08-07'),
    ('node/11379257246', 'basis', '2026-07-11'),
    ('node/9214450858', 'basis', '2026-06-21'),
    ('node/14154831982', 'basis', '2026-09-05'),
    ('node/9785200100', 'basis', '2026-05-30'),
    ('node/9733120938', 'basis', '2026-08-20'),
    ('node/13767863461', 'basis', '2026-07-22'),
    ('node/11198488877', 'basis', '2026-08-14'),
    ('node/9863535509', 'basis', '2026-07-08'),
    ('node/8755336249', 'basis', '2026-06-14'),
    ('node/12088564760', 'basis', '2026-08-04'),
    ('node/13049832135', 'basis', '2026-08-29'),
    ('node/11215422708', 'basis', '2026-07-15'),
    ('node/13793762601', 'pumpe', '2026-09-26'),
    ('node/6865594041', 'pumpe', '2026-07-18'),
    ('node/11961362671', 'pumpe', '2026-09-01'),
    ('node/8917390854', 'pumpe', '2026-08-22')
),
-- Nur Werkzeuge aus dem Kit der Station und keine Pumpe mit OSM-Angabe, sonst greift
-- die Abweichung nicht
deviations (osm_id, tool, status, reported_on) as (
  values
    ('node/8898740570', 'Reifenheber', 'fehlt', '2026-10-27'),
    ('node/12954727021', 'Ventiladapter', 'defekt', '2026-10-20'),
    ('node/13110835361', 'Konusschlüssel 8/10 + 9/11', 'fehlt', '2026-09-19'),
    ('node/13911853948', 'Pumpe', 'defekt', '2026-09-02'),
    ('node/9087870520', 'Inbus', 'fehlt', '2026-10-25'),
    ('node/9934004297', 'Steuersatz-/Pedalschlüssel', 'fehlt', '2026-10-24'),
    ('node/8021161026', 'Torx T25', 'defekt', '2026-10-26'),
    ('node/9570974971', 'Reifenheber', 'fehlt', '2026-10-26'),
    ('node/6865590389', 'Schraubenzieher', 'fehlt', '2026-10-27'),
    ('node/12328616220', 'Inbus', 'defekt', '2026-10-22'),
    ('node/13764734637', 'Pumpe', 'defekt', '2026-10-08'),
    ('node/12078889922', 'Ventiladapter', 'defekt', '2026-10-16'),
    ('node/8844305034', 'Reifenheber', 'fehlt', '2026-09-28'),
    ('node/13085002533', 'Torx T25', 'fehlt', '2026-10-11'),
    ('node/11088781033', 'Ventiladapter', 'defekt', '2026-08-25'),
    ('node/11332916830', 'Reifenheber', 'defekt', '2026-10-21'),
    ('node/11198488877', 'Reifenheber', 'fehlt', '2026-09-21'),
    ('node/9733120938', 'Inbus', 'fehlt', '2026-10-02'),
    ('node/8755336249', 'Pumpe', 'defekt', '2026-08-18'),
    ('node/11961362671', 'Ventiladapter', 'defekt', '2026-10-14')
)
insert into public.station_tools (station_id, tool_id, status, last_confirmed_at)
select
  stations.id,
  tools.id,
  coalesce(deviations.status, 'vorhanden')::public.tool_status,
  coalesce(deviations.reported_on, station_kits.confirmed_on)::timestamptz
from station_kits
join kits on kits.kit = station_kits.kit
join public.stations on stations.osm_id = station_kits.osm_id
join public.tools on tools.name = kits.tool
left join deviations
  on deviations.osm_id = station_kits.osm_id and deviations.tool = kits.tool
on conflict (station_id, tool_id) do nothing;
