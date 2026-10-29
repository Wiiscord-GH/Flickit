import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Alert, Box, Button, CircularProgress, Container, TextField } from '@mui/material'
import AddLocationAltOutlinedIcon from '@mui/icons-material/AddLocationAltOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined'
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined'
import PageHeader from '../components/PageHeader'
import PasswordField from '../components/PasswordField'
import useAuth from '../hooks/useAuth'
import { bottomNavSpace } from '../layouts/bottomNav'
import {
  ROLE_LABELS,
  isAdmin,
  isSuperadmin,
  signIn,
  signInErrorMessage,
  signOut,
  type Profile,
} from '../lib/auth'

// Anmelden mit Name und Passwort; angemeldet zeigt die Seite das eigene Konto mit
// „Abmelden“. Ein Konto ist freiwillig, Karte und Anleitungen gehen auch ohne.
function LoginPage() {
  const auth = useAuth()

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', pb: bottomNavSpace }}>
      {auth.status === 'loading' && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      )}
      {auth.status === 'signedOut' && (
        <>
          <PageHeader
            title="Anmelden"
            subtitle="Für Karte und Anleitungen brauchst du kein Konto."
          />
          <FormContainer>
            <LoginForm />
          </FormContainer>
        </>
      )}
      {auth.status === 'signedIn' && (
        <>
          <PageHeader
            title={auth.profile?.username ?? 'Angemeldet'}
            subtitle={auth.profile ? `Angemeldet als ${ROLE_LABELS[auth.profile.role]}` : undefined}
          />
          <FormContainer>
            <AccountActions profile={auth.profile} />
          </FormContainer>
        </>
      )}
    </Box>
  )
}

// Links ausgerichtet wie die übrigen Seiten; auf dem Handy volle Breite, ab sm schmal,
// damit Felder und Button auf dem Desktop nicht über den ganzen Bildschirm gehen
function FormContainer({ children }: { children: ReactNode }) {
  return (
    <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, mt: 3 }}>
      <Box sx={{ maxWidth: { sm: 400 } }}>{children}</Box>
    </Container>
  )
}

function LoginForm() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await signIn(username, password)
      // Kein Zurücksetzen: Sobald AuthProvider das Profil hat, zeigt die Seite das Konto
    } catch (signInError) {
      setError(signInErrorMessage(signInError))
      setSubmitting(false)
    }
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <TextField
        label="Name"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        autoComplete="username"
        required
        fullWidth
        // Handy-Tastatur soll den Namen nicht großschreiben oder „korrigieren“
        slotProps={{ htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } }}
      />
      <PasswordField value={password} onChange={setPassword} autoComplete="current-password" />
      {error && <Alert severity="error">{error}</Alert>}
      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        loading={submitting}
        sx={{ minHeight: 48 }}
      >
        Anmelden
      </Button>
    </Box>
  )
}

function AccountActions({ profile }: { profile: Profile | null }) {
  const [signingOut, setSigningOut] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    setFailed(false)
    try {
      await signOut()
    } catch {
      setFailed(true)
      setSigningOut(false)
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {!profile && (
        <Alert severity="warning">Dein Profil konnte nicht geladen werden.</Alert>
      )}
      {failed && <Alert severity="error">Abmelden hat nicht geklappt. Versuch es noch einmal.</Alert>}
      {/* Admin-Seiten auf dem Handy; auf dem Desktop stehen sie in der Seitenleiste */}
      {isAdmin(profile) && (
        <Button
          component={Link}
          to="/meldungen"
          variant="outlined"
          size="large"
          fullWidth
          startIcon={<ReportProblemOutlinedIcon />}
          sx={{ minHeight: 48, display: { md: 'none' } }}
        >
          Meldungen bearbeiten
        </Button>
      )}
      {isAdmin(profile) && (
        <Button
          component={Link}
          to="/station-anlegen"
          variant="outlined"
          size="large"
          fullWidth
          startIcon={<AddLocationAltOutlinedIcon />}
          sx={{ minHeight: 48, display: { md: 'none' } }}
        >
          Station anlegen
        </Button>
      )}
      {isSuperadmin(profile) && (
        <Button
          component={Link}
          to="/konto-anlegen"
          variant="outlined"
          size="large"
          fullWidth
          startIcon={<PersonAddOutlinedIcon />}
          sx={{ minHeight: 48, display: { md: 'none' } }}
        >
          Konto anlegen
        </Button>
      )}
      <Button
        variant="outlined"
        size="large"
        fullWidth
        startIcon={<LogoutIcon />}
        loading={signingOut}
        onClick={handleSignOut}
        sx={{ minHeight: 48 }}
      >
        Abmelden
      </Button>
    </Box>
  )
}

export default LoginPage
