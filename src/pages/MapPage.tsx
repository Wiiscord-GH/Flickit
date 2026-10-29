import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useSearchParams } from 'react-router'
import { Alert, Box, Button, Chip, CircularProgress, Fab } from '@mui/material'
import type { SxProps, Theme } from '@mui/material'
import FilterListIcon from '@mui/icons-material/FilterList'
import LocationDisabledIcon from '@mui/icons-material/LocationDisabled'
import LocationSearchingIcon from '@mui/icons-material/LocationSearching'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import NearMeIcon from '@mui/icons-material/NearMe'
import {
  latLng,
  latLngBounds,
  type LatLng,
  type LatLngExpression,
  type LatLngTuple,
  type Map as LeafletMap,
} from 'leaflet'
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
import ToolFilterSheet from '../components/ToolFilterSheet'
import useGeolocation from '../hooks/useGeolocation'
import useStations from '../hooks/useStations'
import { bottomNavSpace } from '../layouts/bottomNav'
import { stationIcon, userLocationIcon } from '../lib/mapIcons'
import { fetchBikeRoute, type BikeRoute } from '../lib/routing'
import type { Station } from '../lib/stations'
import { matchesToolFilter, readToolFilter, toolFilterParams } from '../lib/toolFilter'

// Startansicht, solange der Standort unbekannt ist: Dornbirn (FH Vorarlberg)
const DEFAULT_CENTER: LatLngTuple = [47.4065, 9.7445]
const DEFAULT_ZOOM = 13
// Zoomstufe, wenn die Karte auf den eigenen Standort springt
const LOCATION_ZOOM = 15

