import { useLocation, Link, Outlet } from 'react-router'
import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Toolbar,
  Typography,
} from '@mui/material'
import AccountCircleIcon from '@mui/icons-material/AccountCircle'
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined'
import AddLocationAltIcon from '@mui/icons-material/AddLocationAlt'
import AddLocationAltOutlinedIcon from '@mui/icons-material/AddLocationAltOutlined'
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike'
import MapIcon from '@mui/icons-material/Map'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined'
import ReportProblemIcon from '@mui/icons-material/ReportProblem'
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined'
import useAuth from '../hooks/useAuth'
import { isAdmin, isSuperadmin } from '../lib/auth'
import { BOTTOM_NAV_HEIGHT, BOTTOM_NAV_MARGIN, BOTTOM_NAV_OFFSET } from './bottomNav'

const navItems = [
  { path: '/', label: 'Karte', icon: <MapOutlinedIcon />, activeIcon: <MapIcon /> },
  {
    path: '/anleitungen',
    label: 'Anleitungen',
    icon: <MenuBookOutlinedIcon />,
    activeIcon: <MenuBookIcon />,
  },
]

type NavItem = (typeof navItems)[number]

// Seiten für Admins bzw. Superadmins: auf dem Desktop in der Seitenleiste, auf dem
// Handy kein eigener Tab (Einstieg über die Kontoseite, damit die Tab-Leiste gleich bleibt)
const reportsItem: NavItem = {
  path: '/meldungen',
  label: 'Meldungen',
  icon: <ReportProblemOutlinedIcon />,
  activeIcon: <ReportProblemIcon />,
}
const createStationItem: NavItem = {
  path: '/station-anlegen',
  label: 'Station anlegen',
  icon: <AddLocationAltOutlinedIcon />,
  activeIcon: <AddLocationAltIcon />,
}
const createAccountItem: NavItem = {
  path: '/konto-anlegen',
  label: 'Konto anlegen',
  icon: <PersonAddOutlinedIcon />,
  activeIcon: <PersonAddIcon />,
}
const adminItems = [reportsItem, createStationItem, createAccountItem]

const DRAWER_WIDTH = 240

function RootLayout() {
  const { pathname } = useLocation()
  const auth = useAuth()
  // Konto: auf dem Handy der dritte Tab, auf dem Desktop unten in der Seitenleiste.
  // Beschriftet mit „Anmelden“ oder, wenn angemeldet, mit dem Username.
  const accountItem: NavItem = {
    path: '/anmelden',
    label: auth.status === 'signedIn' ? (auth.profile?.username ?? 'Konto') : 'Anmelden',
    icon: <AccountCircleOutlinedIcon />,
    activeIcon: <AccountCircleIcon />,
  }
  const tabItems = [...navItems, accountItem]
  const profile = auth.status === 'signedIn' ? auth.profile : null
  const drawerItems = [
    ...navItems,
    ...(isAdmin(profile) ? [reportsItem, createStationItem] : []),
    ...(isSuperadmin(profile) ? [createAccountItem] : []),
  ]
  const activePath = [...tabItems, ...adminItems].find((item) =>
    item.path === '/' ? pathname === '/' : pathname.startsWith(item.path),
  )?.path
  // Auf dem Handy gehören die Admin-Seiten zum Konto-Tab, dort ist ihr Einstieg
  const activeTab = adminItems.some((item) => item.path === activePath)
    ? accountItem.path
    : activePath

  function drawerItem(item: NavItem) {
    const active = item.path === activePath
    return (
      <ListItemButton
        key={item.path}
        component={Link}
        to={item.path}
        selected={active}
        sx={{ borderRadius: 3, mb: 0.5 }}
      >
        <ListItemIcon sx={{ color: active ? 'primary.main' : undefined }}>
          {active ? item.activeIcon : item.icon}
        </ListItemIcon>
        {/* Lange Usernames mit „…“ kürzen */}
        <ListItemText primary={item.label} slotProps={{ primary: { noWrap: true } }} />
      </ListItemButton>
    )
  }

  return (
    <Box sx={{ display: 'flex', height: '100dvh' }}>
      {/* Desktop: Navigation als Seitenleiste */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <DirectionsBikeIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Flickit
          </Typography>
        </Toolbar>
        <List sx={{ px: 1 }}>{drawerItems.map(drawerItem)}</List>
        {/* Die Seitenleiste ist eine Flex-Spalte, mt: auto schiebt das Konto ganz nach unten */}
        <List sx={{ px: 1, mt: 'auto' }}>{drawerItem(accountItem)}</List>
      </Drawer>

      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          // Kein Abstand unten: Inhalte laufen hinter der schwebenden Tab-Leiste weiter.
          // Scrollbare Seiten halten selbst Platz frei (bottomNavSpace).
        }}
      >
        <Outlet />
      </Box>

      {/* Mobil: schwebende, abgerundete Tab-Leiste unten */}
      <Paper
        elevation={6}
        sx={{
          display: { md: 'none' },
          position: 'fixed',
          left: BOTTOM_NAV_MARGIN,
          right: BOTTOM_NAV_MARGIN,
          bottom: BOTTOM_NAV_OFFSET,
          borderRadius: `${BOTTOM_NAV_HEIGHT / 2}px`,
          overflow: 'hidden',
          zIndex: 'appBar',
          // Leicht durchscheinend mit Unschärfe (Milchglas-Effekt)
          bgcolor: 'rgba(var(--mui-palette-background-paperChannel) / 0.85)',
          backgroundImage: 'none',
          backdropFilter: 'blur(16px)',
          border: 1,
          borderColor: 'divider',
        }}
      >
        <BottomNavigation
          showLabels
          value={activeTab ?? false}
          sx={{
            height: BOTTOM_NAV_HEIGHT,
            bgcolor: 'transparent',
            // Aktiver Tab: Icon in einer „Pille“ hervorheben (Material-3-Stil)
            '& .MuiBottomNavigationAction-root .MuiSvgIcon-root': {
              px: 2.5,
              py: 0.5,
              mb: 0.5,
              borderRadius: 4,
              boxSizing: 'content-box',
              transition: 'background-color 200ms',
            },
            '& .Mui-selected .MuiSvgIcon-root': { bgcolor: 'action.selected' },
            '& .Mui-selected .MuiBottomNavigationAction-label': { fontWeight: 600 },
            // Lange Usernames mit „…“ kürzen, statt die Tabs zu verbreitern
            '& .MuiBottomNavigationAction-root': { minWidth: 0 },
            '& .MuiBottomNavigationAction-label': {
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            },
          }}
        >
          {tabItems.map((item) => (
            <BottomNavigationAction
              key={item.path}
              component={Link}
              to={item.path}
              value={item.path}
              label={item.label}
              icon={item.path === activeTab ? item.activeIcon : item.icon}
            />
          ))}
        </BottomNavigation>
      </Paper>
    </Box>
  )
}

export default RootLayout
