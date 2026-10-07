-- Reparaturstationen, Werkzeugkatalog und Werkzeugstatus pro Station.
-- Alles ist ohne Login lesbar (Kernablauf ohne Konto). Schreiben geht vorerst nur
-- über Migrationen; anonyme Mängelmeldungen (reports) folgen in einer eigenen Migration.

create table public.stations (
  id bigint generated always as identity primary key,
  name text,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  address text,
  operator text,
  -- Herkunft beim Import aus OpenStreetMap, z. B. 'node/5536163755'
  osm_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Werkzeugkatalog, angelehnt an die Ausstattung der ÖAMTC-Stationen
create table public.tools (
  id bigint generated always as identity primary key,
  name text not null unique
);

create type public.tool_status as enum ('vorhanden', 'fehlt', 'defekt');

-- Status eines Werkzeugs an einer Station. Gibt es keine Zeile, ist nichts bekannt.
create table public.station_tools (
  station_id bigint not null references public.stations (id) on delete cascade,
  tool_id bigint not null references public.tools (id),
  status public.tool_status not null default 'vorhanden',
  last_confirmed_at timestamptz not null default now(),
  primary key (station_id, tool_id)
);

-- Für die Suche „Welche Stationen haben Werkzeug X?“
create index station_tools_tool_id_idx on public.station_tools (tool_id);

alter table public.stations enable row level security;
alter table public.tools enable row level security;
alter table public.station_tools enable row level security;

grant select on public.stations, public.tools, public.station_tools to anon, authenticated;

create policy "Stationen sind für alle sichtbar"
  on public.stations for select
  to anon, authenticated
  using (true);

create policy "Werkzeuge sind für alle sichtbar"
  on public.tools for select
  to anon, authenticated
  using (true);

create policy "Werkzeugstatus ist für alle sichtbar"
  on public.station_tools for select
  to anon, authenticated
  using (true);

create trigger stations_set_updated_at
  before update on public.stations
  for each row execute function public.set_updated_at();

-- Reihenfolge = Anzeigereihenfolge in der App (nach id sortiert)
insert into public.tools (name) values
  ('Pumpe'),
  ('Ventiladapter'),
  ('Reifenheber'),
  ('Inbus'),
  ('Torx T25'),
  ('Konusschlüssel 8/10 + 9/11'),
  ('Steuersatz-/Pedalschlüssel'),
  ('Schraubenzieher');
