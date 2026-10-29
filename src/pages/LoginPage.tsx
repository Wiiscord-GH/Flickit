import { useState, type FormEvent, type ReactNode } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material'
import LogoutIcon from '@mui/icons-material/Logout'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import PageHeader from '../components/PageHeader'
import useAuth from '../hooks/useAuth'
import { bottomNavSpace } from '../layouts/bottomNav'
import { ROLE_LABELS, signIn, signInErrorMessage, signOut, type Profile } from '../lib/auth'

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
  const [showPassword, setShowPassword] = useState(false)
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
      <TextField
        label="Passwort"
        type={showPassword ? 'text' : 'password'}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
        required
        fullWidth
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label={showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                  edge="end"
                  onClick={() => setShowPassword((shown) => !shown)}
                  sx={{ width: 48, height: 48 }}
                >
                  {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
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
      <Typography variant="body2" color="text.secondary">
        Noch kein Konto? Konten legt ein Superadmin an.
      </Typography>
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
