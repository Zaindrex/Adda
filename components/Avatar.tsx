import { resolveAvatar } from '@/lib/avatars'

const COLORS = ['#FFC93C', '#FF7AC6', '#2EC4B6', '#5B6CFF', '#FF4D2E', '#9BF6A1']

export default function Avatar({
  name,
  url,
  size = 40,
}: {
  name?: string | null
  url?: string | null
  size?: number
}) {
  const letter = (name || '?').trim().charAt(0).toUpperCase()
  const color = COLORS[(letter.charCodeAt(0) || 0) % COLORS.length]
  const src = resolveAvatar(url)
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-ink font-display font-extrabold"
      style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}
    >
      {src ? (
        <img src={src} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
      ) : (
        letter
      )}
    </span>
  )
}
