import type { Database } from './database.types'
import type { Station, StationStatus, Tool, ToolStatus } from './stations'
import { supabase } from './supabaseClient'

export type ReportKind = Database['public']['Enums']['report_kind']

type ReportOption = {
  kind: ReportKind
  label: string
  hint: string
}

// Auswahl im Meldeformular. Welche Arten zur Station bzw. zum Werkzeug passen, prüft
// auch die Datenbank (Check reports_kind_matches_target).
export const STATION_REPORT_OPTIONS: ReportOption[] = [
  { kind: 'beschädigt', label: 'Station ist beschädigt', hint: 'z. B. abgebrochen oder beschmiert' },
  { kind: 'gesperrt', label: 'Station ist gesperrt', hint: 'z. B. Baustelle oder Wintersperre' },
  { kind: 'abgebaut', label: 'Station gibt es nicht mehr', hint: 'Hier steht keine Station' },
  { kind: 'sonstiges', label: 'Anderes Problem', hint: 'Bitte unten kurz beschreiben' },
]

export const TOOL_REPORT_OPTIONS: ReportOption[] = [
  { kind: 'fehlt', label: 'Fehlt', hint: 'Das Werkzeug ist nicht an der Station' },
  { kind: 'defekt', label: 'Ist kaputt', hint: 'Das Werkzeug ist da, funktioniert aber nicht' },
]

export function reportKindLabel(kind: ReportKind) {
  const options = [...STATION_REPORT_OPTIONS, ...TOOL_REPORT_OPTIONS]
  return options.find((option) => option.kind === kind)?.label ?? kind
}

// Gleiche Grenze wie in der Datenbank
export const MAX_NOTE_LENGTH = 500

type NewReport = {
  stationId: number
  toolId: number | null // null = Problem mit der ganzen Station
  kind: ReportKind
  note: string
}

// Speichert eine Meldung. Wer gemeldet hat, setzt die Datenbank selbst aus der Sitzung
// (ohne Anmeldung anonym). Bei angemeldeten Nutzern ändert sie auch gleich den Status
// der Station bzw. des Werkzeugs (Trigger apply_report).
export async function sendReport({ stationId, toolId, kind, note }: NewReport) {
  const { error } = await supabase.from('reports').insert({
    station_id: stationId,
    tool_id: toolId,
    kind,
    note: note.trim() || null,
  })
  if (error) throw error
}

// Meldung, wie sie die Admin-Seite zeigt
export type Report = {
  id: number
  stationId: number
  toolId: number | null
  kind: ReportKind
  note: string | null
  createdAt: string
  reporter: string | null // Username; null = anonym (oder Konto gelöscht)
}

// Alle offenen Meldungen, neueste zuerst. Liefert nur für Admins und Superadmins etwas
// (RLS), für alle anderen eine leere Liste.
export async function fetchOpenReports(): Promise<Report[]> {
  const { data, error } = await supabase
    .from('reports')
    .select('id, station_id, tool_id, kind, note, created_at, profiles (username)')
    .eq('status', 'offen')
    .order('created_at', { ascending: false })
  if (error) throw error

  return data.map((report) => ({
    id: report.id,
    stationId: report.station_id,
    toolId: report.tool_id,
    kind: report.kind,
    note: report.note,
    createdAt: report.created_at,
    reporter: report.profiles?.username ?? null,
  }))
}

// „Fehler behoben“: setzt alle offenen Meldungen zur Station (toolId null) bzw. zum
// Werkzeug auf „erledigt“ und den Status auf „verfügbar“ bzw. „vorhanden“. Die
// Datenbank prüft, ob man Admin ist (resolve_problem).
export async function resolveProblem(stationId: number, toolId: number | null) {
  const { error } = await supabase.rpc('resolve_problem', {
    target_station_id: stationId,
    // weggelassen = die Station selbst
    target_tool_id: toolId ?? undefined,
  })
  if (error) throw error
}

// Eine Zeile auf der Admin-Seite: eine Station selbst (tool null) oder ein Werkzeug an
// ihr, das nicht funktioniert und/oder offene Meldungen hat
export type Problem = {
  station: Station
  tool: Tool | null
  status: StationStatus | ToolStatus | null // null = Status des Werkzeugs unbekannt
  reports: Report[] // offene Meldungen, neueste zuerst
}

// Alle Stationen, die nicht verfügbar sind, alle fehlenden oder defekten Werkzeuge und
// alles mit offenen Meldungen. Die neueste Meldung steht oben, Einträge ohne Meldungen
// kommen danach (je Station erst die Station, dann die Werkzeuge in Katalogreihenfolge).
export function collectProblems(stations: Station[], tools: Tool[], reports: Report[]) {
  const problems: Problem[] = []

  for (const station of stations) {
    const reportsFor = (toolId: number | null) =>
      reports.filter((report) => report.stationId === station.id && report.toolId === toolId)

    const stationReports = reportsFor(null)
    if (station.status === 'nicht verfügbar' || stationReports.length > 0) {
      problems.push({ station, tool: null, status: station.status, reports: stationReports })
    }
    for (const tool of tools) {
      const status = station.tools.find((entry) => entry.id === tool.id)?.status ?? null
      const toolReports = reportsFor(tool.id)
      if (status === 'fehlt' || status === 'defekt' || toolReports.length > 0) {
        problems.push({ station, tool, status, reports: toolReports })
      }
    }
  }

  const newestReport = (problem: Problem) => problem.reports[0]?.createdAt ?? ''
  return problems.toSorted((a, b) => newestReport(b).localeCompare(newestReport(a)))
}
