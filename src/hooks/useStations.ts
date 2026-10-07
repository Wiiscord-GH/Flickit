import { useEffect, useState } from 'react'
import { fetchStations, type Station } from '../lib/stations'

type StationsStatus = 'loading' | 'ready' | 'error'

// Lädt alle Reparaturstationen einmal beim Öffnen der Karte
function useStations() {
  const [stations, setStations] = useState<Station[]>([])
  const [status, setStatus] = useState<StationsStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // Antwort verwerfen, wenn die Seite inzwischen verlassen wurde
    let ignore = false
    fetchStations()
      .then((result) => {
        if (ignore) return
        setStations(result)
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

  return { stations, status, retry }
}

export default useStations
