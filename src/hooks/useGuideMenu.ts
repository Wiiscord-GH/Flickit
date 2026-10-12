import { useEffect, useState } from 'react'
import { fetchGuideMenu, type GuideMenuEntry } from '../lib/guides'

type MenuStatus = 'loading' | 'ready' | 'error'

// Das Menü ändert sich nur mit Migrationen. Darum wird es einmal geladen und hier
// behalten: Durchklicken der Ebenen und „Zurück“ gehen dann ohne Ladezeit, auch bei
// schlechtem Netz unterwegs.
let cachedMenu: GuideMenuEntry[] | null = null

// Menü zum Eingrenzen des Problems im Tab „Anleitungen“
function useGuideMenu() {
  const [entries, setEntries] = useState(cachedMenu ?? [])
  const [status, setStatus] = useState<MenuStatus>(cachedMenu ? 'ready' : 'loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (cachedMenu) return
    // Antwort verwerfen, wenn die Seite inzwischen verlassen wurde
    let ignore = false
    fetchGuideMenu()
      .then((result) => {
        cachedMenu = result
        if (ignore) return
        setEntries(result)
        setStatus('ready')
      })
      .catch(() => {
        if (!ignore) setStatus('error')
      })
    return () => {
      ignore = true
    }
  }, [attempt])

  function retry() {
    setStatus('loading')
    setAttempt((count) => count + 1)
  }

  return { entries, status, retry }
}

export default useGuideMenu
