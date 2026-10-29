import { useState, type ReactNode } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  List,
  ListItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
} from '@mui/material'
import type { Theme } from '@mui/material'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import DoneIcon from '@mui/icons-material/Done'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import useAuth from '../hooks/useAuth'
import useProblems from '../hooks/useProblems'
import { bottomNavSpace } from '../layouts/bottomNav'
import { isAdmin } from '../lib/auth'
import { reportKindLabel, resolveProblem, type Problem } from '../lib/reports'
import type { Station } from '../lib/stations'

// Für Admins und Superadmins: alle Stationen und Werkzeuge, die nicht funktionieren
// oder offene Meldungen haben, jeweils mit „Fehler behoben“. Auf dem Desktop eine
// Tabelle und in der Seitenleiste verlinkt, auf dem Handy eine Liste mit Einstieg über
// die Kontoseite (darum nur dort der Zurück-Pfeil).
function ReportsPage() {
  const auth = useAuth()
  const admin = auth.status === 'signedIn' && isAdmin(auth.profile)
  const desktop = useMediaQuery((theme: Theme) => theme.breakpoints.up('md'), { noSsr: true })

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', pb: bottomNavSpace }}>
      <PageHeader
        title="Meldungen"
        subtitle="Defekte Stationen und Werkzeuge"
        backTo={desktop ? undefined : '/anmelden'}
      />
      {auth.status === 'loading' && <Loading />}
      {auth.status !== 'loading' && !admin && (
        <Centered>
          <EmptyState
            icon={<LockOutlinedIcon />}
            title="Nur für Admins"
            text="Diese Seite sehen nur Admins und Superadmins."
          />
        </Centered>
      )}
      {admin && <ProblemOverview desktop={desktop} />}
    </Box>
  )
}

