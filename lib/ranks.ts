export const TIERS = [
  { min: 400, name: 'Sadak Samrat', emoji: '👑' },
  { min: 150, name: 'Nukkad Nawab', emoji: '🦚' },
  { min: 50, name: 'Mohalla Expert', emoji: '🔥' },
  { min: 20, name: 'Gali Ka Guide', emoji: '🧭' },
  { min: 0, name: 'Naya Khiladi', emoji: '🌱' },
]

export function tierFor(points: number) {
  return TIERS.find((t) => points >= t.min) ?? TIERS[TIERS.length - 1]
}

export function nextTier(points: number) {
  const higher = [...TIERS].reverse().find((t) => t.min > points)
  return higher ?? null
}

export function crownTitle(titlePref: string | null | undefined) {
  return `${titlePref || 'King'} of the Streets`
}

export const POINTS = { stall: 10, review: 2 }
