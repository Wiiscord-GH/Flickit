import { Button, Container, Stack, Typography } from '@mui/material'
import { Link } from 'react-router'
import { bottomNavSpace } from '../layouts/bottomNav'

function NotFoundPage() {
  return (
    <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, py: 3, mb: bottomNavSpace }}>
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
    </Container>
  )
}

export default NotFoundPage
