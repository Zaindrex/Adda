import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getUserAndProfile } from '@/lib/supabase/server'
import { FOOD_TYPES, getCategory } from '@/lib/categories'
import { formatDistance } from '@/lib/map'
import { formatTimings } from '@/lib/timings'
import type { Stall } from '@/lib/types'
import Stars from '@/components/Stars'
import AdminStallActions from './AdminStallActions'
import ResolveReportButton from './ResolveReportButton'

export const metadata = { title: 'Admin — Adda' }

const TABS = [
  { k: 'pending', l: '⏳ Pending' },
  { k: 'approved', l: '✅ Live' },
  { k: 'rejected', l: '❌ Rejected' },
  { k: 'reports', l: '🚩 Reports' },
]

const REPORT_LABEL: Record<string, string> = {
  moved: '🚚 Moved',
  closed: '🔒 Closed',
  wrong_info: '✏️ Wrong info',
  duplicate: '👯 Duplicate',
  inappropriate: '⚠️ Inappropriate',
}

type Nearby = { id: string; name: string; status: string; dist_m: number; likely_duplicate: boolean }

export default async function AdminPage({ searchParams }: { searchParams: { tab?: string } }) {
  const { supabase, user, profile } = await getUserAndProfile()
  if (!user) redirect('/login?next=/admin')
  if (profile?.role !== 'admin') notFound()

  const tab = TABS.some((t) => t.k === searchParams.tab) ? searchParams.tab! : 'pending'

  const count = (status: string) => supabase.from('stalls').select('id', { count: 'exact', head: true }).eq('status', status)
  const [p, a, r, users, reviews, openReports] = await Promise.all([
    count('pending'),
    count('approved'),
    count('rejected'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('reviews').select('id', { count: 'exact', head: true }),
    supabase.from('reports').select('id', { count: 'exact', head: true }).eq('resolved', false),
  ])
  const counts: Record<string, number> = { pending: p.count ?? 0, approved: a.count ?? 0, rejected: r.count ?? 0, reports: openReports.count ?? 0 }

  let stalls: Stall[] = []
  let nearbyMap: Record<string, Nearby[]> = {}
  let reports: {
    id: string
    reason: string
    note: string | null
    created_at: string
    stalls: { id: string; name: string; photo_url: string; status: string } | null
    profiles: { display_name: string | null } | null
  }[] = []

  if (tab === 'reports') {
    const { data } = await supabase
      .from('reports')
      .select('id, reason, note, created_at, stalls(id, name, photo_url, status), profiles(display_name)')
      .eq('resolved', false)
      .order('created_at', { ascending: false })
      .limit(100)
    reports = (data ?? []) as unknown as typeof reports
  } else {
    const { data } = await supabase
      .from('stall_cards')
      .select('*')
      .eq('status', tab)
      .order('created_at', { ascending: tab === 'pending' })
      .limit(100)
    stalls = (data ?? []) as Stall[]
    if (tab === 'pending') {
      const results = await Promise.all(
        stalls.map((s) =>
          supabase.rpc('find_nearby_stalls', { p_lat: s.lat, p_lng: s.lng, p_name: s.name, p_category: s.category, p_exclude: s.id }),
        ),
      )
      nearbyMap = Object.fromEntries(stalls.map((s, i) => [s.id, (results[i].data as Nearby[] | null) ?? []]))
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <span className="sticker -rotate-2 bg-ink text-sm text-cream">🛡️ Admin only</span>
      <h1 className="mt-3 font-display text-5xl font-extrabold">Adda Control Room</h1>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { v: counts.pending, l: 'Pending', bg: 'bg-haldi' },
          { v: counts.approved, l: 'Live addas', bg: 'bg-pudina' },
          { v: users.count ?? 0, l: 'Users', bg: 'bg-gulabi' },
          { v: reviews.count ?? 0, l: 'Reviews', bg: 'bg-white' },
          { v: counts.reports, l: 'Open reports', bg: 'bg-masala text-white' },
        ].map((x) => (
          <div key={x.l} className={`pop ${x.bg} p-4`}>
            <div className="font-display text-4xl font-extrabold">{x.v}</div>
            <div className="text-sm font-bold uppercase">{x.l}</div>
          </div>
        ))}
      </div>

      <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Link key={t.k} href={`/admin?tab=${t.k}`} className={`chip text-base ${tab === t.k ? 'chip-on' : ''}`}>
            {t.l} <span className="opacity-70">({counts[t.k]})</span>
          </Link>
        ))}
      </div>

      {tab !== 'reports' && (
        <ul className="mt-6 space-y-4">
          {stalls.length === 0 && <li className="pop p-6 text-center font-bold">Sab clear! Nothing here 🎉</li>}
          {stalls.map((s) => {
            const cat = getCategory(s.category)
            const nearby = nearbyMap[s.id] ?? []
            return (
              <li key={s.id} className="pop grid gap-4 p-4 md:grid-cols-[180px_1fr_auto]">
                <a href={s.photo_url} target="_blank" rel="noreferrer">
                  <img src={s.photo_url} alt="" className="aspect-square w-full rounded-xl border-[3px] border-ink object-cover" />
                </a>
                <div className="min-w-0">
                  <Link href={`/stall/${s.id}`} className="font-display text-2xl font-extrabold hover:underline">
                    {s.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-2 text-sm">
                    <span className="chip" style={{ background: cat.color }}>{cat.emoji} {cat.label}</span>
                    {s.price_range && <span className="chip">{s.price_range}</span>}
                    {s.food_type && <span className="chip">{FOOD_TYPES[s.food_type]}</span>}
                    {formatTimings(s.timings) && <span className="chip">🕒 {formatTimings(s.timings)}</span>}
                  </div>
                  {s.landmark && <p className="mt-2">📍 {s.landmark}</p>}
                  {s.description && <p className="mt-1 text-sm text-ink/70">{s.description}</p>}
                  <p className="mt-2 text-sm">
                    By <b>{s.submitter_name ?? 'unknown'}</b> · {new Date(s.created_at).toLocaleString('en-IN')} ·{' '}
                    <a className="font-bold underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lng}#map=19/${s.lat}/${s.lng}`}>
                      View pin ({s.lat.toFixed(5)}, {s.lng.toFixed(5)})
                    </a>
                  </p>
                  <div className="mt-1">
                    <Stars value={s.avg_rating} count={s.review_count} size="sm" />
                  </div>
                  {s.rejection_reason && <p className="mt-1 text-sm font-bold text-masala">Reason: {s.rejection_reason}</p>}
                  {nearby.length > 0 && (
                    <div className={`mt-3 rounded-lg border-2 border-ink p-2 text-sm ${nearby.some((n) => n.likely_duplicate) ? 'bg-masala/15' : 'bg-cream'}`}>
                      <b>{nearby.some((n) => n.likely_duplicate) ? '⚠️ Possible duplicate nearby:' : 'Nearby addas:'}</b>{' '}
                      {nearby.map((n) => (
                        <Link key={n.id} href={`/stall/${n.id}`} className="mr-2 underline">
                          {n.name} ({formatDistance(n.dist_m)}, {n.status})
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <AdminStallActions id={s.id} status={s.status} photoUrl={s.photo_url} />
              </li>
            )
          })}
        </ul>
      )}

      {tab === 'reports' && (
        <ul className="mt-6 space-y-3">
          {reports.length === 0 && <li className="pop p-6 text-center font-bold">No open reports 🙌</li>}
          {reports.map((rep) => (
            <li key={rep.id} className="pop flex flex-wrap items-center gap-4 p-4">
              {rep.stalls && <img src={rep.stalls.photo_url} alt="" className="h-16 w-16 rounded-lg border-[3px] border-ink object-cover" />}
              <div className="min-w-0 flex-1">
                {rep.stalls ? (
                  <Link href={`/stall/${rep.stalls.id}`} className="font-display text-lg font-extrabold hover:underline">
                    {rep.stalls.name}
                  </Link>
                ) : (
                  <span className="font-bold">Deleted stall</span>
                )}
                <div className="text-sm">
                  <b>{REPORT_LABEL[rep.reason] ?? rep.reason}</b> · by {rep.profiles?.display_name ?? 'someone'} ·{' '}
                  {new Date(rep.created_at).toLocaleDateString('en-IN')}
                </div>
                {rep.note && <p className="text-sm text-ink/70">“{rep.note}”</p>}
              </div>
              <ResolveReportButton id={rep.id} stall={rep.stalls ? { id: rep.stalls.id, photoUrl: rep.stalls.photo_url } : null} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
