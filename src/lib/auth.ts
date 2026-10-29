import { createContext } from 'react'
import { isAuthApiError } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { supabase } from './supabaseClient'

export type UserRole = Database['public']['Enums']['user_role']

// Eigenes Profil aus der Tabelle profiles
export type Profile = {
  username: string
  role: UserRole
}

export const ROLE_LABELS: Record<UserRole, string> = {
  superadmin: 'Superadmin',
  admin: 'Admin',
  user: 'User',
}

// Anmeldestatus für die ganze App, gesetzt von AuthProvider, gelesen mit useAuth()
export type Auth =
  | { status: 'loading' }
  | { status: 'signedOut' }
  // profile ist null, wenn das Profil nicht geladen werden konnte
  | { status: 'signedIn'; profile: Profile | null }

export const AuthContext = createContext<Auth>({ status: 'loading' })

// Supabase Auth meldet mit E-Mail-Adresse an. Jedes Konto hat darum die Adresse
// „<username>@flickit.invalid“ (.invalid ist reserviert, dorthin geht nie eine Mail);
// in der App gibt man nur den Username ein.
const EMAIL_DOMAIN = 'flickit.invalid'

export async function signIn(username: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: `${username.trim().toLowerCase()}@${EMAIL_DOMAIN}`,
    password,
  })
  if (error) throw error
}

// Nur auf diesem Gerät abmelden; „global“ (Standard) würde das Konto auch auf allen
// anderen Geräten abmelden
export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
}

export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('username, role')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

// Fehlermeldung für die Anmeldeseite. Ein unbekannter Name und ein falsches Passwort
// bekommen dieselbe Meldung, damit man nicht herausfinden kann, welche Namen es gibt.
export function signInErrorMessage(error: unknown) {
  if (isAuthApiError(error)) {
    if (error.status === 429) return 'Zu viele Versuche. Warte kurz und versuch es dann noch einmal.'
    // validation_failed: Name mit Zeichen, die in keinem Username vorkommen
    if (error.code === 'invalid_credentials' || error.code === 'validation_failed') {
      return 'Name oder Passwort ist falsch.'
    }
  }
  return 'Anmelden hat nicht geklappt. Prüf deine Internetverbindung und versuch es noch einmal.'
}
