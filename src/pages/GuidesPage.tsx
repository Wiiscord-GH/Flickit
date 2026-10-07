import { Box, Container, Typography } from '@mui/material'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import EmptyState from '../components/EmptyState'
import { bottomNavSpace } from '../layouts/bottomNav'

function GuidesPage() {
  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', pb: bottomNavSpace }}>
      <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, pt: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          Anleitungen
        </Typography>
      </Container>
      {/* Hinweis mittig in der gesamten freien Fläche */}
      <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <EmptyState
          icon={<MenuBookOutlinedIcon />}
          title="Noch keine Anleitungen"
          text="Hier findest du bald Schritt-für-Schritt-Anleitungen für einfache Reparaturen."
        />
      </Box>
    </Box>
  )
}

export default GuidesPage
