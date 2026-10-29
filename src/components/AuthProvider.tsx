import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext, fetchProfile, type Auth } from '../lib/auth'
import { supabase } from '../lib/supabaseClient'

// Hält den Anmeldestatus für die ganze App (Navigation, Anmeldeseite). Die Sitzung
// speichert Supabase im Browser, angemeldet bleibt man also auch nach dem Neuladen.
function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth>({ status: 'loading' })

  useEffect(() => {
    // Zählt die Änderungen mit, damit eine langsame Profil-Antwort keinen neueren Stand
    // (z. B. inzwischen abgemeldet) überschreibt
    let latest = 0
    // Meldet sich beim Start mit der gespeicherten Sitzung und bei jeder An-/Abmeldung
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const change = ++latest
      if (!session) {
        setAuth({ status: 'signedOut' })
        return
      }
      // Laut Supabase-Doku keine weiteren Supabase-Aufrufe direkt in diesem Callback
      // (kann hängen bleiben), darum erst danach
      setTimeout(() => {
        fetchProfile(session.user.id)
          .catch(() => null)
          .then((profile) => {
            if (change === latest) setAuth({ status: 'signedIn', profile })
          })
      })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return <AuthContext value={auth}>{children}</AuthContext>
}

export default AuthProvider
