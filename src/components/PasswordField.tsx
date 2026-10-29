import { useState } from 'react'
import { IconButton, InputAdornment, TextField } from '@mui/material'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

type PasswordFieldProps = {
  value: string
  onChange: (value: string) => void
  // „current-password“ beim Anmelden, „new-password“ beim Anlegen eines Kontos
  autoComplete: 'current-password' | 'new-password'
  helperText?: string
  error?: boolean
}

// Passwortfeld mit Auge zum Anzeigen und Verbergen (Anmelden, Konto anlegen)
function PasswordField({ value, onChange, autoComplete, helperText, error }: PasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <TextField
      label="Passwort"
      type={showPassword ? 'text' : 'password'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      autoComplete={autoComplete}
      required
      fullWidth
      helperText={helperText}
      error={error}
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
  )
}

export default PasswordField
