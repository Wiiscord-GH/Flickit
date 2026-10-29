import { divIcon, type DivIcon } from 'leaflet'
import type { Station } from './stations'

// Marker als HTML statt als Bild: Leaflets Standard-Marker findet seine Bilddateien
// im Vite-Build nicht, und so kommen die Farben per CSS aus dem MUI-Theme
// (Regeln in mapStyles in MapPage).

// Schraubenschlüssel, gleicher Pfad wie das MUI-Icon „Build“
const WRENCH =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22.7 19-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4"/></svg>'

// 48 × 48 px Tippfläche, sichtbar ist nur der runde Punkt in der Mitte
function stationMarker(className: string) {
  return divIcon({ className, html: `<span>${WRENCH}</span>`, iconSize: [48, 48] })
}

// Farbe einer Station auf der Karte: grün = verfügbar, gelb = verfügbar, aber ein
// Werkzeug fehlt oder ist defekt (Klasse „limited“), rot = nicht verfügbar (Klasse
// „unavailable“)
type MarkerKind = 'available' | 'limited' | 'unavailable'

// Jeweils normal und ausgewählt. Nur einmal erzeugt, damit Leaflet die Marker nicht bei
// jedem Rendern neu zeichnet.
const STATION_ICONS: Record<MarkerKind, { normal: DivIcon; selected: DivIcon }> = {
  available: {
    normal: stationMarker('station-marker'),
    selected: stationMarker('station-marker selected'),
  },
  limited: {
    normal: stationMarker('station-marker limited'),
    selected: stationMarker('station-marker limited selected'),
  },
  unavailable: {
    normal: stationMarker('station-marker unavailable'),
    selected: stationMarker('station-marker unavailable selected'),
  },
}

function markerKind(station: Station): MarkerKind {
  if (station.status === 'nicht verfügbar') return 'unavailable'
  // Unbekannte Werkzeuge (keine Angabe) zählen nicht als defekt
  return station.tools.some((tool) => tool.status !== 'vorhanden') ? 'limited' : 'available'
}

export function stationIcon(station: Station, selected: boolean) {
  const icons = STATION_ICONS[markerKind(station)]
  return selected ? icons.selected : icons.normal
}

// Gewählter Standort beim Anlegen einer Station (wie eine ausgewählte Station)
export const newStationIcon = stationMarker('station-marker selected')

export const userLocationIcon = divIcon({
  className: 'user-location',
  html: '<span></span>',
  iconSize: [22, 22],
})
