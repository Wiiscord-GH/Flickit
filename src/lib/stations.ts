import type { Database } from './database.types'
import { supabase } from './supabaseClient'

export type ToolStatus = Database['public']['Enums']['tool_status']

// Eintrag aus dem Werkzeugkatalog (Tabelle tools)
export type Tool = {
  id: number
  name: string
}

type StationTool = Tool & {
  status: ToolStatus
  lastConfirmedAt: string
}

export type Station = {
  id: number
  name: string | null
  lat: number
  lng: number
  address: string | null
  operator: string | null
  tools: StationTool[] // nur Werkzeuge mit bekanntem Status, in Katalogreihenfolge
}

// Lädt alle Stationen samt Werkzeugstatus aus Supabase. Für die rund 75 Stationen in
// Vorarlberg reicht eine Abfrage; die API liefert aber höchstens 1000 Zeilen – bei
// mehr Stationen nur den Kartenausschnitt laden.
export async function fetchStations() {
  const { data, error } = await supabase
    .from('stations')
    .select(
      'id, name, lat, lng, address, operator, station_tools (tool_id, status, last_confirmed_at, tools (name))',
    )
    .order('tool_id', { referencedTable: 'station_tools' })
  if (error) throw error

  return data.map(
    ({ station_tools, ...station }): Station => ({
      ...station,
      tools: station_tools.map((entry) => ({
        id: entry.tool_id,
        name: entry.tools.name,
        status: entry.status,
        lastConfirmedAt: entry.last_confirmed_at,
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
