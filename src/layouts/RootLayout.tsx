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
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike'
import MapIcon from '@mui/icons-material/Map'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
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

const DRAWER_WIDTH = 240

function RootLayout() {
  const { pathname } = useLocation()
  const activePath = navItems.find((item) =>
    item.path === '/' ? pathname === '/' : pathname.startsWith(item.path),
  )?.path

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
        <List sx={{ px: 1 }}>
          {navItems.map((item) => {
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
                <ListItemText primary={item.label} />
              </ListItemButton>
            )
          })}
        </List>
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
          value={activePath ?? false}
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
          }}
        >
          {navItems.map((item) => (
            <BottomNavigationAction
              key={item.path}
              component={Link}
              to={item.path}
              value={item.path}
              label={item.label}
              icon={item.path === activePath ? item.activeIcon : item.icon}
            />
          ))}
        </BottomNavigation>
      </Paper>
    </Box>
  )
}

export default RootLayout
