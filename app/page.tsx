import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import MapLoader from '@/components/MapLoader'
import StallCard from '@/components/StallCard'
import { CATEGORIES } from '@/lib/categories'
import type { StallPin } from '@/lib/types'

export default async function Home() {
  const supabase = createClient()
  const [{ data: pins }, { data: recent }, { count: reviewCount }] = await Promise.all([
    supabase
      .from('stall_cards')
      .select('id,name,category,lat,lng,photo_url,landmark,avg_rating,review_count')
      .eq('status', 'approved')
      .limit(3000),
    supabase
      .from('stall_cards')
      .select('id,name,category,photo_url,landmark,avg_rating,review_count')
      .eq('status', 'approved')
      .order('approved_at', { ascending: false })
      .limit(8),
    supabase.from('reviews').select('id', { count: 'exact', head: true }),
  ])

  const stalls = (pins ?? []) as StallPin[]
  const tilts = [-2, 1.5, -1, 2, -1.5, 1, -2, 1.5]

  return (
    <main>
      {/* HERO */}
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-6 pt-10 md:grid-cols-[1.25fr_1fr]">
        <div>
          <span className="sticker -rotate-3 bg-gulabi text-sm">Google Maps pe nahi milega 🤫</span>
          <h1 className="mt-5 font-display text-[2.9rem] font-extrabold leading-[0.95] tracking-tight sm:text-[3.4rem] md:text-[5.5rem]">
            Gali ka{' '}
            <span className="inline-block rotate-1 rounded-2xl border-[3px] border-ink bg-haldi px-3 shadow-pop">swaad</span>
          </h1>
          <p className="mt-6 max-w-md text-base sm:text-lg">
            Thele wale, chai ki tapri, momos ka kona: the tiny legends too small for Google. <b>Find them. Add them. Rate them.</b>{' '}
            Become the <b>King or Queen of the Streets</b>. 👑
          </p>
          <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
            <Link href="/submit" className="btn-masala px-5 py-3 text-lg">
              + Add an Adda
            </Link>
            <Link href="#map" className="btn-white px-5 py-3 text-lg">
              🗺️ Explore map
            </Link>
          </div>
        </div>

        <div className="relative hidden h-80 md:block">
          <div className="pop absolute left-6 top-2 w-56 rotate-[-6deg] animate-floaty bg-haldi p-5">
            <div className="font-display text-6xl font-extrabold">{stalls.length}</div>
            <div className="font-display text-lg font-bold">addas live 🔥</div>
          </div>
          <div className="pop absolute right-2 top-24 w-52 rotate-[5deg] bg-pudina p-5 [animation-delay:1s] animate-floaty">
            <div className="font-display text-6xl font-extrabold">{reviewCount ?? 0}</div>
            <div className="font-display text-lg font-bold">reviews ⭐</div>
          </div>
          <div className="pop absolute bottom-0 left-16 rotate-[-2deg] bg-white px-5 py-3 font-hindi text-3xl [animation-delay:2s] animate-floaty">
            अपना अड्डा ☕
          </div>
        </div>
      </section>

      {/* TICKER */}
      <div className="overflow-hidden border-y-[3px] border-ink bg-ink py-3 text-cream">
        <div className="flex w-max animate-marquee gap-8 whitespace-nowrap font-display text-xl font-extrabold">
          {[...CATEGORIES, ...CATEGORIES].map((c, i) => (
            <span key={i} className="flex items-center gap-2">
              <span className="text-2xl">{c.emoji}</span> {c.label} <span className="text-haldi">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* MAP */}
      <section id="map" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-8">
        <div className="pop h-[60vh] min-h-[380px] overflow-hidden sm:h-[72vh] sm:min-h-[440px]">
          <MapLoader stalls={stalls} />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 py-6">
        <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Kaise kaam karta hai?</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {[
            { n: 1, t: 'Spot it 📸', d: 'Standing at your favourite thela? Click a photo. Your location is picked up automatically.', bg: 'bg-haldi' },
            { n: 2, t: 'Rate it ⭐', d: 'Give your own rating and a quick review. Duplicates get blocked, so every adda is on the map only once.', bg: 'bg-gulabi' },
            { n: 3, t: 'Rule the streets 👑', d: 'Once an admin approves it, it goes live. Earn points and climb the leaderboard.', bg: 'bg-pudina' },
          ].map((s, i) => (
            <div key={s.n} className={`pop ${s.bg} p-5`} style={{ transform: `rotate(${[-1, 1, -0.5][i]}deg)` }}>
              <div className="step-num bg-white">{s.n}</div>
              <div className="mt-3 font-display text-2xl font-extrabold">{s.t}</div>
              <p className="mt-1">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* RECENT */}
      {recent && recent.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Taaza on the street 🆕</h2>
            <Link href="/leaderboard?tab=stalls" className="font-bold underline decoration-2 underline-offset-4">
              Top rated →
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {recent.map((s, i) => (
              <StallCard key={s.id} s={s} tilt={tilts[i % tilts.length]} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
