import { createContext } from 'react'
import { FunctionsHttpError, isAuthApiError } from '@supabase/supabase-js'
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

// Admins und Superadmins dürfen alle Meldungen sehen und Probleme als behoben markieren.
// Nur für die Anzeige; was erlaubt ist, prüft die Datenbank (private.is_admin).
export function isAdmin(profile: Profile | null) {
  return profile?.role === 'admin' || profile?.role === 'superadmin'
}

// Nur Superadmins dürfen Konten anlegen (geprüft in der Edge Function create-user)
export function isSuperadmin(profile: Profile | null) {
  return profile?.role === 'superadmin'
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

// Regeln für neue Konten, gleich wie in der Datenbank (profiles.username) und in der
// Edge Function create-user
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/
export const MIN_PASSWORD_LENGTH = 8

// Neues Konto anlegen (nur Superadmins). Geht über die Edge Function create-user, weil
// dafür der geheime Schlüssel nötig ist, der nie in den Browser darf.
export async function createAccount(username: string, password: string, role: UserRole) {
  const { error } = await supabase.functions.invoke('create-user', {
    body: { username: username.trim().toLowerCase(), password, role },
  })
  if (!error) return
  // Die Function antwortet bei Fehlern mit { error: '<code>' }; ohne Antwort „network“
  const body = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
  throw new Error(body?.error ?? 'network')
}

const CREATE_ACCOUNT_ERRORS: Record<string, string> = {
  username_taken: 'Diesen Namen gibt es schon.',
  invalid_username:
    'Der Name passt nicht: 3–30 Zeichen, nur Kleinbuchstaben, Ziffern, Punkt, Unterstrich und Bindestrich.',
  weak_password: `Das Passwort ist zu kurz oder zu einfach (mindestens ${MIN_PASSWORD_LENGTH} Zeichen).`,
  forbidden: 'Nur Superadmins dürfen Konten anlegen.',
}

export function createAccountErrorMessage(error: unknown) {
  const code = error instanceof Error ? error.message : ''
  return (
    CREATE_ACCOUNT_ERRORS[code] ??
    'Das Konto konnte nicht angelegt werden. Prüf deine Internetverbindung und versuch es noch einmal.'
  )
}
