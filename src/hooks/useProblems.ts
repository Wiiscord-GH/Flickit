import { useEffect, useState } from 'react'
import { collectProblems, fetchOpenReports, type Problem } from '../lib/reports'
import { fetchStations, fetchTools } from '../lib/stations'

type ProblemsStatus = 'loading' | 'ready' | 'error'

// Lädt Stationen, Werkzeugkatalog und offene Meldungen für die Admin-Seite und macht
// daraus eine Liste der Probleme (collectProblems). reload() lädt nach „Fehler behoben“ neu.
function useProblems() {
  const [problems, setProblems] = useState<Problem[]>([])
  const [status, setStatus] = useState<ProblemsStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // Antwort verwerfen, wenn die Seite inzwischen verlassen wurde
    let ignore = false
    Promise.all([fetchStations(), fetchTools(), fetchOpenReports()])
      .then(([stations, tools, reports]) => {
        if (ignore) return
        setProblems(collectProblems(stations, tools, reports))
        setStatus('ready')
      })
      .catch(() => {
        if (!ignore) setStatus('error')
      })
    return () => {
      ignore = true
    }
  }, [attempt])

  // Nach einem Fehler: zeigt wieder den Ladekreis
  function retry() {
    setStatus('loading')
    setAttempt((count) => count + 1)
  }

  // Im Hintergrund neu laden; bis die Antwort da ist, bleibt der alte Stand sichtbar
  function reload() {
    setAttempt((count) => count + 1)
  }

  return { problems, status, retry, reload }
}

export default useProblems
