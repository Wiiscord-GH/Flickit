-- Reparaturanleitungen für den Tab „Anleitungen“: ein Menü zum Eingrenzen des Problems,
-- die Anleitungen mit ihren Schritten und das Werkzeug, das man an der Station braucht.
-- Alles ist ohne Login lesbar; Inhalte kommen vorerst nur über Migrationen.
-- Es gibt bewusst keine Fahrradtypen: Die Anleitungen sind so geschrieben, dass sie für
-- alle gängigen Fahrräder passen.

create table public.guides (
  id bigint generated always as identity primary key,
  title text not null unique,
  -- Was man selbst mitbringen muss, weil Stationen es nicht haben (z. B. Flickzeug).
  -- Nur zur Anzeige, die Karte kann danach nicht filtern.
  materials text[] not null default '{}'
);

-- Schritte einer Anleitung, in der App als nummerierte Liste
create table public.guide_steps (
  id bigint generated always as identity primary key,
  guide_id bigint not null references public.guides (id) on delete cascade,
  position int not null,
  title text not null,
  body text not null,
  unique (guide_id, position)
);

-- Werkzeug, das man für die Anleitung an der Station braucht. Daraus entstehen die Liste
-- oben in der Anleitung und der Filter für die Karte. Werkzeug, das nur manchmal nötig
-- ist (z. B. der Ventiladapter), steht nur im Text eines Schritts – sonst zeigt die
-- Karte für alle weniger Stationen als nötig.
create table public.guide_tools (
  guide_id bigint not null references public.guides (id) on delete cascade,
  tool_id bigint not null references public.tools (id),
  primary key (guide_id, tool_id)
);

-- Menü zum Eingrenzen des Problems, ein Baum mit beliebig vielen Ebenen, z. B.
-- „Reifen & Schlauch“ → „Reifen ist platt“ → Anleitung „Schlauch flicken“.
-- Ein Eintrag hat entweder Untereinträge oder öffnet eine Anleitung (guide_id).
-- Mehrere Einträge dürfen dieselbe Anleitung öffnen.
create table public.guide_menu (
  id bigint generated always as identity primary key,
  parent_id bigint references public.guide_menu (id) on delete cascade, -- null = oberste Ebene
  title text not null,
  guide_id bigint references public.guides (id),
  position int not null default 0 -- Reihenfolge innerhalb einer Ebene
);

alter table public.guides enable row level security;
alter table public.guide_steps enable row level security;
alter table public.guide_tools enable row level security;
alter table public.guide_menu enable row level security;

grant select on public.guides, public.guide_steps, public.guide_tools, public.guide_menu
  to anon, authenticated;

create policy "Anleitungen sind für alle sichtbar"
  on public.guides for select
  to anon, authenticated
  using (true);

create policy "Anleitungsschritte sind für alle sichtbar"
  on public.guide_steps for select
  to anon, authenticated
  using (true);

create policy "Werkzeug der Anleitungen ist für alle sichtbar"
  on public.guide_tools for select
  to anon, authenticated
  using (true);

create policy "Anleitungsmenü ist für alle sichtbar"
  on public.guide_menu for select
  to anon, authenticated
  using (true);