function MapPage() {
  const [map, setMap] = useState<LeafletMap | null>(null)
  const { location, error: locationError } = useGeolocation()
  const {
    stations,
    tools,
    status: stationsStatus,
    retry: retryStations,
    reload: reloadStations,
  } = useStations()
  const [searchParams, setSearchParams] = useSearchParams()
  // Nur die id merken: Nach dem Neuladen (z. B. nach einer Meldung) zeigt die
  // Stationskarte so gleich den neuen Stand
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [route, setRoute] = useState<BikeRoute | null>(null)
  const [routeStatus, setRouteStatus] = useState<RouteStatus>('idle')
  const [showLocationHint, setShowLocationHint] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const routeRequest = useRef<AbortController | null>(null)
  const bottomOverlay = useRef<HTMLDivElement>(null)
  const centeredOnUser = useRef(false)

  // Werkzeugfilter aus der URL (siehe lib/toolFilter.ts); ohne Filter passen alle Stationen
  const toolIds = useMemo(() => readToolFilter(searchParams), [searchParams])
  const visibleStations = useMemo(
    () => stations.filter((station) => matchesToolFilter(station, toolIds)),
    [stations, toolIds],
  )
  const filterNames = tools.filter((tool) => toolIds.includes(tool.id)).map((tool) => tool.name)
  const selected = stations.find((station) => station.id === selectedId) ?? null

  // Sobald Standort und Stationen da sind, einmal zum Standort springen – mit der
  // nächsten passenden Station im Bild (wichtig, wenn man mit Filter aus einer
  // Anleitung kommt und in der Nähe nichts passt)
  useEffect(() => {
    if (!map || !location || centeredOnUser.current || stationsStatus === 'loading') return
    centeredOnUser.current = true
    const here = latLng(location.lat, location.lng)
    const nearest = nearestStation(visibleStations, here)
    if (nearest) {
      fitMapTo(map, [here, [nearest.lat, nearest.lng]], bottomOverlay.current, LOCATION_ZOOM)
    } else {
      map.setView(here, LOCATION_ZOOM)
    }
  }, [map, location, stationsStatus, visibleStations])

  // Neue Route ganz zeigen
  useEffect(() => {
    if (map && route) fitMapTo(map, route.points, bottomOverlay.current)
  }, [map, route])

  // Station auswählen (oder mit null die Auswahl aufheben); eine alte Route verschwindet
  function selectStation(station: Station | null) {
    routeRequest.current?.abort()
    setSelectedId(station?.id ?? null)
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

  // Nächstgelegene Station, die zum aktiven Filter passt, auswählen und zusammen mit
  // dem Standort zeigen. Ohne Standort wird ab der Kartenmitte gesucht und der
  // Standort-Hinweis eingeblendet.
  function showNearestStation() {
    if (!map) return
    if (!location) setShowLocationHint(true)
    const from = location ? latLng(location.lat, location.lng) : map.getCenter()
    const nearest = nearestStation(visibleStations, from)
    if (!nearest) return
    // Stationskarte sofort rendern, damit beim Einpassen ihre Höhe schon feststeht
    flushSync(() => selectStation(nearest))
    fitMapTo(map, [from, [nearest.lat, nearest.lng]], bottomOverlay.current, LOCATION_ZOOM)
  }

  // Filter übernehmen (leere Liste = alle Stationen). „replace“, damit „Zurück“ nicht
  // jede Filteränderung einzeln rückgängig macht, sondern die Karte verlässt.
  function applyToolFilter(newToolIds: number[]) {
    setFilterOpen(false)
    setSearchParams(toolFilterParams(newToolIds), { replace: true })

    // Liegt keine passende Station im Bild, die nächstgelegene mit ins Bild holen
    if (!map) return
    const view = map.getBounds()
    const matches = stations.filter((station) => matchesToolFilter(station, newToolIds))
    if (matches.some((station) => view.contains([station.lat, station.lng]))) return
    const from = location ? latLng(location.lat, location.lng) : map.getCenter()
    const nearest = nearestStation(matches, from)
    if (nearest) {
      fitMapTo(map, [from, [nearest.lat, nearest.lng]], bottomOverlay.current, map.getZoom())
    }
  }

  const distance =
    location && selected
      ? latLng(location.lat, location.lng).distanceTo([selected.lat, selected.lng])
      : null
  const filterActive = toolIds.length > 0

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

        {visibleStations.map((station) => {
          const isSelected = station.id === selected?.id
          return (
            <Marker
              key={station.id}
              position={[station.lat, station.lng]}
              icon={stationIcon(station, isSelected)}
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
        {/* Kann z. B. über einen Link mit Filter passieren; im Filterblatt lässt sich
            keine Auswahl ohne Treffer übernehmen */}
        {stationsStatus === 'ready' && filterActive && visibleStations.length === 0 && (
          <Alert
            severity="info"
            action={
              <Button color="inherit" onClick={() => applyToolFilter([])} sx={{ minHeight: 48 }}>
                Filter aufheben
              </Button>
            }
          >
            {filterNames.length === 1
              ? `Noch keine Station mit funktionierendem Werkzeug „${filterNames[0]}“ bekannt.`
              : 'Noch keine Station bekannt, an der alle gewählten Werkzeuge funktionieren.'}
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
          sx={[paperFab, !location && { color: 'text.secondary' }]}
        >
          {location ? (
            <MyLocationIcon />
          ) : locationError ? (
            <LocationDisabledIcon />
          ) : (
            <LocationSearchingIcon />
          )}
        </Fab>
        {/* Bei geöffneter Stationskarte ausgeblendet, damit genug Karte sichtbar bleibt.
            Untereinander statt nebeneinander: auf 360 px breiten Handys passen die
            beiden Buttons nicht in eine Zeile. */}
        {!selected && (
          <>
            <Fab
              variant="extended"
              disabled={stationsStatus !== 'ready' || visibleStations.length === 0}
              onClick={showNearestStation}
              sx={paperFab}
            >
              <NearMeIcon sx={{ mr: 1 }} />
              Nächste Station
            </Fab>
            <Fab
              variant="extended"
              color={filterActive ? 'primary' : 'default'}
              disabled={stationsStatus !== 'ready'}
              onClick={() => setFilterOpen(true)}
              // Links unten bleibt Platz für den Quellenhinweis
              sx={[{ maxWidth: 'calc(100% - 120px)' }, !filterActive && paperFab]}
            >
              <FilterListIcon sx={{ mr: 1 }} />
              <Box
                component="span"
                sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {filterActive ? filterNames.join(', ') || 'Filter aktiv' : 'Werkzeug filtern'}
              </Box>
            </Fab>
          </>
        )}
        {selected && (
          <StationCard
            station={selected}
            distance={distance}
            route={route}
            routeStatus={routeStatus}
            onShowRoute={showRoute}
            // Bei angemeldeten Nutzern hat die Datenbank den Status schon geändert
            onReported={reloadStations}
            onClose={() => selectStation(null)}
          />
        )}
      </Box>

      <ToolFilterSheet
        open={filterOpen}
        tools={tools}
        stations={stations}
        selectedToolIds={toolIds}
        onApply={applyToolFilter}
        onClose={() => setFilterOpen(false)}
      />
    </Box>
  )
}

// Nächstgelegene verfügbare Station (Luftlinie). Nicht verfügbare Stationen sind auch
// ohne Filter kein Ziel, sonst würde „Nächste Station“ zu einer gesperrten führen.
function nearestStation(stations: Station[], from: LatLng) {
  const distance = (station: Station) => from.distanceTo([station.lat, station.lng])
  return stations
    .filter((station) => station.status === 'verfügbar')
    .toSorted((a, b) => distance(a) - distance(b))[0]
}

// Kartenausschnitt so wählen, dass alle Punkte sichtbar sind und nicht unter den
// Bedienelementen unten (Buttons, Stationskarte) verschwinden
function fitMapTo(
  map: LeafletMap,
  points: LatLngExpression[],
  bottomOverlay: HTMLElement | null,
  maxZoom?: number,
) {
  map.fitBounds(latLngBounds(points), {
    paddingTopLeft: [32, 80],
    paddingBottomRight: [32, (bottomOverlay?.offsetHeight ?? 0) + 16],
    maxZoom,
  })
}

// Kartenbutton im Papier-Look (Standort, nächste Station, inaktiver Filter)
const paperFab = {
  bgcolor: 'background.paper',
  color: 'primary.main',
  '&:hover': { bgcolor: 'background.paper' },
} as const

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
  // Auf dem Handy wird mit zwei Fingern gezoomt
  '& .leaflet-control-zoom': { display: { xs: 'none', md: 'block' } },
  '& .leaflet-bar a': { bgcolor: 'background.paper', color: 'text.primary', borderColor: 'divider' },
  '& .leaflet-bar a:hover, & .leaflet-bar a:focus': { bgcolor: 'background.default' },
  // Quellenhinweis ganz unten links. Auf dem Handy so klein, dass er in den Spalt
  // unter der schwebenden Tab-Leiste passt (12 px) und sichtbar bleibt.
  '& .leaflet-container .leaflet-control-attribution': {
    bgcolor: 'rgba(var(--mui-palette-background-paperChannel) / 0.8)',
    color: 'text.secondary',
    fontSize: { xs: 10, md: 12 },
    lineHeight: { xs: '12px', md: 1.4 },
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
  // Station verfügbar, aber ein Werkzeug fehlt oder ist defekt
  '& .station-marker.limited span': { bgcolor: 'warning.main' },
  '& .station-marker.limited.selected span': { bgcolor: 'warning.dark' },
  '& .station-marker.limited svg': { fill: 'var(--mui-palette-warning-contrastText)' },
  // Station nicht verfügbar
  '& .station-marker.unavailable span': { bgcolor: 'error.main' },
  '& .station-marker.unavailable.selected span': { bgcolor: 'error.dark' },
  '& .station-marker.unavailable svg': { fill: 'var(--mui-palette-error-contrastText)' },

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
