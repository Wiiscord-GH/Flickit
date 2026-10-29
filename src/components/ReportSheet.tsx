import { useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Drawer,
  FormControlLabel,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import useAuth from '../hooks/useAuth'
import {
  MAX_NOTE_LENGTH,
  STATION_REPORT_OPTIONS,
  TOOL_REPORT_OPTIONS,
  sendReport,
  type ReportKind,
} from '../lib/reports'
import type { Station, Tool } from '../lib/stations'

type ReportSheetProps = {
  open: boolean
  station: Station
  tool: Tool | null // null = Problem mit der ganzen Station
  onSent: () => void
  onClose: () => void
}

// Formular „Problem melden“ für eine Station oder ein Werkzeug, fährt wie der
// Werkzeugfilter von unten herein. Geht mit und ohne Anmeldung.
function ReportSheet({ open, onClose, ...formProps }: ReportSheetProps) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            maxHeight: '85dvh',
            maxWidth: { md: 480 },
            mx: { md: 'auto' },
            borderRadius: '24px 24px 0 0',
          },
        },
      }}
    >
      {/* Der Drawer legt den Inhalt bei jedem Öffnen neu an – das Formular ist also
          jedes Mal leer */}
      <ReportForm {...formProps} onClose={onClose} />
    </Drawer>
  )
}

function ReportForm({ station, tool, onSent, onClose }: Omit<ReportSheetProps, 'open'>) {
  const auth = useAuth()
  const [kind, setKind] = useState<ReportKind | null>(null)
  const [note, setNote] = useState('')
  const [status, setStatus] = useState<'editing' | 'sending' | 'sent' | 'error'>('editing')

  const options = tool ? TOOL_REPORT_OPTIONS : STATION_REPORT_OPTIONS
  // Nur Meldungen mit Konto ändern den Status sofort (siehe Migration create_reports)
  const signedIn = auth.status === 'signedIn'
  const noteRequired = kind === 'sonstiges'
  const stationName = station.name ?? 'Reparaturstation'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!kind) return
    setStatus('sending')
    try {
      await sendReport({ stationId: station.id, toolId: tool?.id ?? null, kind, note })
      setStatus('sent')
      onSent()
    } catch {
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <Box sx={{ px: 2.5, pt: 3, pb: 'max(16px, env(safe-area-inset-bottom))', textAlign: 'center' }}>
        <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 48 }} />
        <Typography variant="h6" component="h2" sx={{ mt: 1 }}>
          Danke für deine Meldung!
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          {signedIn ? 'Die Karte zeigt das Problem jetzt für alle.' : 'Deine Meldung ist gespeichert.'}
        </Typography>
        <Button
          variant="contained"
          size="large"
          fullWidth
          onClick={onClose}
          sx={{ mt: 3, minHeight: 48 }}
        >
          Fertig
        </Button>
      </Box>
    )
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <Box sx={{ overflowY: 'auto', px: 2.5, pt: 2.5, pb: 2 }}>
        <Typography variant="h6" component="h2">
          {tool ? `Problem mit „${tool.name}“` : 'Problem mit der Station'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {[stationName, station.address].filter(Boolean).join(', ')}
        </Typography>

        <Typography id="report-kind-label" sx={{ mt: 2, fontWeight: 500 }}>
          Was stimmt nicht?
        </Typography>
        <RadioGroup
          aria-labelledby="report-kind-label"
          value={kind ?? ''}
          onChange={(event) => setKind(event.target.value as ReportKind)}
        >
          {options.map((option) => (
            <FormControlLabel
              key={option.kind}
              value={option.kind}
              control={<Radio />}
              disableTypography
              label={
                <Box component="span" sx={{ display: 'flex', flexDirection: 'column', py: 0.5 }}>
                  <Typography component="span">{option.label}</Typography>
                  <Typography component="span" variant="body2" color="text.secondary">
                    {option.hint}
                  </Typography>
                </Box>
              }
              sx={{ minHeight: 48, mr: 0 }}
            />
          ))}
        </RadioGroup>

        <TextField
          label={noteRequired ? 'Beschreibung' : 'Beschreibung (optional)'}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          required={noteRequired}
          multiline
          minRows={2}
          fullWidth
          slotProps={{ htmlInput: { maxLength: MAX_NOTE_LENGTH } }}
          sx={{ mt: 2 }}
        />

        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {signedIn
            ? `Du meldest als ${auth.profile?.username ?? 'angemeldeter Nutzer'}. Die Karte zeigt das Problem sofort für alle.`
            : 'Du meldest anonym, ohne Konto. Auf der Karte erscheint das Problem erst, wenn es jemand mit Konto meldet.'}
        </Typography>
        {status === 'error' && (
          <Alert severity="error" sx={{ mt: 2 }}>
            Die Meldung konnte nicht gesendet werden. Prüf deine Internetverbindung und versuch
            es noch einmal.
          </Alert>
        )}
      </Box>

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
          disabled={!kind || (noteRequired && note.trim() === '')}
          loading={status === 'sending'}
          sx={{ flex: 1, minHeight: 48 }}
        >
          Meldung senden
        </Button>
      </Box>
    </Box>
  )
}

export default ReportSheet
