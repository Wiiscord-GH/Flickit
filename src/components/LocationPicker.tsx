import { useState } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import type { LatLngTuple, Map as LeafletMap } from 'leaflet'
// Leaflets Stylesheet, falls die Seite ohne vorherigen Besuch der Karte geöffnet wird
import 'leaflet/dist/leaflet.css'
import { AttributionControl, MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import { leafletStyles } from '../lib/leafletStyles'
import { newStationIcon } from '../lib/mapIcons'

// Ganz Vorarlberg im Bild, solange noch kein Standort gewählt ist
const OVERVIEW_CENTER: LatLngTuple = [47.25, 9.85]
const OVERVIEW_ZOOM = 9
// So nah, dass man die Station auf den richtigen Weg setzen kann
const PLACE_ZOOM = 17

type LocationPickerProps = {
  value: LatLngTuple | null
  onChange: (position: LatLngTuple) => void
  error?: boolean // rot umranden, z. B. wenn ohne Standort abgeschickt wurde
}

// Standort einer Station wählen (anlegen oder bearbeiten): auf die Karte tippen oder den
// eigenen Standort übernehmen (praktisch, wenn man vor der Station steht)
function LocationPicker({ value, onChange, error }: LocationPickerProps) {
  const [map, setMap] = useState<LeafletMap | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)

  // Erst beim Tippen auf den Button nach dem Standort fragen, nicht schon beim Öffnen
  function takeMyLocation() {
    if (!('geolocation' in navigator)) {
      setLocationError('Dein Browser kann den Standort nicht bestimmen.')
      return
    }
    setLocating(true)
    setLocationError(null)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const position: LatLngTuple = [coords.latitude, coords.longitude]
        onChange(position)
        map?.setView(position, PLACE_ZOOM)
        setLocating(false)
      },
      (positionError) => {
        setLocationError(
          positionError.code === positionError.PERMISSION_DENIED
            ? 'Standortzugriff ist blockiert. Erlaube ihn in den Einstellungen deines Browsers.'
            : 'Dein Standort konnte nicht bestimmt werden.',
        )
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  return (
    <Box>
      <Box
        sx={(theme) => ({
          ...leafletStyles(theme),
          height: { xs: 260, md: 340 },
          borderRadius: 1,
          overflow: 'hidden',
          border: 1,
          borderColor: error ? 'error.main' : 'divider',
          // Leaflets eigene z-Indizes (bis 1000) bleiben in diesem Kasten
          isolation: 'isolate',
        })}
      >
        {/* Beim Bearbeiten startet die Karte bei der Station. MapContainer liest center
            und zoom nur beim ersten Rendern, spätere Änderungen verschieben nichts. */}
        <MapContainer
          ref={setMap}
          center={value ?? OVERVIEW_CENTER}
          zoom={value ? PLACE_ZOOM : OVERVIEW_ZOOM}
          attributionControl={false}
          style={{ height: '100%' }}
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
          />
          <AttributionControl position="bottomright" prefix={false} />
          <PlaceOnClick onPlace={onChange} />
          {value && (
            <Marker position={value} icon={newStationIcon} interactive={false} keyboard={false} />
          )}
        </MapContainer>
      </Box>

      <Typography variant="body2" color={error ? 'error' : 'text.secondary'} sx={{ mt: 1 }}>
        {value
          ? `Gewählt: ${value[0].toFixed(5)}, ${value[1].toFixed(5)}`
          : 'Tippe auf die Karte, wo die Station steht.'}
      </Typography>
      <Button
        variant="outlined"
        size="large"
        fullWidth
        startIcon={<MyLocationIcon />}
        loading={locating}
        onClick={takeMyLocation}
        sx={{ mt: 1, minHeight: 48 }}
      >
        Mein Standort
      </Button>
      {locationError && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          {locationError}
        </Alert>
      )}
    </Box>
  )
}

// Tippen auf die Karte setzt den Standort (muss innerhalb von MapContainer stehen)
function PlaceOnClick({ onPlace }: { onPlace: (position: LatLngTuple) => void }) {
  useMapEvents({ click: (event) => onPlace([event.latlng.lat, event.latlng.lng]) })
  return null
}

export default LocationPicker
