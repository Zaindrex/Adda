// Predefined cartoon avatars (DiceBear "Avataaars" style — free for personal & commercial use).
// Users pick one; we store "preset:<id>" in profiles.avatar_url and serve the SVG from /avatar/<id>.
export type AvatarPreset = { id: string; name: string; gender: 'm' | 'f' }

export const AVATARS: AvatarPreset[] = [
  { id: 'raju', name: 'Raju', gender: 'm' },
  { id: 'sardarji', name: 'Sardar ji', gender: 'm' },
  { id: 'chotu', name: 'Chotu', gender: 'm' },
  { id: 'bhaiya', name: 'Bhaiya', gender: 'm' },
  { id: 'rocky', name: 'Rocky', gender: 'm' },
  { id: 'professor', name: 'Professor', gender: 'm' },
  { id: 'rasta', name: 'Rasta', gender: 'm' },
  { id: 'hero', name: 'Hero', gender: 'm' },
  { id: 'priya', name: 'Priya', gender: 'f' },
  { id: 'zoya', name: 'Zoya', gender: 'f' },
  { id: 'meera', name: 'Meera', gender: 'f' },
  { id: 'anjali', name: 'Anjali', gender: 'f' },
  { id: 'simran', name: 'Simran', gender: 'f' },
  { id: 'kavya', name: 'Kavya', gender: 'f' },
  { id: 'rani', name: 'Rani', gender: 'f' },
  { id: 'tara', name: 'Tara', gender: 'f' },
]

export const isPresetId = (id: string) => AVATARS.some((a) => a.id === id)

export const avatarSrc = (id: string) => `/avatar/${id}`

// Turns whatever is stored in profiles.avatar_url into an <img> src
export function resolveAvatar(url: string | null | undefined) {
  if (!url) return null
  if (url.startsWith('preset:')) {
    const id = url.slice(7)
    return isPresetId(id) ? avatarSrc(id) : null
  }
  return url
}
