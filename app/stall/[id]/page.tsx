import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { FOOD_TYPES, getCategory } from '@/lib/categories'
import { formatTimings } from '@/lib/timings'
import type { Stall } from '@/lib/types'
import Stars from '@/components/Stars'
import Avatar from '@/components/Avatar'
import OpenNow from '@/components/OpenNow'
import ReviewForm from './ReviewForm'
import ReportButton from './ReportButton'
import ShareButton from './ShareButton'
import Directions from './Directions'

type Review = {
  id: string
  rating: number
  comment: string | null
  created_at: string
  user_id: string
  profiles: { display_name: string | null; avatar_url: string | null } | null
}

export async function generateMetadata({ params }: { params: { id: string } }) {
  const supabase = createClient()
  const { data } = await supabase.from('stalls').select('name, landmark').eq('id', params.id).maybeSingle()
  return { title: data ? `${data.name} — Adda` : 'Adda' }
}

export default async function StallPage({ params, searchParams }: { params: { id: string }; searchParams: { go?: string } }) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data } = await supabase.from('stall_cards').select('*').eq('id', params.id).maybeSingle()
  if (!data) notFound()
  const stall = data as Stall

  const { data: rv } = await supabase
    .from('reviews')
    .select('id, rating, comment, created_at, user_id, profiles(display_name, avatar_url)')
    .eq('stall_id', stall.id)
    .order('created_at', { ascending: false })
  const reviews = (rv ?? []) as unknown as Review[]
  const mine = user ? reviews.find((r) => r.user_id === user.id) ?? null : null
  const cat = getCategory(stall.category)
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.rating === n).length }))
  const canReview = !!user && (stall.status === 'approved' || stall.submitted_by === user.id)

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      {stall.status !== 'approved' && (
        <div className={`mb-6 rounded-xl border-[3px] border-ink p-4 font-bold ${stall.status === 'pending' ? 'bg-haldi' : 'bg-masala text-white'}`}>
          {stall.status === 'pending'
            ? '⏳ This adda is waiting for admin approval. Only you (and admins) can see it right now.'
            : `❌ Rejected${stall.rejection_reason ? `: ${stall.rejection_reason}` : ''}`}
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        <div className="pop rotate-[-1.5deg] overflow-hidden">
          <img src={stall.photo_url} alt={stall.name} className="aspect-[4/3] w-full object-cover" />
        </div>

        <div>
          <span className="sticker rotate-[-2deg] text-sm" style={{ background: cat.color }}>
            {cat.emoji} {cat.label}
          </span>
          <h1 className="mt-3 font-display text-5xl font-extrabold leading-none">{stall.name}</h1>
          {stall.landmark && <p className="mt-2 text-lg">📍 {stall.landmark}</p>}
          <div className="mt-3">
            <Stars value={stall.avg_rating} count={stall.review_count} size="lg" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {stall.price_range && <span className="chip">{stall.price_range}</span>}
            {stall.food_type && <span className="chip">{FOOD_TYPES[stall.food_type]}</span>}
            {formatTimings(stall.timings) && <span className="chip">🕒 {formatTimings(stall.timings)}</span>}
            <OpenNow timings={stall.timings} />
          </div>
          {stall.description && <p className="mt-4 text-lg">{stall.description}</p>}
          <p className="mt-3 text-sm text-ink/60">Added by {stall.submitter_name ?? 'someone'} 🙌</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/stall/${stall.id}?go=1#directions`} className="btn-masala">
              🧭 Directions
            </Link>
            <ShareButton name={stall.name} />
            {user && stall.status === 'approved' && <ReportButton stallId={stall.id} />}
          </div>

          <div className="mt-6">
            <Directions lat={stall.lat} lng={stall.lng} category={stall.category} autoStart={searchParams.go === '1'} />
          </div>
        </div>
      </div>

      {/* REVIEWS */}
      <section className="mt-12 grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <div className="pop p-5">
            <h2 className="font-display text-2xl font-extrabold">Rating breakdown</h2>
            <div className="mt-3 space-y-1.5">
              {dist.map(({ n, c }) => (
                <div key={n} className="flex items-center gap-2 text-sm font-bold">
                  <span className="w-6">{n}★</span>
                  <div className="h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-cream">
                    <div className="h-full bg-haldi" style={{ width: `${reviews.length ? (c / reviews.length) * 100 : 0}%` }} />
                  </div>
                  <span className="w-6 text-right">{c}</span>
                </div>
              ))}
            </div>
          </div>

          {canReview ? (
            <ReviewForm stallId={stall.id} existing={mine ? { rating: mine.rating, comment: mine.comment ?? '' } : null} />
          ) : !user ? (
            <div className="pop bg-haldi p-5">
              <div className="font-display text-xl font-extrabold">Khaaya hai yahan?</div>
              <p className="mt-1">Login to rate this adda and earn points.</p>
              <Link href={`/login?next=/stall/${stall.id}`} className="btn-ink mt-3">Login to review</Link>
            </div>
          ) : null}
        </div>

        <div>
          <h2 className="font-display text-3xl font-extrabold">Log kya bolte hain 💬</h2>
          {reviews.length === 0 && <p className="mt-3 text-ink/60">No reviews yet. Be the first!</p>}
          <ul className="mt-4 space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="pop p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={r.profiles?.display_name} url={r.profiles?.avatar_url} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">
                      {r.profiles?.display_name ?? 'Anonymous'}
                      {r.user_id === stall.submitted_by && (
                        <span className="ml-2 rounded bg-pudina px-1.5 py-0.5 text-xs">Discovered it</span>
                      )}
                    </div>
                    <Stars value={r.rating} size="sm" />
                  </div>
                  <span className="text-xs text-ink/50">{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                </div>
                {r.comment && <p className="mt-2">{r.comment}</p>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  )
}
