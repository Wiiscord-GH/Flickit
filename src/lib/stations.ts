import type { Database } from './database.types'
import { supabase } from './supabaseClient'

export type ToolStatus = Database['public']['Enums']['tool_status']
export type StationStatus = Database['public']['Enums']['station_status']

// Eintrag aus dem Werkzeugkatalog (Tabelle tools)
export type Tool = {
  id: number
  name: string
}

type StationTool = Tool & {
  status: ToolStatus
}

export type Station = {
  id: number
  name: string | null
  lat: number
  lng: number
  address: string | null
  operator: string | null
  status: StationStatus // „nicht verfügbar“ z. B. bei Baustelle oder Wintersperre
  statusUpdatedAt: string
  tools: StationTool[] // nur Werkzeuge mit bekanntem Status, in Katalogreihenfolge
}

// Lädt alle Stationen samt Werkzeugstatus aus Supabase. Für die rund 75 Stationen in
// Vorarlberg reicht eine Abfrage; die API liefert aber höchstens 1000 Zeilen – bei
// mehr Stationen nur den Kartenausschnitt laden.
export async function fetchStations() {
  const { data, error } = await supabase
    .from('stations')
    .select(
      'id, name, lat, lng, address, operator, status, status_updated_at, station_tools (tool_id, status, tools (name))',
    )
    .order('tool_id', { referencedTable: 'station_tools' })
  if (error) throw error

  return data.map(
    ({ station_tools, status_updated_at, ...station }): Station => ({
      ...station,
      statusUpdatedAt: status_updated_at,
      tools: station_tools.map((entry) => ({
        id: entry.tool_id,
        name: entry.tools.name,
        status: entry.status,
      })),
    }),
  )
}

// Werkzeugkatalog in Anzeigereihenfolge (für den Filter)
export async function fetchTools(): Promise<Tool[]> {
  const { data, error } = await supabase.from('tools').select('id, name').order('id')
  if (error) throw error
  return data
}

export type NewStation = {
  lat: number
  lng: number
  name: string // leer = ohne Namen („Reparaturstation“)
  address: string
  operator: string
  toolIds: number[] // Werkzeuge, die vor Ort sind und funktionieren
}

// Neue Station anlegen (nur Admins und Superadmins, geprüft in der Datenbank). Angehakte
// Werkzeuge gelten als vorhanden, alle anderen bleiben unbekannt. Leere Texte speichert
// die Datenbank als „keine Angabe“.
export async function createStation(station: NewStation) {
  const { data, error } = await supabase.rpc('create_station', {
    station_lat: station.lat,
    station_lng: station.lng,
    station_name: station.name,
    station_address: station.address,
    station_operator: station.operator,
    tool_ids: station.toolIds,
  })
  if (error) throw error
  return data
}

export type StationChanges = {
  lat: number
  lng: number
  name: string // leer = ohne Namen („Reparaturstation“)
  address: string
  operator: string
  status: StationStatus
  tools: { id: number; status: ToolStatus }[] // alle anderen Werkzeuge gelten als unbekannt
}

// Station bearbeiten (nur Admins und Superadmins, geprüft in der Datenbank). Ersetzt alle
// Angaben samt Werkzeugliste. Leere Texte speichert die Datenbank als „keine Angabe“.
export async function updateStation(stationId: number, changes: StationChanges) {
  const { error } = await supabase.rpc('update_station', {
    target_station_id: stationId,
    station_lat: changes.lat,
    station_lng: changes.lng,
    station_name: changes.name,
    station_address: changes.address,
    station_operator: changes.operator,
    station_status: changes.status,
    tool_ids: changes.tools.map((tool) => tool.id),
    tool_statuses: changes.tools.map((tool) => tool.status),
  })
  if (error) throw error
}

// Station löschen (nur Admins und Superadmins, geprüft in der Datenbank). Werkzeugangaben
// und Meldungen der Station werden mitgelöscht.
export async function deleteStation(stationId: number) {
  const { error } = await supabase.rpc('delete_station', { target_station_id: stationId })
  if (error) throw error
}
