'use client'

import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, CircleMarker, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { pinIcon } from '@/lib/mapIcons'
import { TILE_ATTRIBUTION, TILE_URL } from '@/lib/map'

type LL = [number, number]

function FitRoute({ route }: { route: LL[] | null }) {
  const map = useMap()
  useEffect(() => {
    if (route && route.length > 1) map.fitBounds(L.latLngBounds(route), { padding: [40, 40] })
  }, [route, map])
  return null
}

function FollowMe({ me, follow }: { me: LL | null; follow: boolean }) {
  const map = useMap()
  const first = useRef(true)
  useEffect(() => {
    if (!me || !follow) return
    if (first.current) {
      first.current = false
      return
    }
    map.panTo(me, { animate: true })
  }, [me, follow, map])
  return null
}

export default function DirectionsMap({
  dest,
  category,
  me,
  route,
  follow,
}: {
  dest: LL
  category: string
  me: LL | null
  route: LL[] | null
  follow: boolean
}) {
  return (
    <MapContainer center={dest} zoom={16} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
      <FitRoute route={route} />
      <FollowMe me={me} follow={follow} />
      {route && (
        <>
          <Polyline positions={route} pathOptions={{ color: '#14110F', weight: 10, opacity: 1 }} />
          <Polyline positions={route} pathOptions={{ color: '#FF4D2E', weight: 6, opacity: 1 }} />
        </>
      )}
      <Marker position={dest} icon={pinIcon(category)} />
      {me && (
        <>
          <CircleMarker center={me} radius={16} pathOptions={{ stroke: false, fillColor: '#5B6CFF', fillOpacity: 0.2 }} />
          <CircleMarker center={me} radius={8} pathOptions={{ color: '#14110F', weight: 3, fillColor: '#5B6CFF', fillOpacity: 1 }} />
        </>
      )}
    </MapContainer>
  )
}
