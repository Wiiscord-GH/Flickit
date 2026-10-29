import { useState, type ReactElement } from 'react'
import { Alert, Box, Button, Chip, IconButton, Paper, Tooltip, Typography } from '@mui/material'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import CloseIcon from '@mui/icons-material/Close'
import DirectionsIcon from '@mui/icons-material/Directions'
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike'
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk'
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined'
import RemoveCircleOutlinedIcon from '@mui/icons-material/RemoveCircleOutlined'
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined'
import { walkingDuration, type BikeRoute } from '../lib/routing'
import type { Station, Tool, ToolStatus } from '../lib/stations'
import ReportSheet from './ReportSheet'

export type RouteStatus = 'idle' | 'loading' | 'error'

// Darstellung je Werkzeugstatus: grün = verfügbar, rot = nicht verfügbar. Ob es fehlt
// oder defekt ist, steht im Text und am Icon, nicht nur in der Farbe.
const STATUS_CHIPS: Record<
  ToolStatus,
  { color: 'success' | 'error'; icon: ReactElement; suffix: string }
> = {
  vorhanden: { color: 'success', icon: <CheckCircleOutlinedIcon />, suffix: '' },
  fehlt: { color: 'error', icon: <RemoveCircleOutlinedIcon />, suffix: ' fehlt' },
  defekt: { color: 'error', icon: <ErrorOutlinedIcon />, suffix: ' defekt' },
}

type StationCardProps = {
  station: Station
  distance: number | null // Luftlinie in Metern; null, solange der Standort fehlt
  route: BikeRoute | null
  routeStatus: RouteStatus
  onShowRoute: () => void
  onReported: () => void
  onClose: () => void
}

// Details zur ausgewählten Station, schwebt unten über der Karte
function StationCard({
  station,
  distance,
  route,
  routeStatus,
  onShowRoute,
  onReported,
  onClose,
}: StationCardProps) {
  // Meldeformular für ein Werkzeug oder (null) die ganze Station. Das Werkzeug bleibt
  // beim Schließen gesetzt, damit das Formular beim Hinausfahren nicht umspringt.
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTool, setReportTool] = useState<Tool | null>(null)

  const details = [station.operator, distance !== null && `ca. ${formatDistance(distance)} entfernt`]
    .filter(Boolean)
    .join(' · ')
  // Neueste Bestätigung eines Werkzeugs zeigt, wie aktuell die Angaben sind
  const lastConfirmedAt = station.tools.map((tool) => tool.lastConfirmedAt).sort().at(-1)

  function openReport(tool: Tool | null) {
    setReportTool(tool)
    setReportOpen(true)
  }

  return (
    <Paper elevation={6} sx={{ width: '100%', maxWidth: { md: 400 }, p: 2, borderRadius: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2" sx={{ lineHeight: 1.3 }}>
            {station.name ?? 'Reparaturstation'}
          </Typography>
          {station.address && <Typography variant="body2">{station.address}</Typography>}
          {details && (
            <Typography variant="body2" color="text.secondary">
              {details}
            </Typography>
          )}
        </Box>
        {/* 48 px Tippfläche; der negative Rand richtet die Icons am Kartenrand aus */}
        <Box sx={{ display: 'flex', mt: -1.5, mr: -1.5 }}>
          <Tooltip title="Problem mit der Station melden">
            <IconButton onClick={() => openReport(null)} sx={{ width: 48, height: 48 }}>
              <ReportProblemOutlinedIcon />
            </IconButton>
          </Tooltip>
          <IconButton aria-label="Schließen" onClick={onClose} sx={{ width: 48, height: 48 }}>
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Erklärt den roten Marker */}
      {station.status === 'nicht verfügbar' && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          Diese Station ist seit {formatMonth(station.statusUpdatedAt)} nicht verfügbar.
        </Alert>
      )}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
        {station.tools.length > 0 ? (
          station.tools.map((tool) => {
            const chip = STATUS_CHIPS[tool.status]
            const label = tool.name + chip.suffix
            return (
              <Chip
                key={tool.id}
                label={label}
                color={chip.color}
                icon={chip.icon}
                variant="outlined"
                onClick={() => openReport(tool)}
                aria-label={`${label}: Problem melden`}
              />
            )
          })
        ) : (
          <Typography variant="body2" color="text.secondary">
            Keine Angaben zur Ausstattung
          </Typography>
        )}
      </Box>
      {station.tools.length > 0 && (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
          Fehlt ein Werkzeug oder ist es kaputt? Tippe darauf, um es zu melden.
        </Typography>
      )}

      {route && (
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600 }}>
            <DirectionsBikeIcon color="info" />
            {formatDistance(route.distance)} · {formatDuration(route.duration)} mit dem Rad
          </Typography>
          <Typography
            color="text.secondary"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}
          >
            <DirectionsWalkIcon color="info" />
            {formatDuration(walkingDuration(route.distance))} zu Fuß
          </Typography>
        </Box>
      )}
      {routeStatus === 'error' && (
        <Alert severity="error" sx={{ mt: 2 }}>
          Die Route konnte nicht berechnet werden. Versuch es noch einmal.
        </Alert>
      )}

      {!route && (
        <Button
          variant="contained"
          size="large"
          fullWidth
          startIcon={<DirectionsIcon />}
          loading={routeStatus === 'loading'}
          disabled={distance === null}
          onClick={onShowRoute}
          sx={{ mt: 2, minHeight: 48 }}
        >
          Route anzeigen
        </Button>
      )}

      {(distance === null || lastConfirmedAt) && (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1.5 }}>
          {distance === null && 'Für die Route wird dein Standort benötigt. '}
          {lastConfirmedAt && `Zuletzt bestätigt: ${formatMonth(lastConfirmedAt)}`}
        </Typography>
      )}

      {/* Per Portal über der ganzen Seite, nicht in der Karte */}
      <ReportSheet
        open={reportOpen}
        station={station}
        tool={reportTool}
        onSent={onReported}
        onClose={() => setReportOpen(false)}
      />
    </Paper>
  )
}

function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`
  return `${(meters / 1000).toLocaleString('de-AT', { maximumFractionDigits: 1 })} km`
}

function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60))
  if (minutes < 60) return `${minutes} Min.`
  return `${Math.floor(minutes / 60)} Std. ${minutes % 60} Min.`
}

// „März 2025“ – der Monat genügt, um zu zeigen, wie aktuell die Angaben sind
function formatMonth(date: string) {
  return new Date(date).toLocaleDateString('de-AT', { month: 'long', year: 'numeric' })
}

export default StationCard
