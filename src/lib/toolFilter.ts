import type { Station } from './stations'

// Der Werkzeugfilter der Karte steht in der URL, z. B. /?werkzeug=1&werkzeug=4
// (Werte = ids aus der Tabelle tools). So kann jede Seite direkt auf die gefilterte
// Karte verlinken, später z. B. ein Button in einer Reparaturanleitung.
const PARAM = 'werkzeug'

export function readToolFilter(searchParams: URLSearchParams) {
  return searchParams.getAll(PARAM).map(Number).filter(Number.isInteger)
}

export function toolFilterParams(toolIds: number[]) {
  return new URLSearchParams(toolIds.map((id) => [PARAM, String(id)]))
}

// Link auf die Karte mit aktivem Filter, z. B.
// <Button component={Link} to={mapLinkForTools([tool.id])}>Stationen finden</Button>
export function mapLinkForTools(toolIds: number[]) {
  return `/?${toolFilterParams(toolIds)}`
}

// Ohne Filter passen alle Stationen (nicht verfügbare erscheinen rot auf der Karte).
// Mit Filter passt eine Station nur, wenn sie verfügbar ist und alle gewählten Werkzeuge
// dort funktionieren (Status „vorhanden“). Defekte, fehlende und unbekannte Werkzeuge
// zählen nicht.
export function matchesToolFilter(station: Station, toolIds: number[]) {
  if (toolIds.length === 0) return true
  return (
    station.status === 'verfügbar' &&
    toolIds.every((id) =>
      station.tools.some((tool) => tool.id === id && tool.status === 'vorhanden'),
    )
  )
}
