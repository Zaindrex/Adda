import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getUserAndProfile } from '@/lib/supabase/server'
import { getCategory } from '@/lib/categories'
import { crownTitle, nextTier, tierFor, POINTS } from '@/lib/ranks'
import Avatar from '@/components/Avatar'
import Stars from '@/components/Stars'
import ProfileForm from './ProfileForm'
import DeletePendingButton from './DeletePendingButton'
import AccountCard from './AccountCard'

export const metadata = { title: 'Dashboard — Adda' }

const STATUS = {
  pending: { t: '⏳ Pending', c: 'bg-haldi' },
  approved: { t: '✅ Live', c: 'bg-pudina' },
  rejected: { t: '❌ Rejected', c: 'bg-masala text-white' },
} as const

export default async function Dashboard() {
  const { supabase, user, profile } = await getUserAndProfile()
  if (!user) redirect('/login?next=/dashboard')

  const [{ data: me }, { data: stalls }, { data: reviews }] = await Promise.all([
    supabase.from('leaderboard').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('stall_cards').select('*').eq('submitted_by', user.id).order('created_at', { ascending: false }),
    supabase
      .from('reviews')
      .select('id, rating, comment, created_at, stalls(id, name, category)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30),
  ])
  const points = me?.points ?? 0
  const { count: above } = await supabase.from('leaderboard').select('id', { count: 'exact', head: true }).gt('points', points)
  const rank = (above ?? 0) + 1
  const tier = tierFor(points)
  const nt = nextTier(points)
  const pending = (stalls ?? []).filter((s) => s.status === 'pending').length

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <div className="pop bg-haldi p-4 sm:p-6">
          <div className="flex items-center gap-4">
            <Avatar name={profile?.display_name} url={profile?.avatar_url} size={72} />
            <div className="min-w-0">
              <div className="break-words font-display text-2xl font-extrabold leading-tight sm:text-3xl">{profile?.display_name ?? 'You'}</div>
              <div className="font-bold">
                {tier.emoji} {tier.name} · #{rank} on the streets
              </div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[
              { v: points, l: 'points' },
              { v: me?.stalls_added ?? 0, l: 'addas live' },
              { v: me?.reviews_written ?? 0, l: 'reviews' },
            ].map((x) => (
              <div key={x.l} className="rounded-xl border-[3px] border-ink bg-white p-2 sm:p-3">
                <div className="font-display text-2xl font-extrabold sm:text-3xl">{x.v}</div>
                <div className="text-[11px] font-bold uppercase sm:text-xs">{x.l}</div>
              </div>
            ))}
          </div>
          {nt && (
            <div className="mt-5">
              <div className="flex justify-between text-sm font-bold">
                <span>Next: {nt.emoji} {nt.name}</span>
                <span>{nt.min - points} pts to go</span>
              </div>
              <div className="mt-1 h-4 overflow-hidden rounded-full border-[3px] border-ink bg-white">
                <div className="h-full bg-masala" style={{ width: `${Math.min(100, (points / nt.min) * 100)}%` }} />
              </div>
            </div>
          )}
          <p className="mt-4 text-sm">
            +{POINTS.stall} per approved adda · +{POINTS.review} per review. Rank #1 gets crowned <b>{crownTitle(profile?.title_pref)}</b> 👑
          </p>
        </div>

        <ProfileForm userId={user.id} initialName={profile?.display_name ?? ''} initialTitle={profile?.title_pref ?? 'King'} initialAvatar={profile?.avatar_url ?? null} />
      </div>

      <AccountCard
        email={user.email ?? ''}
        providers={((user.app_metadata?.providers as string[] | undefined) ?? [user.app_metadata?.provider ?? 'email']).filter(Boolean)}
        joined={new Date(user.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
      />

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-3xl font-extrabold">
            Mere addas {pending > 0 && <span className="sticker ml-2 bg-haldi text-base">{pending} pending</span>}
          </h2>
          <Link href="/submit" className="btn-masala">+ Add another</Link>
        </div>
        {(stalls ?? []).length === 0 ? (
          <div className="pop mt-4 p-6 text-center">
            <div className="text-5xl">🛺</div>
            <p className="mt-2 font-bold">You haven't added any adda yet. Your favourite tapri is waiting!</p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {(stalls ?? []).map((s) => {
              const st = STATUS[s.status as keyof typeof STATUS]
              return (
                <li key={s.id} className="pop flex gap-3 p-3 sm:gap-4">
                  <img src={s.photo_url} alt="" className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-xl border-[3px] border-ink object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/stall/${s.id}`} className="truncate font-display text-lg font-extrabold hover:underline">
                        {getCategory(s.category).emoji} {s.name}
                      </Link>
                      <span className={`shrink-0 rounded-md border-2 border-ink px-2 py-0.5 text-xs font-bold ${st.c}`}>{st.t}</span>
                    </div>
                    <Stars value={s.avg_rating} count={s.review_count} size="sm" />
                    {s.status === 'rejected' && s.rejection_reason && <p className="mt-1 text-sm text-masala">Reason: {s.rejection_reason}</p>}
                    {s.status === 'pending' && <DeletePendingButton id={s.id} photoUrl={s.photo_url} />}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-3xl font-extrabold">Meri reviews</h2>
        {(reviews ?? []).length === 0 ? (
          <p className="mt-3 text-ink/60">No reviews yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {(reviews ?? []).map((r) => {
              const st = r.stalls as unknown as { id: string; name: string; category: string } | null
              return (
                <li key={r.id} className="pop p-4">
                  {st && (
                    <Link href={`/stall/${st.id}`} className="font-display font-extrabold hover:underline">
                      {getCategory(st.category).emoji} {st.name}
                    </Link>
                  )}
                  <div>
                    <Stars value={r.rating} size="sm" />
                  </div>
                  {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}
