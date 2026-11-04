import { useState, type ReactElement } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import CloseIcon from '@mui/icons-material/Close'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import DirectionsIcon from '@mui/icons-material/Directions'
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike'
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined'
import RemoveCircleOutlinedIcon from '@mui/icons-material/RemoveCircleOutlined'
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined'
import useAuth from '../hooks/useAuth'
import { isAdmin } from '../lib/auth'
import { walkingDuration, type BikeRoute } from '../lib/routing'
import { deleteStation, type Station, type Tool, type ToolStatus } from '../lib/stations'
import EditStationSheet from './EditStationSheet'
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
  tools: Tool[] // Werkzeugkatalog, zum Bearbeiten
  distance: number | null // Luftlinie in Metern; null, solange der Standort fehlt
  route: BikeRoute | null
  routeStatus: RouteStatus
  onShowRoute: () => void
  onReported: () => void
  onEdited: () => void
  onDeleted: () => void
  onClose: () => void
}

// Details zur ausgewählten Station, schwebt unten über der Karte
function StationCard({
  station,
  tools,
  distance,
  route,
  routeStatus,
  onShowRoute,
  onReported,
  onEdited,
  onDeleted,
  onClose,
}: StationCardProps) {
  // Meldeformular für ein Werkzeug oder (null) die ganze Station. Das Werkzeug bleibt
  // beim Schließen gesetzt, damit das Formular beim Hinausfahren nicht umspringt.
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTool, setReportTool] = useState<Tool | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  // Bearbeiten und Löschen nur für Admins und Superadmins; die Datenbank prüft die Rolle
  // noch einmal
  const auth = useAuth()
  const canManage = auth.status === 'signedIn' && isAdmin(auth.profile)

  const details = [station.operator, distance !== null && `ca. ${formatDistance(distance)} entfernt`]
    .filter(Boolean)
    .join(' · ')

  function openReport(tool: Tool | null) {
    setReportTool(tool)
    setReportOpen(true)
  }

  return (
    <Paper elevation={6} sx={{ width: '100%', maxWidth: { md: 400 }, p: 2, borderRadius: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* Mit vier Icons (Admins) bleiben auf 360 px breiten Handys nur gut 110 px:
              lange Wörter wie „Reparaturstation“ trennen statt überlaufen */}
          <Typography
            variant="h6"
            component="h2"
            sx={{ lineHeight: 1.3, hyphens: 'auto', overflowWrap: 'break-word' }}
          >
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
          {/* Nur für Admins und Superadmins; gelöscht wird erst nach der Rückfrage */}
          {canManage && (
            <>
              <Tooltip title="Station bearbeiten">
                <IconButton onClick={() => setEditOpen(true)} sx={{ width: 48, height: 48 }}>
                  <EditOutlinedIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Station löschen">
                <IconButton
                  color="error"
                  onClick={() => setDeleteOpen(true)}
                  sx={{ width: 48, height: 48 }}
                >
                  <DeleteOutlinedIcon />
                </IconButton>
              </Tooltip>
            </>
          )}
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

      {distance === null && (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1.5 }}>
          Für die Route wird dein Standort benötigt.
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
      {canManage && (
        <>
          <EditStationSheet
            open={editOpen}
            station={station}
            tools={tools}
            onSaved={() => {
              setEditOpen(false)
              onEdited()
            }}
            onClose={() => setEditOpen(false)}
          />
          <DeleteStationDialog
            open={deleteOpen}
            station={station}
            onDeleted={onDeleted}
            onClose={() => setDeleteOpen(false)}
          />
        </>
      )}
    </Paper>
  )
}

type DeleteStationDialogProps = {
  open: boolean
  station: Station
  onDeleted: () => void
  onClose: () => void
}

// Rückfrage vor dem Löschen, weil es sich nicht rückgängig machen lässt
function DeleteStationDialog({ open, onClose, ...contentProps }: DeleteStationDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {/* Der Dialog legt den Inhalt bei jedem Öffnen neu an, eine alte Fehlermeldung
          ist dann weg */}
      <DeleteStationDialogContent {...contentProps} onClose={onClose} />
    </Dialog>
  )
}

function DeleteStationDialogContent({
  station,
  onDeleted,
  onClose,
}: Omit<DeleteStationDialogProps, 'open'>) {
  const [deleting, setDeleting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    setFailed(false)
    try {
      await deleteStation(station.id)
      // Schließt die Stationskarte und damit auch diesen Dialog
      onDeleted()
    } catch {
      setFailed(true)
      setDeleting(false)
    }
  }

  return (
    <>
      <DialogTitle>Station löschen?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          „{station.name ?? 'Reparaturstation'}“{station.address && ` (${station.address})`} wird
          mit allen Werkzeugangaben und Meldungen endgültig gelöscht. Das lässt sich nicht
          rückgängig machen.
        </DialogContentText>
        {failed && (
          <Alert severity="error" sx={{ mt: 2 }}>
            Das hat nicht geklappt. Prüf deine Internetverbindung und versuch es noch einmal.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ minHeight: 48 }}>
          Abbrechen
        </Button>
        <Button
          variant="contained"
          color="error"
          loading={deleting}
          onClick={handleDelete}
          sx={{ minHeight: 48 }}
        >
          Löschen
        </Button>
      </DialogActions>
    </>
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
