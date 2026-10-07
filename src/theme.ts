import { createTheme } from '@mui/material'

// Hell/Dunkel folgt automatisch der Systemeinstellung des Geräts
export const theme = createTheme({
  cssVariables: true,
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#14804a' },
        background: { default: '#f5f7f6' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#4ade80' },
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
