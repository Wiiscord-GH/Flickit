import { divIcon } from 'leaflet'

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

export const stationIcon = stationMarker('station-marker')
export const selectedStationIcon = stationMarker('station-marker selected')

export const userLocationIcon = divIcon({
  className: 'user-location',
  html: '<span></span>',
  iconSize: [22, 22],
})
