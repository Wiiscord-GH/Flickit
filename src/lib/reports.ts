import type { Database } from './database.types'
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
