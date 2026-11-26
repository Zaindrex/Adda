// Timings are stored as "HH:MM-HH:MM" (24h) or "24x7". The DB enforces the same format.
export const TIMINGS_RE = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/

export function isValidTimings(t: string) {
  return t === '24x7' || TIMINGS_RE.test(t)
}

export type Period = 'subah' | 'dopahar' | 'shaam' | 'raat'

// Every hour of the day belongs to exactly one period, so "subah 6" / "shaam 5" is never ambiguous
export const PERIODS: { k: Period; l: string; emoji: string; hours: number[] }[] = [
  { k: 'subah', l: 'Subah', emoji: '🌅', hours: [4, 5, 6, 7, 8, 9, 10, 11] },
  { k: 'dopahar', l: 'Dopahar', emoji: '☀️', hours: [12, 13, 14, 15] },
  { k: 'shaam', l: 'Shaam', emoji: '🌆', hours: [16, 17, 18, 19] },
  { k: 'raat', l: 'Raat', emoji: '🌙', hours: [20, 21, 22, 23, 0, 1, 2, 3] },
]

export function periodOf(h24: number): Period {
  return PERIODS.find((p) => p.hours.includes(h24))!.k
}

export const h12 = (h24: number) => (h24 % 12 === 0 ? 12 : h24 % 12)

export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  const p = PERIODS.find((x) => x.k === periodOf(h))!
  return `${p.l} ${h12(h)}${m ? `:${String(m).padStart(2, '0')}` : ''} baje`
}

export function formatTimings(t: string | null | undefined) {
  if (!t) return null
  if (t === '24x7') return 'Open 24 hours'
  if (!TIMINGS_RE.test(t)) return null
  const [a, b] = t.split('-')
  return `${formatTime(a)} se ${formatTime(b)} tak`
}

const toMin = (x: string) => {
  const [h, m] = x.split(':').map(Number)
  return h * 60 + m
}

// Uses the viewer's local clock, so call it in the browser (not on the server).
export function isOpenNow(t: string | null | undefined, now = new Date()): boolean | null {
  if (!t) return null
  if (t === '24x7') return true
  if (!TIMINGS_RE.test(t)) return null
  const [a, b] = t.split('-').map(toMin)
  const n = now.getHours() * 60 + now.getMinutes()
  return a <= b ? n >= a && n < b : n >= a || n < b // handles late-night stalls like 8pm–2am
}
