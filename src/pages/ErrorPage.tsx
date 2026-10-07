import { Button, Container, Stack, Typography } from '@mui/material'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

function ErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unbekannter Fehler'

  return (
    <Container maxWidth="md" sx={{ py: 8 }}>
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="h4" component="h1">
          Etwas ist schiefgelaufen
        </Typography>
        <Typography color="text.secondary">{message}</Typography>
        <Button variant="contained" component={Link} to="/">
          Zur Startseite
        </Button>
      </Stack>
    </Container>
  )
}

export default ErrorPage
