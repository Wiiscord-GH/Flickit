import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'

type EmptyStateProps = {
  icon: ReactNode
  title: string
  text: string
}

// Hinweis für Bereiche, die noch keinen Inhalt haben
function EmptyState({ icon, title, text }: EmptyStateProps) {
  return (
    <Box sx={{ textAlign: 'center', px: 3, py: 4, maxWidth: 360 }}>
      <Box
        sx={{
          display: 'inline-flex',
          p: 2,
          mb: 2,
          borderRadius: '50%',
          bgcolor: 'action.selected',
          color: 'primary.main',
          '& .MuiSvgIcon-root': { fontSize: 40 },
        }}
      >
        {icon}
      </Box>
      <Typography variant="h6" component="h2" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary">{text}</Typography>
    </Box>
  )
}

export default EmptyState
