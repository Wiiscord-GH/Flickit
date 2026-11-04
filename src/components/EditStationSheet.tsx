import { useState, type FormEvent } from 'react'
import { Alert, Box, Button, Drawer, MenuItem, TextField, Typography } from '@mui/material'
import type { LatLngTuple } from 'leaflet'
import {
  updateStation,
  type Station,
  type StationStatus,
  type Tool,
  type ToolStatus,
} from '../lib/stations'
import LocationPicker from './LocationPicker'

// „unbekannt“ gibt es nur im Formular: In der Datenbank hat das Werkzeug dann keine Zeile
type ToolChoice = ToolStatus | 'unbekannt'

const TOOL_CHOICES: { value: ToolChoice; label: string }[] = [
  { value: 'vorhanden', label: 'Vorhanden' },
  { value: 'fehlt', label: 'Fehlt' },
  { value: 'defekt', label: 'Defekt' },
  { value: 'unbekannt', label: 'Unbekannt' },
]

type EditStationSheetProps = {
  open: boolean
  station: Station
  tools: Tool[] // ganzer Werkzeugkatalog, auch Werkzeuge ohne bekannten Status
  onSaved: () => void
  onClose: () => void
}

// Formular „Station bearbeiten“ (nur Admins und Superadmins), fährt wie das
// Meldeformular von unten herein. Ab md etwas breiter, damit die Karte groß genug ist.
function EditStationSheet({ open, onClose, ...formProps }: EditStationSheetProps) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            maxHeight: '85dvh',
            maxWidth: { md: 560 },
            mx: { md: 'auto' },
            borderRadius: '24px 24px 0 0',
          },
        },
      }}
    >
      {/* Der Drawer legt den Inhalt bei jedem Öffnen neu an – das Formular zeigt also
          immer den aktuellen Stand der Station */}
      <EditStationForm {...formProps} onClose={onClose} />
    </Drawer>
  )
}

function EditStationForm({ station, tools, onSaved, onClose }: Omit<EditStationSheetProps, 'open'>) {
  const [position, setPosition] = useState<LatLngTuple>([station.lat, station.lng])
  const [name, setName] = useState(station.name ?? '')
  const [address, setAddress] = useState(station.address ?? '')
  const [operator, setOperator] = useState(station.operator ?? '')
  const [status, setStatus] = useState<StationStatus>(station.status)
  // Status je Werkzeug-id, für jedes Werkzeug aus dem Katalog
  const [toolChoices, setToolChoices] = useState<Record<number, ToolChoice>>(() =>
    Object.fromEntries(
      tools.map((tool) => [
        tool.id,
        station.tools.find((stationTool) => stationTool.id === tool.id)?.status ?? 'unbekannt',
      ]),
    ),
  )
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFailed(false)
    try {
      await updateStation(station.id, {
        lat: position[0],
        lng: position[1],
        name,
        address,
        operator,
        status,
        // Unbekannte Werkzeuge weglassen, die Datenbank löscht dann ihre Zeile
        tools: tools.flatMap((tool) => {
          const choice = toolChoices[tool.id]
          return choice === 'unbekannt' ? [] : [{ id: tool.id, status: choice }]
        }),
      })
      // Schließt das Formular; die Karte lädt die Stationen neu
      onSaved()
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <Box
        sx={{ overflowY: 'auto', px: 2.5, pt: 2.5, pb: 2, display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Box>
          <Typography variant="h6" component="h2">
            Station bearbeiten
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {[station.name ?? 'Reparaturstation', station.address].filter(Boolean).join(', ')}
          </Typography>
        </Box>

        <Box>
          <Typography sx={{ fontWeight: 500, mb: 1 }}>Standort</Typography>
          <LocationPicker value={position} onChange={setPosition} />
        </Box>

        <TextField
          label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          fullWidth
          helperText="Optional. Ohne Namen heißt sie „Reparaturstation“."
        />
        <TextField
          label="Adresse"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          autoComplete="off"
          fullWidth
        />
        <TextField
          label="Betreiber"
          value={operator}
          onChange={(event) => setOperator(event.target.value)}
          fullWidth
        />
        <TextField
          select
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value as StationStatus)}
          fullWidth
          helperText="„Nicht verfügbar“ z. B. bei Baustelle oder Wintersperre"
        >
          <MenuItem value="verfügbar">Verfügbar</MenuItem>
          <MenuItem value="nicht verfügbar">Nicht verfügbar</MenuItem>
        </TextField>

        <Box>
          <Typography id="edit-tools-label" sx={{ fontWeight: 500 }}>
            Werkzeuge
          </Typography>
          <Typography variant="body2" color="text.secondary">
            „Unbekannt“, wenn niemand weiß, ob das Werkzeug da ist.
          </Typography>
          {/* Auf dem Handy eine Spalte, ab sm zwei */}
          <Box
            role="group"
            aria-labelledby="edit-tools-label"
            sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 2 }}
          >
            {tools.map((tool) => (
              <TextField
                key={tool.id}
                select
                label={tool.name}
                value={toolChoices[tool.id]}
                onChange={(event) =>
                  setToolChoices((choices) => ({
                    ...choices,
                    [tool.id]: event.target.value as ToolChoice,
                  }))
                }
                fullWidth
              >
                {TOOL_CHOICES.map((choice) => (
                  <MenuItem key={choice.value} value={choice.value}>
                    {choice.label}
                  </MenuItem>
                ))}
              </TextField>
            ))}
          </Box>
        </Box>

        {failed && (
          <Alert severity="error">
            Die Änderungen konnten nicht gespeichert werden. Prüf deine Internetverbindung und
            versuch es noch einmal.
          </Alert>
        )}
      </Box>

      {/* Buttons bleiben unten in Daumenreichweite, der Inhalt darüber scrollt */}
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          px: 2.5,
          pt: 1.5,
          pb: 'max(16px, env(safe-area-inset-bottom))',
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Button size="large" onClick={onClose} sx={{ minHeight: 48 }}>
          Abbrechen
        </Button>
        <Button
          type="submit"
          variant="contained"
          size="large"
          loading={saving}
          sx={{ flex: 1, minHeight: 48 }}
        >
          Speichern
        </Button>
      </Box>
    </Box>
  )
}

export default EditStationSheet
