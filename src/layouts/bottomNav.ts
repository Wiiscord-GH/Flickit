export const BOTTOM_NAV_HEIGHT = 64
// Abstand der schwebenden Tab-Leiste zum Bildschirmrand
export const BOTTOM_NAV_MARGIN = 12
// Auf iPhones mit Home-Indicator den größeren Abstand verwenden
export const BOTTOM_NAV_OFFSET = `max(${BOTTOM_NAV_MARGIN}px, env(safe-area-inset-bottom))`

// Abstand, den scrollbare Seiten unten freihalten, damit der letzte Inhalt nicht
// hinter der schwebenden Tab-Leiste verschwindet (nur mobil, auf dem Desktop gibt es
// keine Tab-Leiste). Verwendung: sx={{ pb: bottomNavSpace }}
export const bottomNavSpace = {
  xs: `calc(${BOTTOM_NAV_HEIGHT + BOTTOM_NAV_MARGIN}px + ${BOTTOM_NAV_OFFSET})`,
  md: 0,
}
