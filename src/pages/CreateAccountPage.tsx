import { useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  FormControlLabel,
  Radio,
  RadioGroup,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material'
import type { Theme } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import PasswordField from '../components/PasswordField'
import useAuth from '../hooks/useAuth'
import { bottomNavSpace } from '../layouts/bottomNav'
import {
  MIN_PASSWORD_LENGTH,
  ROLE_LABELS,
  USERNAME_PATTERN,
  createAccount,
  createAccountErrorMessage,
  isSuperadmin,
  type UserRole,
} from '../lib/auth'

// Auswahl der Rolle, von wenig zu viel Rechten
const ROLE_ORDER: UserRole[] = ['user', 'admin', 'superadmin']

// Neues Konto anlegen, nur für Superadmins. Auf dem Desktop in der Seitenleiste, auf
// dem Handy über die Kontoseite erreichbar (darum nur dort der Zurück-Pfeil).
function CreateAccountPage() {
  const auth = useAuth()
  const allowed = auth.status === 'signedIn' && isSuperadmin(auth.profile)
  const desktop = useMediaQuery((theme: Theme) => theme.breakpoints.up('md'), { noSsr: true })

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', pb: bottomNavSpace }}>
      <PageHeader title="Konto anlegen" backTo={desktop ? undefined : '/anmelden'} />
      {auth.status === 'loading' && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      )}
      {auth.status !== 'loading' && !allowed && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmptyState
            icon={<LockOutlinedIcon />}
            title="Nur für Superadmins"
            text="Konten anlegen dürfen nur Superadmins."
          />
        </Box>
      )}
      {allowed && (
        // Wie die Anmeldeseite: auf dem Handy volle Breite, ab sm schmal
        <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, mt: 3 }}>
          <Box sx={{ maxWidth: { sm: 400 } }}>
            <CreateAccountForm />
          </Box>
        </Container>
      )}
    </Box>
  )
}

function CreateAccountForm() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('user')
  // Regeln erst nach dem ersten Absenden als Fehler zeigen, nicht schon beim Tippen
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<{ username: string; role: UserRole } | null>(null)

  const normalizedUsername = username.trim().toLowerCase()
  const usernameInvalid = submitted && !USERNAME_PATTERN.test(normalizedUsername)
  const passwordInvalid = submitted && password.length < MIN_PASSWORD_LENGTH

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    setCreated(null)
    setError(null)
    if (!USERNAME_PATTERN.test(normalizedUsername) || password.length < MIN_PASSWORD_LENGTH) return

    setSending(true)
    try {
      await createAccount(normalizedUsername, password, role)
      setCreated({ username: normalizedUsername, role })
      // Formular leeren für das nächste Konto
      setUsername('')
      setPassword('')
      setRole('user')
      setSubmitted(false)
    } catch (createError) {
      setError(createAccountErrorMessage(createError))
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
      {created && (
        <Alert severity="success">
          Konto „{created.username}“ mit der Rolle {ROLE_LABELS[created.role]} angelegt. Die
          Anmeldung geht ab sofort mit Name und Passwort.
        </Alert>
      )}
      <TextField
        label="Name"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        autoComplete="off"
        required
        fullWidth
        error={usernameInvalid}
        // Die Regeln nur zeigen, wenn der Name nicht passt
        helperText={
          usernameInvalid
            ? '3–30 Zeichen: Kleinbuchstaben, Ziffern, Punkt, Unterstrich, Bindestrich'
            : undefined
        }
        // Handy-Tastatur soll den Namen nicht großschreiben oder „korrigieren“
        slotProps={{ htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } }}
      />
      <PasswordField
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        error={passwordInvalid}
        helperText={`Mindestens ${MIN_PASSWORD_LENGTH} Zeichen`}
      />

      <Box>
        <Typography id="role-label" sx={{ fontWeight: 500 }}>
          Rolle
        </Typography>
        <RadioGroup
          aria-labelledby="role-label"
          value={role}
          onChange={(event) => setRole(event.target.value as UserRole)}
        >
          {ROLE_ORDER.map((option) => (
            <FormControlLabel
              key={option}
              value={option}
              control={<Radio />}
              label={ROLE_LABELS[option]}
              sx={{ minHeight: 48, mr: 0 }}
            />
          ))}
        </RadioGroup>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        startIcon={<PersonAddOutlinedIcon />}
        loading={sending}
        sx={{ minHeight: 48 }}
      >
        Konto anlegen
      </Button>
    </Box>
  )
}

export default CreateAccountPage
