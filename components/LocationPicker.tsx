'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import type { Marker as LMarker } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { pinIcon } from '@/lib/mapIcons'
import { INDIA_CENTER, TILE_ATTRIBUTION, TILE_URL } from '@/lib/map'
import type { LatLng } from '@/lib/types'

function Fly({ target }: { target: (LatLng & { n: number }) | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 18, { duration: 1 })
  }, [target, map])
  return null
}

function ClickToMove({ onPick }: { onPick: (v: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

export default function LocationPicker({
  value,
  onChange,
  emoji = '📍',
  color = '#FF4D2E',
}: {
  value: LatLng | null
  onChange: (v: LatLng) => void
  emoji?: string
  color?: string
}) {
  const [state, setState] = useState<'idle' | 'locating' | 'ok' | 'error'>('idle')
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [fly, setFly] = useState<(LatLng & { n: number }) | null>(null)

  function locate() {
    if (!navigator.geolocation) return setState('error')
    setState('locating')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const v = { lat: p.coords.latitude, lng: p.coords.longitude }
        onChange(v)
        setAccuracy(Math.round(p.coords.accuracy))
        setFly({ ...v, n: Date.now() })
        setState('ok')
      },
      () => setState('error'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }

  useEffect(() => {
    locate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      <div className="relative h-72 overflow-hidden rounded-xl border-[3px] border-ink">
        <MapContainer center={value ? [value.lat, value.lng] : INDIA_CENTER} zoom={value ? 18 : 5} className="h-full w-full">
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
          <Fly target={fly} />
          <ClickToMove onPick={onChange} />
          {value && (
            <Marker
              position={[value.lat, value.lng]}
              draggable
              icon={pinIcon('', { emoji, color })}
              eventHandlers={{
                dragend: (e) => {
                  const ll = (e.target as LMarker).getLatLng()
                  onChange({ lat: ll.lat, lng: ll.lng })
                },
              }}
            />
          )}
        </MapContainer>
        <button type="button" onClick={locate} className="btn-white absolute bottom-3 right-3 z-[500] px-3 py-1.5 text-sm">
          {state === 'locating' ? '⏳ Locating…' : '🎯 Use my location'}
        </button>
      </div>
      <p className="mt-2 text-sm">
        {state === 'error' && <span className="font-bold text-masala">Location nahi mili. Map pe tap karke pin lagao. </span>}
        {state === 'ok' && accuracy !== null && (
          <span className="font-bold">
            Accuracy ~{accuracy} m{accuracy > 40 ? ' — thoda door hai, pin ko drag karke sahi jagah rakho.' : ' ✅'}{' '}
          </span>
        )}
        <span className="text-ink/60">Tip: pin ko drag karo ya map pe tap karo to fine-tune.</span>
      </p>
    </div>
  )
}
