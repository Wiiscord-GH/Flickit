import { Link, useParams } from 'react-router'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Typography,
} from '@mui/material'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import useGuide from '../hooks/useGuide'
import { bottomNavSpace } from '../layouts/bottomNav'
import { mapLinkForTools } from '../lib/toolFilter'

// Eine Reparaturanleitung: oben, was man braucht (mit Link auf die Karte, gefiltert auf
// das nötige Werkzeug), darunter die Schritte als nummerierte Liste
function GuidePage() {
  const { guideId } = useParams()
  const { guide, status, retry } = useGuide(Number(guideId))

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', pb: bottomNavSpace }}>
      <PageHeader title={guide?.title} backTo="/anleitungen" />

      {status === 'loading' && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      )}
      {status === 'error' && (
        <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, mt: 3 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={retry} sx={{ minHeight: 48 }}>
                Erneut versuchen
              </Button>
            }
          >
            Die Anleitung konnte nicht geladen werden.
          </Alert>
        </Container>
      )}
      {status === 'notFound' && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmptyState
            icon={<MenuBookOutlinedIcon />}
            title="Anleitung nicht gefunden"
            text="Diese Anleitung gibt es nicht mehr."
          />
        </Box>
      )}

      {status === 'ready' && guide && (
        <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, my: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 4 }}>
            <Typography variant="h6" component="h2">
              Das brauchst du
            </Typography>

            <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 1.5 }}>
              An der Station
            </Typography>
            {guide.tools.length > 0 ? (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                {guide.tools.map((tool) => (
                  <Chip
                    key={tool.id}
                    label={tool.name}
                    icon={<BuildOutlinedIcon />}
                    variant="outlined"
                  />
                ))}
              </Box>
            ) : (
              <Typography>Kein Werkzeug nötig</Typography>
            )}

            {guide.materials.length > 0 && (
              <>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2 }}>
                  Selbst mitbringen
                </Typography>
                <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 3 }}>
                  {guide.materials.map((material) => (
                    <Typography component="li" key={material}>
                      {material}
                    </Typography>
                  ))}
                </Box>
              </>
            )}

            {guide.tools.length > 0 && (
              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={<MapOutlinedIcon />}
                component={Link}
                to={mapLinkForTools(guide.tools.map((tool) => tool.id))}
                sx={{ mt: 2, minHeight: 48 }}
              >
                Passende Stationen finden
              </Button>
            )}
          </Paper>

          <Typography variant="h6" component="h2" sx={{ mt: 4, mb: 2 }}>
            Schritt für Schritt
          </Typography>
          <Box
            component="ol"
            sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 3 }}
          >
            {guide.steps.map((step, index) => (
              <Box component="li" key={step.position} sx={{ display: 'flex', gap: 2 }}>
                <Box sx={stepNumberStyles}>{index + 1}</Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
                    {step.title}
                  </Typography>
                  <Typography>{step.body}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Container>
      )}
    </Box>
  )
}

// Runde Nummer vor jedem Schritt
const stepNumberStyles = {
  flexShrink: 0,
  width: 32,
  height: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  bgcolor: 'primary.main',
  color: 'primary.contrastText',
  fontWeight: 700,
} as const

export default GuidePage
