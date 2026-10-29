-- Nutzerkonten mit Username und Rolle. Anmeldung, Passwort und Sitzung übernimmt
-- Supabase Auth: Das Passwort liegt nur als bcrypt-Hash in auth.users
-- (encrypted_password), nie im Klartext und nie in public. Hier stehen nur Username
-- und Rolle. Konten legen nur Superadmins an, es gibt keine Registrierung in der App.
--
-- Supabase Auth braucht eine E-Mail-Adresse. Die App meldet darum mit
-- „<username>@flickit.invalid“ an (.invalid ist reserviert, dorthin geht nie eine
-- Mail). Der Username ist der Teil vor dem @.

create type public.user_role as enum ('superadmin', 'admin', 'user');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Kleinbuchstaben, Ziffern, Punkt, Unterstrich, Bindestrich – passt so in die E-Mail
  username text not null unique check (username ~ '^[a-z0-9._-]{3,30}$'),
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Nur lesen, und nur das eigene Profil. Ohne Schreib-Policies kann niemand über die
-- API seine Rolle oder seinen Username ändern; das geht nur per SQL.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create policy "Nutzer sehen ihr eigenes Profil"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Zu jedem neuen Konto automatisch ein Profil mit der Rolle „user“ anlegen. Die Rolle
-- kommt bewusst nicht aus den Metadaten des Kontos, weil Nutzer diese selbst ändern
-- können. Höhere Rollen setzt ein Superadmin per SQL.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
