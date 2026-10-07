import { Box, Paper } from '@mui/material'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import EmptyState from '../components/EmptyState'

// Platzhalter, bis eine Kartenbibliothek eingebunden ist
function MapPage() {
  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        // Dezentes Raster als Karten-Andeutung
        backgroundImage:
          'linear-gradient(var(--mui-palette-divider) 1px, transparent 1px), linear-gradient(90deg, var(--mui-palette-divider) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      <Paper elevation={2}>
        <EmptyState
          icon={<MapOutlinedIcon />}
          title="Kartenansicht"
          text="Hier erscheinen bald die Reparaturstationen in deiner Nähe."
        />
      </Paper>
    </Box>
  )
}

export default MapPage
