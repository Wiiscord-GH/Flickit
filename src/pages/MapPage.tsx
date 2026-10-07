import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Chip, CircularProgress, Fab } from '@mui/material'
import type { SxProps, Theme } from '@mui/material'
import LocationDisabledIcon from '@mui/icons-material/LocationDisabled'
import LocationSearchingIcon from '@mui/icons-material/LocationSearching'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import { latLng, latLngBounds, type LatLngTuple, type Map as LeafletMap } from 'leaflet'
// Leaflet braucht sein eigenes Stylesheet (Kacheln, Panes, Steuerelemente)
import 'leaflet/dist/leaflet.css'
import {
  AttributionControl,
  Circle,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  ZoomControl,
} from 'react-leaflet'
import StationCard, { type RouteStatus } from '../components/StationCard'
import useGeolocation from '../hooks/useGeolocation'
import useStations from '../hooks/useStations'
import { bottomNavSpace } from '../layouts/bottomNav'
import { selectedStationIcon, stationIcon, userLocationIcon } from '../lib/mapIcons'
import { fetchBikeRoute, type BikeRoute } from '../lib/routing'
import type { Station } from '../lib/stations'

// Startansicht, solange der Standort unbekannt ist: Dornbirn (FH Vorarlberg)
const DEFAULT_CENTER: LatLngTuple = [47.4065, 9.7445]
const DEFAULT_ZOOM = 13
// Zoomstufe, wenn die Karte auf den eigenen Standort springt
const LOCATION_ZOOM = 15

function MapPage() {
  const [map, setMap] = useState<LeafletMap | null>(null)
  const { location, error: locationError } = useGeolocation()
  const { stations, status: stationsStatus, retry: retryStations } = useStations()
  const [selected, setSelected] = useState<Station | null>(null)
  const [route, setRoute] = useState<BikeRoute | null>(null)
  const [routeStatus, setRouteStatus] = useState<RouteStatus>('idle')
  const [showLocationHint, setShowLocationHint] = useState(false)
  const routeRequest = useRef<AbortController | null>(null)
  const bottomOverlay = useRef<HTMLDivElement>(null)
  const centeredOnUser = useRef(false)

  // Sobald der Standort zum ersten Mal bekannt ist, einmal dorthin springen
  useEffect(() => {
    if (!map || !location || centeredOnUser.current) return
    centeredOnUser.current = true
    map.setView([location.lat, location.lng], LOCATION_ZOOM)
  }, [map, location])

  // Neue Route ganz zeigen, ohne dass sie unter der Stationskarte verschwindet
  useEffect(() => {
    if (!map || !route) return
    map.fitBounds(latLngBounds(route.points), {
      paddingTopLeft: [32, 80],
      paddingBottomRight: [32, (bottomOverlay.current?.offsetHeight ?? 0) + 16],
    })
  }, [map, route])

  // Station auswählen (oder mit null die Auswahl aufheben); eine alte Route verschwindet
  function selectStation(station: Station | null) {
    routeRequest.current?.abort()
    setSelected(station)
    setRoute(null)
    setRouteStatus('idle')
  }

  async function showRoute() {
    if (!location || !selected) return
    const controller = new AbortController()
    routeRequest.current = controller
    setRouteStatus('loading')
    try {
      setRoute(
        await fetchBikeRoute(
          [location.lat, location.lng],
          [selected.lat, selected.lng],
          controller.signal,
        ),
      )
      setRouteStatus('idle')
    } catch (error) {
      // Abgebrochen, weil inzwischen eine andere Station gewählt wurde
      if (error instanceof DOMException && error.name === 'AbortError') return
      setRouteStatus('error')
    }
  }

  function goToMyLocation() {
    if (map && location) {
      map.flyTo([location.lat, location.lng], Math.max(map.getZoom(), LOCATION_ZOOM))
    } else {
      setShowLocationHint(true)
    }
  }

  const distance =
    location && selected
      ? latLng(location.lat, location.lng).distanceTo([selected.lat, selected.lng])
      : null

  return (
    <Box sx={mapStyles}>
      <MapContainer
        ref={setMap}
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        attributionControl={false}
        style={{ position: 'absolute', inset: 0, zIndex: 0 }}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        <ZoomControl position="topright" />
        {/* Links unten, damit der Standort-Button rechts unten Platz hat. Ohne den
            freiwilligen Zusatz „Leaflet“; „© OpenStreetMap“ ist Lizenzpflicht. */}
        <AttributionControl position="bottomleft" prefix={false} />

        {route && <Polyline positions={route.points} className="route-line" weight={6} />}

        {location && (
          <>
            <Circle
              center={[location.lat, location.lng]}
              radius={location.accuracy}
              className="user-accuracy"
              stroke={false}
              interactive={false}
            />
            <Marker
              position={[location.lat, location.lng]}
              icon={userLocationIcon}
              interactive={false}
              keyboard={false}
            />
          </>
        )}

        {stations.map((station) => {
          const isSelected = station.id === selected?.id
          return (
            <Marker
              key={station.id}
              position={[station.lat, station.lng]}
              icon={isSelected ? selectedStationIcon : stationIcon}
              zIndexOffset={isSelected ? 1000 : 0}
              title={station.name ?? 'Reparaturstation'}
              eventHandlers={{ click: () => selectStation(station) }}
            />
          )
        })}
      </MapContainer>

      {/* Hinweise oben, unterhalb der Statusleiste des iPhones */}
      <Box
        sx={{
          ...overlayStyles,
          top: 'max(12px, env(safe-area-inset-top))',
          left: 12,
          right: 12,
          alignItems: 'center',
          gap: 1,
        }}
      >
        {stationsStatus === 'loading' && (
          <Chip icon={<CircularProgress size={16} />} label="Stationen werden geladen …" />
        )}
        {stationsStatus === 'error' && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={retryStations} sx={{ minHeight: 48 }}>
                Erneut versuchen
              </Button>
            }
          >
            Stationen konnten nicht geladen werden.
          </Alert>
        )}
        {showLocationHint && !location && (
          <Alert
            severity={locationError ? 'warning' : 'info'}
            onClose={() => setShowLocationHint(false)}
          >
            {locationError ?? 'Dein Standort wird ermittelt …'}
          </Alert>
        )}
      </Box>

      {/* Unten, in Daumenreichweite über der Tab-Leiste */}
      <Box
        ref={bottomOverlay}
        sx={{
          ...overlayStyles,
          bottom: 0,
          left: 0,
          right: 0,
          alignItems: 'flex-end',
          gap: 1.5,
          px: { xs: 1.5, md: 3 },
          pb: { ...bottomNavSpace, md: 3 },
        }}
      >
        <Fab
          aria-label="Zu meinem Standort"
          onClick={goToMyLocation}
          sx={{
            bgcolor: 'background.paper',
            color: location ? 'primary.main' : 'text.secondary',
            '&:hover': { bgcolor: 'background.paper' },
          }}
        >
          {location ? (
            <MyLocationIcon />
          ) : locationError ? (
            <LocationDisabledIcon />
          ) : (
            <LocationSearchingIcon />
          )}
        </Fab>
        {selected && (
          <StationCard
            station={selected}
            distance={distance}
            route={route}
            routeStatus={routeStatus}
            onShowRoute={showRoute}
            onClose={() => selectStation(null)}
          />
        )}
      </Box>
    </Box>
  )
}

