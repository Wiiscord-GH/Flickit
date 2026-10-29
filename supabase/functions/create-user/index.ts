// Legt ein neues Konto an (Seite „Konto anlegen“). Nur Superadmins dürfen das.
//
// Läuft als Edge Function auf dem Server, weil Konten nur mit dem geheimen Schlüssel
// angelegt werden können (auth.admin) – und der darf nie in den Browser. withSupabase
// prüft das Anmelde-Token (JWT) des Aufrufers und kümmert sich um CORS.
//
// Deployen: npx supabase functions deploy create-user --use-api
import { withSupabase } from 'npm:@supabase/server@1.9.2'

// Gleiche Regeln wie in der Datenbank (profiles.username) und in der App (lib/auth.ts)
const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/
const MIN_PASSWORD_LENGTH = 8
const ROLES = ['superadmin', 'admin', 'user']
const EMAIL_DOMAIN = 'flickit.invalid'

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return fail(405, 'method_not_allowed')
    if (!ctx.userClaims) return fail(401, 'unauthorized')

    // Rolle des Aufrufers aus profiles (das eigene Profil ist per RLS lesbar)
    const { data: caller } = await ctx.supabase
      .from('profiles')
      .select('role')
      .eq('id', ctx.userClaims.id)
      .maybeSingle()
    if (caller?.role !== 'superadmin') return fail(403, 'forbidden')

    const body = await req.json().catch(() => null)
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const role = body?.role
    if (!USERNAME_PATTERN.test(username)) return fail(400, 'invalid_username')
    if (password.length < MIN_PASSWORD_LENGTH) return fail(400, 'weak_password')
    if (!ROLES.includes(role)) return fail(400, 'invalid_role')

    // Der Trigger handle_new_user legt dazu das Profil an, immer mit der Rolle „user“
    const { data, error } = await ctx.supabaseAdmin.auth.admin.createUser({
      email: `${username}@${EMAIL_DOMAIN}`,
      password,
      // Bestätigungsmail gibt es nicht, an .invalid geht nie eine Mail
      email_confirm: true,
    })
    if (error) {
      if (error.code === 'email_exists' || error.code === 'user_already_exists') {
        return fail(409, 'username_taken')
      }
      if (error.code === 'weak_password') return fail(400, 'weak_password')
      return fail(500, 'create_failed')
    }

    // Höhere Rolle danach setzen. Klappt das nicht, das Konto wieder löschen, damit es
    // kein Konto mit der falschen Rolle gibt.
    if (role !== 'user') {
      const { error: roleError } = await ctx.supabaseAdmin
        .from('profiles')
        .update({ role })
        .eq('id', data.user.id)
      if (roleError) {
        await ctx.supabaseAdmin.auth.admin.deleteUser(data.user.id)
        return fail(500, 'create_failed')
      }
    }

    return Response.json({ username, role }, { status: 201 })
  }),
}

// Fehler als { error: '<code>' }; die App übersetzt den Code (createAccountErrorMessage)
function fail(status: number, error: string) {
  return Response.json({ error }, { status })
}
