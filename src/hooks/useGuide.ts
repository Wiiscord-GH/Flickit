import { useEffect, useState } from 'react'
import { fetchGuide, type Guide } from '../lib/guides'

type GuideStatus = 'loading' | 'ready' | 'notFound' | 'error'

// Lädt eine Anleitung samt Schritten und Werkzeug
function useGuide(id: number) {
  const [guide, setGuide] = useState<Guide | null>(null)
  const [status, setStatus] = useState<GuideStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // Antwort verwerfen, wenn die Seite inzwischen verlassen wurde
    let ignore = false
    fetchGuide(id)
      .then((result) => {
        if (ignore) return
        setGuide(result)
        setStatus(result ? 'ready' : 'notFound')
      })
      .catch(() => {
        if (!ignore) setStatus('error')
      })
    return () => {
      ignore = true
    }
  }, [id, attempt])

  function retry() {
    setStatus('loading')
    setAttempt((count) => count + 1)
  }

  return { guide, status, retry }
}

export default useGuide
