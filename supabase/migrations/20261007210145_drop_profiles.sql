-- Entfernt die Profile aus create_profiles wieder (Tabelle war leer).
-- set_updated_at() bleibt, weil stations sie verwendet.

drop trigger on_auth_user_created on auth.users;
drop function public.handle_new_user();

-- Löscht auch Policies und den Trigger profiles_set_updated_at
drop table public.profiles;
