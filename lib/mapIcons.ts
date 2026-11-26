import L from 'leaflet'
import { getCategory } from './categories'

const cache = new Map<string, L.DivIcon>()

export function pinIcon(categoryKey: string, override?: { emoji: string; color: string }) {
  const c = override ?? getCategory(categoryKey)
  const k = `${c.emoji}|${c.color}`
  let icon = cache.get(k)
  if (!icon) {
    icon = L.divIcon({
      className: 'adda-pin-wrap',
      html: `<div class="adda-pin" style="background:${c.color}"><span>${c.emoji}</span></div>`,
      iconSize: [42, 42],
      iconAnchor: [21, 50],
      popupAnchor: [0, -44],
    })
    cache.set(k, icon)
  }
  return icon
}
