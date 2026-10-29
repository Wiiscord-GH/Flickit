import { useEffect, useState } from 'react'
import { fetchStations, fetchTools, type Station, type Tool } from '../lib/stations'

type StationsStatus = 'loading' | 'ready' | 'error'

// Lädt alle Reparaturstationen und den Werkzeugkatalog (für den Filter) beim Öffnen
// der Karte, mit reload() bei Bedarf noch einmal
function useStations() {
  const [stations, setStations] = useState<Station[]>([])
  const [tools, setTools] = useState<Tool[]>([])
  const [status, setStatus] = useState<StationsStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // Antwort verwerfen, wenn die Seite inzwischen verlassen wurde
    let ignore = false
    Promise.all([fetchStations(), fetchTools()])
      .then(([stationResult, toolResult]) => {
        if (ignore) return
        setStations(stationResult)
        setTools(toolResult)
        setStatus('ready')
      })
      .catch(() => {
        if (!ignore) setStatus('error')
      })
    return () => {
      ignore = true
    }
  }, [attempt])

  // Nach einem Fehler: zeigt wieder „Stationen werden geladen …“
  function retry() {
    setStatus('loading')
    setAttempt((count) => count + 1)
  }

  // Im Hintergrund neu laden (z. B. nach einer Meldung); bis die Antwort da ist, bleibt
  // der alte Stand sichtbar
  function reload() {
    setAttempt((count) => count + 1)
  }

  return { stations, tools, status, retry, reload }
}

export default useStations