// Ebene über der Karte; nur die Inhalte fangen Klicks ab, dazwischen bleibt die
// Karte bedienbar
const overlayStyles = {
  position: 'absolute',
  zIndex: 1,
  display: 'flex',
  flexDirection: 'column',
  pointerEvents: 'none',
  '& > *': { pointerEvents: 'auto' },
  '& > .MuiChip-root, & > .MuiAlert-root': { boxShadow: 3, maxWidth: 480 },
  '& > .MuiChip-root': { bgcolor: 'background.paper' },
} as const

// Leaflet rendert eigenes HTML. Diese Regeln passen es ans MUI-Theme an; Farben
// über CSS-Variablen, damit Hell/Dunkel automatisch stimmt.
const mapStyles: SxProps<Theme> = (theme) => ({
  flex: 1,
  position: 'relative',
  '& .leaflet-container': { bgcolor: 'background.default', fontFamily: 'inherit' },
  // Steuerelemente unten über der schwebenden Tab-Leiste halten (nur mobil)
  '& .leaflet-bottom': { bottom: bottomNavSpace },
  // Auf dem Handy wird mit zwei Fingern gezoomt
  '& .leaflet-control-zoom': { display: { xs: 'none', md: 'block' } },
  '& .leaflet-bar a': { bgcolor: 'background.paper', color: 'text.primary', borderColor: 'divider' },
  '& .leaflet-bar a:hover, & .leaflet-bar a:focus': { bgcolor: 'background.default' },
  '& .leaflet-container .leaflet-control-attribution': {
    bgcolor: 'rgba(var(--mui-palette-background-paperChannel) / 0.8)',
    color: 'text.secondary',
    '& a': { color: 'inherit' },
  },

  // Reparaturstationen (Icons in lib/mapIcons.ts)
  '& .station-marker': { display: 'flex', alignItems: 'center', justifyContent: 'center' },
  '& .station-marker span': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 34,
    borderRadius: '50%',
    bgcolor: 'primary.main',
    border: 3,
    borderColor: 'background.paper',
    boxShadow: 3,
    transition: 'width 150ms, height 150ms',
  },
  '& .station-marker svg': { width: '55%', fill: 'var(--mui-palette-primary-contrastText)' },
  '& .station-marker.selected span': { width: 46, height: 46, bgcolor: 'primary.dark' },

  // Eigener Standort und Route
  '& .user-location span': {
    display: 'block',
    width: 1,
    height: 1,
    borderRadius: '50%',
    bgcolor: 'info.main',
    border: 3,
    borderColor: 'common.white',
    boxShadow: 2,
  },
  '& .user-accuracy': { fill: 'var(--mui-palette-info-main)' },
  '& .route-line': { stroke: 'var(--mui-palette-info-main)' },

  // OSM hat keinen dunklen Kartenstil, darum die Kacheln im Dunkelmodus umfärben
  ...theme.applyStyles('dark', {
    '& .leaflet-tile-pane': { filter: 'invert(1) hue-rotate(180deg) brightness(0.9) contrast(0.9)' },
  }),
})

export default MapPage
