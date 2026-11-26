import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getCategory } from '@/lib/categories'
import { crownTitle, tierFor, POINTS } from '@/lib/ranks'
import Avatar from '@/components/Avatar'
import Stars from '@/components/Stars'

export const metadata = { title: 'Leaderboard — Adda' }

type Person = {
  id: string
  display_name: string | null
  avatar_url: string | null
  title_pref: string
  stalls_added: number
  reviews_written: number
  points: number
}

type StallRow = {
  id: string
  name: string
  category: string
  photo_url: string
  landmark: string | null
  avg_rating: number
  review_count: number
}

// Bayesian average: a stall with one 5★ shouldn't beat one with fifty 4.8★
function score(s: StallRow) {
  const C = 3
  const m = 3.5
  return (C * m + s.avg_rating * s.review_count) / (C + s.review_count)
}

export default async function Leaderboard({ searchParams }: { searchParams: { tab?: string } }) {
  const tab = searchParams.tab === 'stalls' ? 'stalls' : 'people'
  const supabase = createClient()

  let people: Person[] = []
  let stalls: StallRow[] = []
  if (tab === 'people') {
    const { data } = await supabase
      .from('leaderboard')
      .select('*')
      .gt('points', 0)
      .order('points', { ascending: false })
      .order('stalls_added', { ascending: false })
      .limit(50)
    people = (data ?? []) as Person[]
  } else {
    const { data } = await supabase
      .from('stall_cards')
      .select('id,name,category,photo_url,landmark,avg_rating,review_count')
      .eq('status', 'approved')
      .gte('review_count', 1)
      .order('review_count', { ascending: false })
      .limit(300)
    stalls = ((data ?? []) as StallRow[]).sort((a, b) => score(b) - score(a)).slice(0, 25)
  }

  const [first, second, third, ...rest] = people
  const podium = [
    { p: second, place: 2, h: 'h-32', bg: 'bg-white', medal: '🥈' },
    { p: first, place: 1, h: 'h-44', bg: 'bg-haldi', medal: '👑' },
    { p: third, place: 3, h: 'h-24', bg: 'bg-gulabi', medal: '🥉' },
  ]

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="text-center">
        <span className="sticker rotate-2 bg-masala text-sm text-white">Sadak ke Shehenshah</span>
        <h1 className="mt-4 font-display text-5xl font-extrabold leading-none md:text-7xl">Leaderboard 👑</h1>
        <p className="mt-3 text-lg text-ink/70">
          +{POINTS.stall} for every approved adda · +{POINTS.review} for every review
        </p>
        <div className="mt-6 inline-flex gap-2">
          <Link href="/leaderboard" className={`chip text-base ${tab === 'people' ? 'chip-on' : ''}`}>🧑‍🤝‍🧑 Street Royals</Link>
          <Link href="/leaderboard?tab=stalls" className={`chip text-base ${tab === 'stalls' ? 'chip-on' : ''}`}>🔥 Top Addas</Link>
        </div>
      </div>

      {tab === 'people' && (
        <>
          {people.length === 0 ? (
            <div className="pop mx-auto mt-10 max-w-md p-8 text-center">
              <div className="text-6xl">🪑</div>
              <p className="mt-3 font-display text-xl font-extrabold">The throne is empty!</p>
              <p className="mt-1">Add the first adda and claim the crown.</p>
              <Link href="/submit" className="btn-haldi mt-4">+ Add an Adda</Link>
            </div>
          ) : (
            <>
              <div className="mt-12 grid grid-cols-3 items-end gap-3 md:gap-6">
                {podium.map(({ p, place, h, bg, medal }) =>
                  p ? (
                    <div key={place} className="flex flex-col items-center text-center">
                      <div className={`text-4xl ${place === 1 ? 'animate-wiggle text-6xl' : ''}`}>{medal}</div>
                      <Avatar name={p.display_name} url={p.avatar_url} size={place === 1 ? 88 : 64} />
                      <div className="mt-2 max-w-full truncate font-display text-lg font-extrabold">{p.display_name ?? 'Anonymous'}</div>
                      {place === 1 && <div className="sticker mt-1 -rotate-2 bg-masala px-2 text-xs text-white">{crownTitle(p.title_pref)}</div>}
                      <div className="text-sm font-bold">{p.points} pts</div>
                      <div className={`pop mt-3 flex w-full items-start justify-center pt-3 font-display text-4xl font-extrabold ${h} ${bg}`}>
                        {place}
                      </div>
                    </div>
                  ) : (
                    <div key={place} />
                  ),
                )}
              </div>

              {rest.length > 0 && (
                <ol className="pop mt-10 divide-y-[3px] divide-ink overflow-hidden">
                  {rest.map((p, i) => {
                    const t = tierFor(p.points)
                    return (
                      <li key={p.id} className="flex items-center gap-3 p-3 hover:bg-haldi/30">
                        <span className="w-8 text-center font-display text-xl font-extrabold">{i + 4}</span>
                        <Avatar name={p.display_name} url={p.avatar_url} size={40} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold">{p.display_name ?? 'Anonymous'}</div>
                          <div className="text-xs font-bold text-ink/60">
                            {t.emoji} {t.name} · {p.stalls_added} addas · {p.reviews_written} reviews
                          </div>
                        </div>
                        <span className="sticker bg-haldi px-2 py-0.5 text-sm">{p.points}</span>
                      </li>
                    )
                  })}
                </ol>
              )}
            </>
          )}
        </>
      )}

      {tab === 'stalls' && (
        <ol className="mt-10 space-y-3">
          {stalls.length === 0 && <li className="pop p-6 text-center font-bold">No rated addas yet.</li>}
          {stalls.map((s, i) => {
            const c = getCategory(s.category)
            return (
              <li key={s.id}>
                <Link href={`/stall/${s.id}`} className="pop flex items-center gap-4 p-3 transition-transform hover:-translate-y-0.5">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[3px] border-ink font-display text-xl font-extrabold ${i === 0 ? 'bg-haldi' : i < 3 ? 'bg-gulabi' : 'bg-white'}`}>
                    {i + 1}
                  </span>
                  <img src={s.photo_url} alt="" className="h-16 w-16 shrink-0 rounded-xl border-[3px] border-ink object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-lg font-extrabold">{s.name}</div>
                    <div className="truncate text-sm">
                      {c.emoji} {c.label}
                      {s.landmark ? ` · ${s.landmark}` : ''}
                    </div>
                    <Stars value={s.avg_rating} count={s.review_count} size="sm" />
                  </div>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </main>
  )
}
