'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { CATEGORIES, getCategory } from '@/lib/categories'
import { pinIcon } from '@/lib/mapIcons'
import { INDIA_CENTER, TILE_ATTRIBUTION, TILE_URL } from '@/lib/map'
import type { StallPin } from '@/lib/types'
import Stars from './Stars'

type LL = [number, number]

function FlyTo({ target }: { target: { p: LL; n: number } | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target.p, 16, { duration: 1.2 })
  }, [target, map])
  return null
}

function FitToStalls({ stalls, skip }: { stalls: StallPin[]; skip: boolean }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || skip || stalls.length === 0) return
    done.current = true
    if (stalls.length === 1) map.setView([stalls[0].lat, stalls[0].lng], 16)
    else map.fitBounds(L.latLngBounds(stalls.map((s) => [s.lat, s.lng] as LL)), { padding: [60, 60], maxZoom: 15 })
  }, [stalls, skip, map])
  return null
}

export default function MapView({ stalls, compact = false }: { stalls: StallPin[]; compact?: boolean }) {
  const [active, setActive] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [me, setMe] = useState<LL | null>(null)
  const [fly, setFly] = useState<{ p: LL; n: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState('')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return stalls.filter(
      (s) =>
        (!active || s.category === active) &&
        (!q || s.name.toLowerCase().includes(q) || (s.landmark ?? '').toLowerCase().includes(q)),
    )
  }, [stalls, active, query])

  const usedCats = useMemo(() => new Set(stalls.map((s) => s.category)), [stalls])

  function locate() {
    if (!navigator.geolocation) return setGeoError('Location not supported on this device')
    setLocating(true)
    setGeoError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: LL = [pos.coords.latitude, pos.coords.longitude]
        setMe(p)
        setFly({ p, n: Date.now() })
        setLocating(false)
      },
      () => {
        setGeoError('Location permission nahi mili 😅')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  // If the user already allowed location before, jump to them automatically
  useEffect(() => {
    if (compact) return
    navigator.permissions
      ?.query({ name: 'geolocation' as PermissionName })
      .then((r) => r.state === 'granted' && locate())
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact])

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={compact && stalls[0] ? [stalls[0].lat, stalls[0].lng] : INDIA_CENTER}
        zoom={compact ? 16 : 5}
        scrollWheelZoom={!compact}
        className="h-full w-full"
        zoomControl={false}
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        {/* bottom-left so the search bar never covers it on phones */}
        {!compact && <ZoomControl position="bottomleft" />}
        {!compact && <FitToStalls stalls={stalls} skip={!!me} />}
        <FlyTo target={fly} />
        {me && (
          <CircleMarker center={me} radius={9} pathOptions={{ color: '#14110F', weight: 3, fillColor: '#5B6CFF', fillOpacity: 1 }} />
        )}
        {visible.map((s) => {
          const cat = getCategory(s.category)
          return (
            <Marker key={s.id} position={[s.lat, s.lng]} icon={pinIcon(s.category)}>
              {!compact && (
                <Popup>
                  <div className="w-52">
                    <img src={s.photo_url} alt={s.name} className="h-28 w-full rounded-lg border-2 border-ink object-cover" />
                    <div className="mt-2 font-display text-lg font-extrabold leading-tight">{s.name}</div>
                    <div className="text-xs font-bold">
                      {cat.emoji} {cat.label}
                    </div>
                    {s.landmark && <div className="text-xs text-ink/60">📍 {s.landmark}</div>}
                    <div className="mt-1">
                      <Stars value={s.avg_rating} count={s.review_count} size="sm" />
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Link href={`/stall/${s.id}`} className="btn-haldi flex-1 px-2 py-1 text-sm">
                        Dekho →
                      </Link>
                      <Link href={`/stall/${s.id}?go=1#directions`} className="btn-white px-2 py-1 text-sm" title="Directions">
                        🧭
                      </Link>
                    </div>
                  </div>
                </Popup>
              )}
            </Marker>
          )
        })}
      </MapContainer>

      {!compact && (
        <>
          <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] flex flex-col gap-2">
            <div className="pointer-events-auto flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="🔍 Search a thela, tapri, landmark…"
                className="input max-w-md py-2 shadow-pop-sm"
              />
              <span className="sticker hidden shrink-0 self-center bg-haldi text-sm sm:inline-block">
                {visible.length} adda{visible.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="no-scrollbar pointer-events-auto flex gap-2 overflow-x-auto pb-1">
              <button onClick={() => setActive(null)} className={`chip ${!active ? 'chip-on' : ''}`}>
                ✨ Sab
              </button>
              {CATEGORIES.filter((c) => usedCats.has(c.key)).map((c) => (
                <button
                  key={c.key}
                  onClick={() => setActive(active === c.key ? null : c.key)}
                  className={`chip ${active === c.key ? 'chip-on' : ''}`}
                >
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="absolute bottom-7 right-3 z-[500] flex flex-col items-end gap-2">
            {geoError && <span className="sticker bg-white text-xs">{geoError}</span>}
            <button onClick={locate} disabled={locating} className="btn-masala">
              {locating ? '⏳ Dhoondh rahe…' : '📍 Near me'}
            </button>
          </div>

          {stalls.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center p-6">
              <div className="pop pointer-events-auto max-w-xs rotate-[-2deg] p-5 text-center">
                <div className="text-5xl">🛺</div>
                <div className="mt-2 font-display text-xl font-extrabold">Abhi map khaali hai!</div>
                <p className="mt-1 text-sm">Be the first to put your favourite thela on Adda.</p>
                <Link href="/submit" className="btn-haldi mt-3">+ Add the first Adda</Link>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
