import type { LatLngTuple } from 'leaflet'

// Fahrrad-Routing über den öffentlichen OSRM-Server der FOSSGIS (kostenlos, ohne
// API-Key, aber nur für geringe Nutzung gedacht – für den Echtbetrieb ersetzen)
const ROUTING_URL = 'https://routing.openstreetmap.de/routed-bike/route/v1/bike'

export type BikeRoute = {
  points: LatLngTuple[]
  distance: number // Meter
  duration: number // Sekunden
}

type OsrmResponse = {
  code: string
  routes?: {
    distance: number
    duration: number
    geometry: { coordinates: [number, number][] } // GeoJSON: [Länge, Breite]
  }[]
}

// Gehzeit in Sekunden, geschätzt entlang der Radroute (z. B. wenn das Rad geschoben
// werden muss). 5 km/h wie im Fußgänger-Profil von OSRM; eine eigene Fußroute wäre
// eine zweite Anfrage an den Server.
export function walkingDuration(meters: number) {
  return meters / (5 / 3.6)
}

export async function fetchBikeRoute(from: LatLngTuple, to: LatLngTuple, signal: AbortSignal) {
  // OSRM erwartet Länge vor Breite
  const coordinates = `${from[1]},${from[0]};${to[1]},${to[0]}`
  const response = await fetch(`${ROUTING_URL}/${coordinates}?overview=full&geometries=geojson`, {
    signal,
  })
  if (!response.ok) {
    throw new Error(`Routing-Server antwortet mit Status ${response.status}`)
  }
  const data: OsrmResponse = await response.json()
  const route = data.routes?.[0]
  if (data.code !== 'Ok' || !route) {
    throw new Error('Keine Route gefunden')
  }
  return {
    points: route.geometry.coordinates.map(([lng, lat]): LatLngTuple => [lat, lng]),
    distance: route.distance,
    duration: route.duration,
  } satisfies BikeRoute
}
