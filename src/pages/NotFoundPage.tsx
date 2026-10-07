import { Button, Stack, Typography } from '@mui/material'
import { Link } from 'react-router'

function NotFoundPage() {
  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="h4" component="h1">
        Seite nicht gefunden
      </Typography>
      <Typography color="text.secondary">
        Die aufgerufene Seite existiert nicht.
      </Typography>
      <Button variant="contained" component={Link} to="/">
        Zur Startseite
      </Button>
    </Stack>
  )
}

export default NotFoundPage
