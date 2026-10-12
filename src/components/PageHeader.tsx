import { Container, IconButton, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { useLocation, useNavigate } from 'react-router'

type PageHeaderProps = {
  title?: string // fehlt, solange der Inhalt noch lädt
  subtitle?: string
  // Mit Angabe gibt es einen Zurück-Pfeil; backTo ist sein Ziel, wenn die Seite direkt
  // geöffnet wurde (Link, neu geladen) und es in der App kein „Zurück“ gibt
  backTo?: string
}

// Kopf einer Seite mit Titel, optional Untertitel und Zurück-Pfeil
function PageHeader({ title, subtitle, backTo }: PageHeaderProps) {
  const navigate = useNavigate()
  const location = useLocation()

  // Wie die Zurück-Taste, damit man dort landet, wo man herkam – eine Anleitung kann
  // über mehrere Menüeinträge erreichbar sein
  function goBack(fallback: string) {
    if (location.key !== 'default') navigate(-1)
    else navigate(fallback, { replace: true })
  }

  return (
    <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, pt: backTo ? 1 : 3 }}>
      {backTo && (
        <IconButton
          aria-label="Zurück"
          edge="start"
          onClick={() => goBack(backTo)}
          sx={{ width: 48, height: 48, mb: 0.5 }}
        >
          <ArrowBackIcon />
        </IconButton>
      )}
      {title && (
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
      )}
      {subtitle && (
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}
    </Container>
  )
}

export default PageHeader
