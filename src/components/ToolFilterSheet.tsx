import { useState } from 'react'
import {
  Box,
  Button,
  Checkbox,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material'
import type { Station, Tool } from '../lib/stations'
import { matchesToolFilter } from '../lib/toolFilter'

type ToolFilterSheetProps = {
  open: boolean
  tools: Tool[]
  stations: Station[]
  selectedToolIds: number[]
  onApply: (toolIds: number[]) => void
  onClose: () => void
}

// Werkzeugauswahl für die Karte, fährt von unten herein (Daumenreichweite)
function ToolFilterSheet({ open, onClose, ...formProps }: ToolFilterSheetProps) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            maxHeight: '85dvh',
            maxWidth: { md: 480 },
            mx: { md: 'auto' },
            borderRadius: '24px 24px 0 0',
          },
        },
      }}
    >
      {/* Der Drawer legt den Inhalt bei jedem Öffnen neu an – die Auswahl startet
          also immer beim aktuell aktiven Filter */}
      <ToolFilterForm {...formProps} />
    </Drawer>
  )
}

function ToolFilterForm({
  tools,
  stations,
  selectedToolIds,
  onApply,
}: Omit<ToolFilterSheetProps, 'open' | 'onClose'>) {
  // Auswahl im Blatt; auf der Karte gilt sie erst nach „… anzeigen“
  const [draft, setDraft] = useState(selectedToolIds)
  const matchCount = stations.filter((station) => matchesToolFilter(station, draft)).length

  function toggle(toolId: number) {
    setDraft((ids) => (ids.includes(toolId) ? ids.filter((id) => id !== toolId) : [...ids, toolId]))
  }

  return (
    <>
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1 }}>
        <Typography variant="h6" component="h2">
          Welches Werkzeug brauchst du?
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Die Karte zeigt nur verfügbare Stationen, an denen alle gewählten Werkzeuge
          funktionieren.
        </Typography>
      </Box>

      <List sx={{ overflowY: 'auto', minHeight: 0 }}>
        {tools.map((tool) => {
          const count = stations.filter((station) => matchesToolFilter(station, [tool.id])).length
          const labelId = `werkzeug-${tool.id}`
          return (
            <ListItemButton key={tool.id} onClick={() => toggle(tool.id)} sx={{ px: 2.5, py: 0.5 }}>
              <ListItemIcon>
                <Checkbox
                  edge="start"
                  checked={draft.includes(tool.id)}
                  tabIndex={-1}
                  disableRipple
                  slotProps={{ input: { 'aria-labelledby': labelId } }}
                />
              </ListItemIcon>
              <ListItemText
                id={labelId}
                sx={{ my: 0 }}
                primary={tool.name}
                secondary={count > 0 ? stationCount(count) : 'Noch keine Station bekannt'}
              />
            </ListItemButton>
          )
        })}
      </List>

      <Box
        sx={{
          display: 'flex',
          gap: 1,
          px: 2.5,
          pt: 1.5,
          pb: 'max(16px, env(safe-area-inset-bottom))',
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Button
          size="large"
          disabled={draft.length === 0}
          onClick={() => setDraft([])}
          sx={{ minHeight: 48 }}
        >
          Zurücksetzen
        </Button>
        <Button
          variant="contained"
          size="large"
          disabled={matchCount === 0}
          onClick={() => onApply(draft)}
          sx={{ flex: 1, minHeight: 48 }}
        >
          {matchCount > 0 ? `${stationCount(matchCount)} anzeigen` : 'Keine passende Station'}
        </Button>
      </Box>
    </>
  )
}

function stationCount(count: number) {
  return count === 1 ? '1 Station' : `${count} Stationen`
}

export default ToolFilterSheet
