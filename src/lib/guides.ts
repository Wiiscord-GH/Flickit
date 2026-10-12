import type { Tool } from './stations'
import { supabase } from './supabaseClient'

// Eintrag im Menü zum Eingrenzen des Problems (Tabelle guide_menu). Ein Eintrag hat
// entweder Untereinträge oder öffnet eine Anleitung (guideId).
export type GuideMenuEntry = {
  id: number
  parentId: number | null // null = oberste Ebene
  title: string
  guideId: number | null
}

type GuideStep = {
  position: number
  title: string
  body: string
}

export type Guide = {
  id: number
  title: string
  materials: string[] // selbst mitbringen, die Stationen haben es nicht
  tools: Tool[] // an der Station, in Katalogreihenfolge
  steps: GuideStep[]
}

// Das ganze Menü auf einmal (nur wenige Dutzend Zeilen), je Ebene sortiert
export async function fetchGuideMenu(): Promise<GuideMenuEntry[]> {
  const { data, error } = await supabase
    .from('guide_menu')
    .select('id, parent_id, title, guide_id')
    .order('position')
  if (error) throw error

  return data.map((entry) => ({
    id: entry.id,
    parentId: entry.parent_id,
    title: entry.title,
    guideId: entry.guide_id,
  }))
}

// Eine Anleitung mit Schritten und Werkzeug; null, wenn es sie nicht gibt
export async function fetchGuide(id: number): Promise<Guide | null> {
  if (!Number.isInteger(id)) return null
  const { data, error } = await supabase
    .from('guides')
    .select('id, title, materials, guide_steps (position, title, body), guide_tools (tool_id, tools (name))')
    .eq('id', id)
    .order('position', { referencedTable: 'guide_steps' })
    .order('tool_id', { referencedTable: 'guide_tools' })
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  const { guide_steps, guide_tools, ...guide } = data
  return {
    ...guide,
    steps: guide_steps,
    tools: guide_tools.map((entry) => ({ id: entry.tool_id, name: entry.tools.name })),
  }
}

// Ziel eines Menüeintrags: die Anleitung oder die nächste Menüebene
export function menuEntryLink(entry: GuideMenuEntry) {
  return entry.guideId !== null ? `/anleitungen/${entry.guideId}` : `/anleitungen/thema/${entry.id}`
}
