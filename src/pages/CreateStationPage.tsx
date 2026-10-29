import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  FormControlLabel,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material'
import type { Theme } from '@mui/material'
import AddLocationAltOutlinedIcon from '@mui/icons-material/AddLocationAltOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import type { LatLngTuple } from 'leaflet'
import EmptyState from '../components/EmptyState'
import LocationPicker from '../components/LocationPicker'
import PageHeader from '../components/PageHeader'
import useAuth from '../hooks/useAuth'
import { bottomNavSpace } from '../layouts/bottomNav'
import { isAdmin } from '../lib/auth'
import { createStation, fetchTools, type Tool } from '../lib/stations'

// Neue Reparaturstation anlegen, nur für Admins und Superadmins. Auf dem Desktop in der
// Seitenleiste, auf dem Handy über die Kontoseite erreichbar (darum nur dort der
// Zurück-Pfeil).
function CreateStationPage() {
  const auth = useAuth()
  const allowed = auth.status === 'signedIn' && isAdmin(auth.profile)
  const desktop = useMediaQuery((theme: Theme) => theme.breakpoints.up('md'), { noSsr: true })

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', pb: bottomNavSpace }}>
      <PageHeader title="Station anlegen" backTo={desktop ? undefined : '/anmelden'} />
      {auth.status === 'loading' && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      )}
      {auth.status !== 'loading' && !allowed && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmptyState
            icon={<LockOutlinedIcon />}
            title="Nur für Admins"
            text="Stationen anlegen dürfen nur Admins und Superadmins."
          />
        </Box>
      )}
      {allowed && (
        // Auf dem Handy volle Breite; ab sm etwas breiter als die übrigen Formulare,
        // damit die Karte zum Wählen des Standorts groß genug ist
        <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, mt: 3 }}>
          <Box sx={{ maxWidth: { sm: 560 } }}>
            <CreateStationForm />
          </Box>
        </Container>
      )}
    </Box>
  )
}

function CreateStationForm() {
  const [position, setPosition] = useState<LatLngTuple | null>(null)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [operator, setOperator] = useState('')
  const [toolIds, setToolIds] = useState<number[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Name der zuletzt angelegten Station für die Erfolgsmeldung
  const [created, setCreated] = useState<string | null>(null)
  const { tools, failed: toolsFailed } = useToolCatalogue()

  function toggleTool(toolId: number) {
    setToolIds((ids) => (ids.includes(toolId) ? ids.filter((id) => id !== toolId) : [...ids, toolId]))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setCreated(null)
    setError(null)
    if (!position) {
      setError('Wähle zuerst den Standort der Station.')
      return
    }

    setSending(true)
    try {
      await createStation({ lat: position[0], lng: position[1], name, address, operator, toolIds })
      setCreated(name.trim() || 'Reparaturstation')
      // Formular leeren für die nächste Station
      setPosition(null)
      setName('')
      setAddress('')
      setOperator('')
      setToolIds([])
      setSubmitted(false)
    } catch {
      setError(
        'Die Station konnte nicht angelegt werden. Prüf deine Internetverbindung und versuch es noch einmal.',
      )
    }
    setSending(false)
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <Box>
        <Typography sx={{ fontWeight: 500, mb: 1 }}>Standort</Typography>
        <LocationPicker value={position} onChange={setPosition} error={submitted && !position} />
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
        helperText="z. B. Achweg, 6923 Lauterach"
      />
      <TextField
        label="Betreiber"
        value={operator}
        onChange={(event) => setOperator(event.target.value)}
        fullWidth
        helperText="z. B. ÖAMTC oder Gemeinde Lauterach"
      />

      <Box>
        <Typography id="tools-label" sx={{ fontWeight: 500 }}>
          Werkzeuge vor Ort
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Nur anhaken, was da ist und funktioniert. Alles andere gilt als unbekannt.
        </Typography>
        {!tools && !toolsFailed && <CircularProgress size={24} sx={{ mt: 1 }} />}
        {toolsFailed && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            Die Werkzeugliste konnte nicht geladen werden. Die Station lässt sich trotzdem
            anlegen, ihre Werkzeuge bleiben dann unbekannt.
          </Alert>
        )}
        {tools && (
          // Auf dem Handy eine Spalte, ab sm zwei
          <Box
            role="group"
            aria-labelledby="tools-label"
            sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, mt: 0.5 }}
          >
            {tools.map((tool) => (
              <FormControlLabel
                key={tool.id}
                control={
                  <Checkbox checked={toolIds.includes(tool.id)} onChange={() => toggleTool(tool.id)} />
                }
                label={tool.name}
                sx={{ minHeight: 48, mr: 0 }}
              />
            ))}
          </Box>
        )}
      </Box>

      {/* Meldungen direkt über dem Button, weil man auf dem Handy dort gerade ist */}
      {error && <Alert severity="error">{error}</Alert>}
      {created && (
        <Alert
          severity="success"
          action={
            <Button color="inherit" component={Link} to="/" sx={{ minHeight: 48 }}>
              Zur Karte
            </Button>
          }
        >
          „{created}“ ist angelegt und auf der Karte zu sehen.
        </Alert>
      )}
      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        startIcon={<AddLocationAltOutlinedIcon />}
        loading={sending}
        sx={{ minHeight: 48 }}
      >
        Station anlegen
      </Button>
    </Box>
  )
}

// Werkzeugkatalog für die Häkchen, einmal beim Öffnen geladen
function useToolCatalogue() {
  const [tools, setTools] = useState<Tool[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Antwort verwerfen, wenn die Seite inzwischen verlassen wurde
    let ignore = false
    fetchTools()
      .then((result) => {
        if (!ignore) setTools(result)
      })
      .catch(() => {
        if (!ignore) setFailed(true)
      })
    return () => {
      ignore = true
    }
  }, [])

  return { tools, failed }
}

export default CreateStationPage
