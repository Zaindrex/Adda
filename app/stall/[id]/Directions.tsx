'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { directionsUrl, formatDistance } from '@/lib/map'

const DirectionsMap = dynamic(() => import('@/components/DirectionsMap'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-cream" />,
})

type LL = [number, number]
type Mode = 'foot' | 'bike' | 'car'
type OsrmStep = {
  name?: string
  distance: number
  maneuver: { type?: string; modifier?: string; exit?: number; bearing_after?: number }
}
type Route = { coords: LL[]; distance: number; duration: number; steps: { text: string; dist: number }[] }

// Free OpenStreetMap routing (FOSSGIS). No API key needed.
const PROFILE: Record<Mode, string> = { foot: 'routed-foot', bike: 'routed-bike', car: 'routed-car' }
const MODES: { k: Mode; l: string }[] = [
  { k: 'foot', l: '🚶 Walk' },
  { k: 'bike', l: '🛵 Bike' },
  { k: 'car', l: '🚗 Car' },
]

function compass(b?: number) {
  if (b == null) return ''
  return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(b / 45) % 8]
}

function stepText(s: OsrmStep) {
  const m = s.maneuver
  const road = s.name ? ` onto ${s.name}` : ''
  const mod = m.modifier ?? ''
  switch (m.type) {
    case 'depart':
      return `Head ${compass(m.bearing_after)}${s.name ? ` on ${s.name}` : ''}`
    case 'arrive':
      return 'Pahunch gaye! The adda is here 🎉'
    case 'roundabout':
    case 'rotary':
    case 'roundabout turn':
      return `At the roundabout, take exit ${m.exit ?? ''}${road}`
    case 'new name':
    case 'continue':
      return `Continue${mod && mod !== 'straight' ? ` ${mod}` : ''}${road}`
    default:
      if (mod === 'straight') return `Go straight${road}`
      if (mod === 'uturn') return `Make a U-turn${road}`
      return `${m.type === 'fork' ? 'Keep' : 'Turn'} ${mod}${road}`.trim()
  }
}

function distM(a: LL, b: LL) {
  const R = 6371000
  const toR = (x: number) => (x * Math.PI) / 180
  const dLat = toR(b[0] - a[0])
  const dLng = toR(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export default function Directions({
  lat,
  lng,
  category,
  autoStart,
}: {
  lat: number
  lng: number
  category: string
  autoStart: boolean
}) {
  const [mode, setMode] = useState<Mode>('foot')
  const [me, setMe] = useState<LL | null>(null)
  const [route, setRoute] = useState<Route | null>(null)
  const [status, setStatus] = useState<'idle' | 'locating' | 'routing' | 'ready' | 'error'>('idle')
  const [error, setError] = useState('')
  const [showSteps, setShowSteps] = useState(false)
  const watchId = useRef<number | null>(null)
  const meRef = useRef<LL | null>(null)
  const modeRef = useRef<Mode>('foot')

  const fetchRoute = useCallback(
    async (from: LL, m: Mode) => {
      setStatus('routing')
      setError('')
      try {
        const url = `https://routing.openstreetmap.de/${PROFILE[m]}/route/v1/driving/${from[1]},${from[0]};${lng},${lat}?overview=full&geometries=geojson&steps=true`
        const res = await fetch(url)
        if (!res.ok) throw new Error(String(res.status))
        const json = await res.json()
        const r = json.routes?.[0]
        if (!r) throw new Error('no route')
        setRoute({
          coords: (r.geometry.coordinates as [number, number][]).map(([x, y]) => [y, x] as LL),
          distance: r.distance,
          duration: r.duration,
          steps: (r.legs?.[0]?.steps ?? []).map((s: OsrmStep) => ({ text: stepText(s), dist: s.distance })),
        })
        setStatus('ready')
      } catch {
        setStatus('error')
        setError('Rasta nahi mil paaya. Check your internet and try again.')
      }
    },
    [lat, lng],
  )

  const start = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('error')
      setError('Location is not supported on this device.')
      return
    }
    setStatus('locating')
    setError('')
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current)
    let first = true
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const pos: LL = [p.coords.latitude, p.coords.longitude]
        meRef.current = pos
        setMe(pos)
        if (first) {
          first = false
          fetchRoute(pos, modeRef.current)
        }
      },
      () => {
        setStatus('error')
        setError('Directions need your location 📍 Allow location access and try again.')
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    )
  }, [fetchRoute])

  useEffect(() => {
    if (autoStart) start()
  }, [autoStart, start])

  useEffect(
    () => () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current)
    },
    [],
  )

  function changeMode(m: Mode) {
    setMode(m)
    modeRef.current = m
    if (meRef.current) fetchRoute(meRef.current, m)
  }

  const away = me ? distM(me, [lat, lng]) : null
  const arrived = away !== null && away < 30
  const active = status !== 'idle'

  return (
    <section id="directions" className="scroll-mt-24">
      <div className={`overflow-hidden rounded-xl border-[3px] border-ink transition-all ${active ? 'h-80' : 'h-48'}`}>
        <DirectionsMap dest={[lat, lng]} category={category} me={me} route={route?.coords ?? null} follow={status === 'ready'} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!active || status === 'error' ? (
          <button type="button" onClick={start} className="btn-masala">
            🧭 Get directions
          </button>
        ) : (
          MODES.map((m) => (
            <button key={m.k} type="button" onClick={() => changeMode(m.k)} className={`chip ${mode === m.k ? 'chip-on' : ''}`}>
              {m.l}
            </button>
          ))
        )}
      </div>

      {status === 'locating' && <p className="mt-2 font-bold">📍 Aapko dhoondh rahe hain…</p>}
      {status === 'routing' && <p className="mt-2 font-bold">🛣️ Rasta bana rahe hain…</p>}

      {route && status === 'ready' && (
        <div className="pop mt-3 bg-haldi p-3">
          {arrived ? (
            <div className="font-display text-xl font-extrabold">🎉 Pahunch gaye! Enjoy your adda.</div>
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-display text-3xl font-extrabold">~{Math.max(1, Math.round(route.duration / 60))} min</span>
              <span className="font-bold">{formatDistance(route.distance)}</span>
              {away !== null && <span className="text-sm">· {formatDistance(away)} in a straight line</span>}
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-3 text-sm font-bold">
            <button type="button" onClick={() => setShowSteps(!showSteps)} className="underline">
              {showSteps ? 'Hide steps' : `Show ${route.steps.length} steps`}
            </button>
            <button type="button" onClick={() => meRef.current && fetchRoute(meRef.current, mode)} className="underline">
              ↻ Re-route from here
            </button>
          </div>
          {showSteps && (
            <ol className="mt-3 max-h-64 space-y-1.5 overflow-y-auto rounded-lg border-2 border-ink bg-white p-3 text-sm">
              {route.steps.map((s, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span>
                    <b>{i + 1}.</b> {s.text}
                  </span>
                  {s.dist > 0 && <span className="shrink-0 text-ink/60">{formatDistance(s.dist)}</span>}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {error && <p className="mt-2 rounded-lg border-2 border-ink bg-masala/15 p-2 text-sm font-bold">{error}</p>}

      <a href={directionsUrl(lat, lng)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-ink/60 underline">
        Prefer voice navigation? Open in Google Maps
      </a>
    </section>
  )
}
