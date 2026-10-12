import { Link, useParams } from 'react-router'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  List,
  ListItemButton,
  ListItemText,
  Paper,
} from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import useGuideMenu from '../hooks/useGuideMenu'
import { bottomNavSpace } from '../layouts/bottomNav'
import { menuEntryLink } from '../lib/guides'

// Menü zum Eingrenzen des Problems. /anleitungen zeigt die oberste Ebene,
// /anleitungen/thema/:entryId die Einträge unter einem Menüeintrag (beliebig tief).
function GuidesPage() {
  const { entryId } = useParams()
  const { entries, status, retry } = useGuideMenu()

  const parentId = entryId === undefined ? null : Number(entryId)
  const isTopLevel = parentId === null
  const parent = entries.find((entry) => entry.id === parentId)
  const children = entries.filter((entry) => entry.parentId === parentId)
  // Ziel des Zurück-Pfeils, wenn die Seite direkt geöffnet wurde: die Ebene darüber
  const backTo =
    parent && parent.parentId !== null ? `/anleitungen/thema/${parent.parentId}` : '/anleitungen'

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', pb: bottomNavSpace }}>
      <PageHeader
        title={isTopLevel ? 'Anleitungen' : parent?.title}
        subtitle={isTopLevel ? 'Was ist kaputt?' : parent && 'Was genau ist los?'}
        backTo={isTopLevel ? undefined : backTo}
      />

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
            Anleitungen konnten nicht geladen werden.
          </Alert>
        </Container>
      )}

      {status === 'ready' && children.length > 0 && (
        <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, my: 3 }}>
          <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden' }}>
            <List disablePadding>
              {children.map((entry, index) => (
                <ListItemButton
                  key={entry.id}
                  component={Link}
                  to={menuEntryLink(entry)}
                  divider={index < children.length - 1}
                  sx={{ minHeight: 56 }}
                >
                  <ListItemText primary={entry.title} />
                  <ChevronRightIcon color="action" />
                </ListItemButton>
              ))}
            </List>
          </Paper>
        </Container>
      )}
      {status === 'ready' && children.length === 0 && (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isTopLevel || parent ? (
            <EmptyState
              icon={<MenuBookOutlinedIcon />}
              title="Noch keine Anleitungen"
              text="Hier findest du bald Schritt-für-Schritt-Anleitungen für einfache Reparaturen."
            />
          ) : (
            <EmptyState
              icon={<MenuBookOutlinedIcon />}
              title="Nicht gefunden"
              text="Diesen Bereich gibt es nicht mehr."
            />
          )}
        </Box>
      )}
    </Box>
  )
}

export default GuidesPage
