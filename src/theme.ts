import { createTheme } from '@mui/material'

// Hell/Dunkel folgt automatisch der Systemeinstellung des Geräts. warning ist gelb
// statt MUI-Orange, damit Stationen mit defektem Werkzeug auf der Karte gelb sind
// (grün – gelb – rot).
export const theme = createTheme({
  cssVariables: true,
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#14804a' },
        warning: { main: '#ffb300' },
        background: { default: '#f5f7f6' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#4ade80' },
        warning: { main: '#ffca28' },
      },
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
  },
})