function ProblemOverview({ desktop }: { desktop: boolean }) {
  const { problems, status, retry, reload } = useProblems()
  // Wie beim Meldeformular: Das Problem bleibt beim Schließen gesetzt, damit der Dialog
  // beim Ausblenden nicht leer wird
  const [resolveOpen, setResolveOpen] = useState(false)
  const [resolveTarget, setResolveTarget] = useState<Problem | null>(null)

  function askResolve(problem: Problem) {
    setResolveTarget(problem)
    setResolveOpen(true)
  }

  if (status === 'loading') return <Loading />
  if (status === 'error') {
    return (
      <Container maxWidth="md" sx={{ mx: 0, px: { md: 4 }, mt: 3 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={retry} sx={{ minHeight: 48 }}>
              Erneut versuchen
            </Button>
          }
        >
          Meldungen konnten nicht geladen werden.
        </Alert>
      </Container>
    )
  }
  if (problems.length === 0) {
    return (
      <Centered>
        <EmptyState
          icon={<CheckCircleOutlinedIcon />}
          title="Alles in Ordnung"
          text="Keine Station und kein Werkzeug ist defekt, und es gibt keine offenen Meldungen."
        />
      </Centered>
    )
  }

  return (
    // Breiter als die übrigen Seiten, damit die Tabelle Platz hat
    <Container maxWidth="lg" sx={{ mx: 0, px: { md: 4 }, my: 3 }}>
      <Typography color="text.secondary" sx={{ mb: 1.5 }}>
        {problems.length === 1 ? '1 Problem' : `${problems.length} Probleme`}
      </Typography>
      <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden' }}>
        {desktop ? (
          <ProblemTable problems={problems} onResolve={askResolve} />
        ) : (
          <List disablePadding>
            {problems.map((problem, index) => (
              <ProblemRow
                key={problemKey(problem)}
                problem={problem}
                divider={index < problems.length - 1}
                onResolve={() => askResolve(problem)}
              />
            ))}
          </List>
        )}
      </Paper>

      {resolveTarget && (
        <ResolveDialog
          open={resolveOpen}
          problem={resolveTarget}
          onResolved={reload}
          onClose={() => setResolveOpen(false)}
        />
      )}
    </Container>
  )
}

// Desktop: eine Zeile pro Problem, Spalten für was, wo, Status und Meldungen
function ProblemTable({
  problems,
  onResolve,
}: {
  problems: Problem[]
  onResolve: (problem: Problem) => void
}) {
  return (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Was</TableCell>
            <TableCell>Station</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Offene Meldungen</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {problems.map((problem) => {
            const { station, tool, status, reports } = problem
            return (
              <TableRow
                key={problemKey(problem)}
                // Die letzte Zeile braucht keine Linie, der Rahmen schließt ab
                sx={{ verticalAlign: 'top', '&:last-child td': { borderBottom: 0 } }}
              >
                <TableCell sx={{ fontWeight: 600 }}>{tool?.name ?? 'Ganze Station'}</TableCell>
                <TableCell>
                  {station.name ?? 'Reparaturstation'}
                  {station.address && (
                    <Typography variant="body2" color="text.secondary">
                      {station.address}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <StatusChip status={status} />
                </TableCell>
                <TableCell>
                  {reports.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      Keine
                    </Typography>
                  )}
                  {reports.map((report) => (
                    <Box key={report.id} sx={{ '& + &': { mt: 1 } }}>
                      <Typography variant="body2">
                        {reportKindLabel(report.kind)}
                        {report.note && ` – „${report.note}“`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(report.createdAt)} · {report.reporter ?? 'anonym'}
                      </Typography>
                    </Box>
                  ))}
                </TableCell>
                <TableCell align="right">
                  <Button
                    variant="outlined"
                    startIcon={<DoneIcon />}
                    onClick={() => onResolve(problem)}
                    sx={{ minHeight: 48, whiteSpace: 'nowrap' }}
                  >
                    Fehler behoben
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

// Handy: eine Zeile pro Problem – was (Werkzeug oder ganze Station) und wo, aktueller
// Status, offene Meldungen und „Fehler behoben“. Der Button steht unter dem Text, ab sm
// rechts daneben.
function ProblemRow({
  problem: { station, tool, status, reports },
  divider,
  onResolve,
}: {
  problem: Problem
  divider: boolean
  onResolve: () => void
}) {
  return (
    <ListItem
      divider={divider}
      sx={{
        py: 1.5,
        gap: 1.5,
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1 }}>
          <Typography sx={{ fontWeight: 600 }}>{tool?.name ?? 'Ganze Station'}</Typography>
          <StatusChip status={status} />
        </Box>
        <Typography variant="body2" color="text.secondary">
          {stationLabel(station)}
        </Typography>
        {reports.map((report) => (
          <Typography key={report.id} variant="body2" sx={{ mt: 0.5 }}>
            {reportKindLabel(report.kind)}
            {report.note && ` – „${report.note}“`}
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {` · ${formatDateTime(report.createdAt)} · ${report.reporter ?? 'anonym'}`}
            </Box>
          </Typography>
        ))}
      </Box>
      <Button
        variant="outlined"
        startIcon={<DoneIcon />}
        onClick={onResolve}
        sx={{ minHeight: 48, flexShrink: 0 }}
      >
        Fehler behoben
      </Button>
    </ListItem>
  )
}

// Aktueller Status: grün = funktioniert (nur Meldungen offen), rot = nicht verfügbar,
// fehlt oder defekt
function StatusChip({ status }: { status: Problem['status'] }) {
  if (status === null) return <Chip label="Status unbekannt" size="small" variant="outlined" />
  const working = status === 'verfügbar' || status === 'vorhanden'
  return (
    <Chip label={status} color={working ? 'success' : 'error'} size="small" variant="outlined" />
  )
}

type ResolveDialogProps = {
  open: boolean
  problem: Problem
  onResolved: () => void
  onClose: () => void
}

// Rückfrage vor „Fehler behoben“: zeigt, was sich dadurch ändert
function ResolveDialog({ open, onClose, ...contentProps }: ResolveDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {/* Der Dialog legt den Inhalt bei jedem Öffnen neu an, eine alte Fehlermeldung
          ist dann weg */}
      <ResolveDialogContent {...contentProps} onClose={onClose} />
    </Dialog>
  )
}

function ResolveDialogContent({
  problem: { station, tool, reports },
  onResolved,
  onClose,
}: Omit<ResolveDialogProps, 'open'>) {
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const count = reports.length

  async function handleResolve() {
    setSending(true)
    setFailed(false)
    try {
      await resolveProblem(station.id, tool?.id ?? null)
      onResolved()
      onClose()
    } catch {
      setFailed(true)
      setSending(false)
    }
  }

  return (
    <>
      <DialogTitle>Fehler behoben?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {tool
            ? `„${tool.name}“ an ${stationLabel(station)} wird als vorhanden angezeigt.`
            : `${stationLabel(station)} wird als verfügbar angezeigt.`}
          {count === 1 && ' Die Meldung wird als erledigt markiert.'}
          {count > 1 && ` Die ${count} Meldungen werden als erledigt markiert.`}
        </DialogContentText>
        {failed && (
          <Alert severity="error" sx={{ mt: 2 }}>
            Das hat nicht geklappt. Prüf deine Internetverbindung und versuch es noch einmal.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ minHeight: 48 }}>
          Abbrechen
        </Button>
        <Button variant="contained" loading={sending} onClick={handleResolve} sx={{ minHeight: 48 }}>
          Fehler behoben
        </Button>
      </DialogActions>
    </>
  )
}

function Loading() {
  return (
    <Centered>
      <CircularProgress />
    </Centered>
  )
}

// Leere Zustände in der Mitte des ganzen restlichen Bereichs
function Centered({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </Box>
  )
}

function problemKey(problem: Problem) {
  return `${problem.station.id}-${problem.tool?.id ?? 'station'}`
}

// „Reparaturstation, Marktstraße 1“
function stationLabel(station: Station) {
  return [station.name ?? 'Reparaturstation', station.address].filter(Boolean).join(', ')
}

// „29.10.2026, 15:34“
function formatDateTime(date: string) {
  return new Date(date).toLocaleString('de-AT', { dateStyle: 'medium', timeStyle: 'short' })
}

export default ReportsPage
