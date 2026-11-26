import Link from 'next/link'
import { getCategory } from '@/lib/categories'
import Stars from './Stars'

type Props = {
  id: string
  name: string
  category: string
  photo_url: string
  landmark: string | null
  avg_rating: number
  review_count: number
}

export default function StallCard({ s, tilt = 0 }: { s: Props; tilt?: number }) {
  const cat = getCategory(s.category)
  return (
    <Link
      href={`/stall/${s.id}`}
      className="pop group block overflow-hidden transition-transform hover:-translate-y-1 hover:rotate-0 hover:shadow-pop-lg"
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden border-b-[3px] border-ink bg-cream">
        <img src={s.photo_url} alt={s.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        <span className="sticker absolute left-2 top-2 px-2 py-0.5 text-xs" style={{ background: cat.color }}>
          {cat.emoji} {cat.label}
        </span>
      </div>
      <div className="p-3">
        <div className="truncate font-display text-lg font-extrabold">{s.name}</div>
        {s.landmark && <div className="truncate text-sm text-ink/60">📍 {s.landmark}</div>}
        <div className="mt-1">
          <Stars value={s.avg_rating} count={s.review_count} size="sm" />
        </div>
      </div>
    </Link>
  )
}
