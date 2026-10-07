import { useEffect, useState } from 'react'

type UserLocation = {
  lat: number
  lng: number
  accuracy: number // Radius in Metern
}

// Verfolgt den Standort über die Geolocation-API des Browsers. Der Browser fragt
// beim ersten Aufruf nach der Erlaubnis. Funktioniert nur über HTTPS oder localhost.
// Der Standort wird nirgends gespeichert.
function useGeolocation() {
  const [location, setLocation] = useState<UserLocation | null>(null)
  const [error, setError] = useState<string | null>(
    'geolocation' in navigator ? null : 'Dein Browser kann den Standort nicht bestimmen.',
  )

  useEffect(() => {
    if (!('geolocation' in navigator)) return
    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setLocation({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy })
        setError(null)
      },
      (positionError) => {
        setError(
          positionError.code === positionError.PERMISSION_DENIED
            ? 'Standortzugriff ist blockiert. Erlaube ihn in den Einstellungen deines Browsers.'
            : 'Dein Standort konnte nicht bestimmt werden.',
        )
      },
      { enableHighAccuracy: true },
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [])

  return { location, error }
}

export default useGeolocation
