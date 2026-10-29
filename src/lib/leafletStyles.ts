import type { Theme } from '@mui/material'

// Gemeinsame Regeln für alle Leaflet-Karten (Karte, Standortwahl in „Station anlegen“).
// Leaflet rendert eigenes HTML. Diese Regeln passen es ans MUI-Theme an; Farben über
// CSS-Variablen, damit Hell/Dunkel automatisch stimmt. Verwendung im sx-Callback:
// sx={(theme) => ({ ...leafletStyles(theme), … })}
export function leafletStyles(theme: Theme) {
  return {
    '& .leaflet-container': { bgcolor: 'background.default', fontFamily: 'inherit' },
    '& .leaflet-bar a': {
      bgcolor: 'background.paper',
      color: 'text.primary',
      borderColor: 'divider',
    },
    '& .leaflet-bar a:hover, & .leaflet-bar a:focus': { bgcolor: 'background.default' },
    // Quellenhinweis (Lizenzpflicht). Auf dem Handy so klein, dass er auf der Karte in
    // den Spalt unter der schwebenden Tab-Leiste passt (12 px) und sichtbar bleibt.
    '& .leaflet-container .leaflet-control-attribution': {
      bgcolor: 'rgba(var(--mui-palette-background-paperChannel) / 0.8)',
      color: 'text.secondary',
      fontSize: { xs: 10, md: 12 },
      lineHeight: { xs: '12px', md: 1.4 },
      '& a': { color: 'inherit' },
    },

    // Reparaturstationen (Icons in lib/mapIcons.ts)
    '& .station-marker': { display: 'flex', alignItems: 'center', justifyContent: 'center' },
    '& .station-marker span': {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 34,
      height: 34,
      borderRadius: '50%',
      bgcolor: 'primary.main',
      border: 3,
      borderColor: 'background.paper',
      boxShadow: 3,
      transition: 'width 150ms, height 150ms',
    },
    '& .station-marker svg': { width: '55%', fill: 'var(--mui-palette-primary-contrastText)' },
    '& .station-marker.selected span': { width: 46, height: 46, bgcolor: 'primary.dark' },
    // Station verfügbar, aber ein Werkzeug fehlt oder ist defekt
    '& .station-marker.limited span': { bgcolor: 'warning.main' },
    '& .station-marker.limited.selected span': { bgcolor: 'warning.dark' },
    '& .station-marker.limited svg': { fill: 'var(--mui-palette-warning-contrastText)' },
    // Station nicht verfügbar
    '& .station-marker.unavailable span': { bgcolor: 'error.main' },
    '& .station-marker.unavailable.selected span': { bgcolor: 'error.dark' },
    '& .station-marker.unavailable svg': { fill: 'var(--mui-palette-error-contrastText)' },

    // OSM hat keinen dunklen Kartenstil, darum die Kacheln im Dunkelmodus umfärben
    ...theme.applyStyles('dark', {
      '& .leaflet-tile-pane': {
        filter: 'invert(1) hue-rotate(180deg) brightness(0.9) contrast(0.9)',
      },
    }),
  }
}
