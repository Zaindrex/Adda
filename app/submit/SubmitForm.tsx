'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { CATEGORIES, FOOD_TYPES, getCategory } from '@/lib/categories'
import { isValidTimings } from '@/lib/timings'
import { formatDistance } from '@/lib/map'
import type { LatLng } from '@/lib/types'
import StarInput from '@/components/StarInput'
import LocationPickerLoader from '@/components/LocationPickerLoader'
import CameraCapture from '@/components/CameraCapture'
import TimingsField from '@/components/TimingsField'

type Nearby = { id: string; name: string; category: string; status: string; dist_m: number; likely_duplicate: boolean }

const PRICES = ['₹', '₹₹', '₹₹₹']

function friendlyError(msg: string) {
  if (msg.includes('DUPLICATE:')) {
    const n = msg.split('DUPLICATE:')[1]?.trim()
    return `This adda is already on the map ("${n}"). Duplicates aren't allowed, so go rate the existing one!`
  }
  if (msg.includes('TOO_MANY_PENDING')) return 'You already have 10 requests pending. Give the admin some time 🙏'
  if (msg.includes('RATING_REQUIRED')) return 'Apni rating toh do! ⭐'
  if (msg.includes('NOT_LOGGED_IN')) return 'Pehle login karo.'
  if (msg.includes('BAD_PHOTO')) return 'Photo upload fail ho gaya. Phir se try karo.'
  return msg
}

export default function SubmitForm({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [landmark, setLandmark] = useState('')
  const [openT, setOpenT] = useState('')
  const [closeT, setCloseT] = useState('')
  const [allDay, setAllDay] = useState(false)
  const [price, setPrice] = useState('')
  const [foodType, setFoodType] = useState('')
  const [description, setDescription] = useState('')
  const [loc, setLoc] = useState<LatLng | null>(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [nearby, setNearby] = useState<Nearby[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [doneId, setDoneId] = useState<string | null>(null)

  // live duplicate check while the user fills the form
  useEffect(() => {
    if (!loc) return setNearby([])
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('find_nearby_stalls', {
        p_lat: loc.lat,
        p_lng: loc.lng,
        p_name: name.trim(),
        p_category: category,
      })
      setNearby((data as Nearby[] | null) ?? [])
    }, 500)
    return () => clearTimeout(t)
  }, [loc, name, category, supabase])

  const duplicate = nearby.find((n) => n.likely_duplicate)
  const cat = category ? getCategory(category) : null
  const timings = allDay ? '24x7' : openT && closeT ? `${openT}-${closeT}` : ''

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!photo) return setError('Click a live photo of the thela or shop 📸')
    if (name.trim().length < 2) return setError('Stall ka naam likho (e.g. "Sharma Ji Chai")')
    if (!category) return setError('Pick a category')
    if (!loc) return setError('Drop the pin on the map 📍')
    if (!rating) return setError('Apni rating toh do! ⭐')
    if (!allDay && (openT || closeT) && !(openT && closeT)) return setError('Timings: pick both opening and closing time 🕒')
    if (!allDay && openT && openT === closeT) return setError('Opening and closing time cannot be the same. Use "Open 24 hours" instead.')
    if (timings && !isValidTimings(timings)) return setError('Timings look wrong 🕒')
    if (duplicate) return setError(friendlyError(`DUPLICATE:${duplicate.name}`))

    setSubmitting(true)
    let path: string | null = null
    try {
      const blob = photo
      path = `${userId}/${crypto.randomUUID()}.jpg`
      const up = await supabase.storage.from('stall-photos').upload(path, blob, { contentType: 'image/jpeg' })
      if (up.error) throw up.error
      const {
        data: { publicUrl },
      } = supabase.storage.from('stall-photos').getPublicUrl(path)

      const { data, error } = await supabase.rpc('submit_stall', {
        p_name: name.trim(),
        p_category: category,
        p_description: description,
        p_photo_url: publicUrl,
        p_lat: loc.lat,
        p_lng: loc.lng,
        p_landmark: landmark,
        p_timings: timings,
        p_price_range: price,
        p_food_type: foodType,
        p_rating: rating,
        p_comment: comment,
      })
      if (error) throw error
      setDoneId(data as string)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      if (path) await supabase.storage.from('stall-photos').remove([path])
      setError(friendlyError((err as { message?: string })?.message ?? 'Kuch gadbad ho gayi'))
    } finally {
      setSubmitting(false)
    }
  }

  if (doneId) {
    return (
      <div className="pop mt-8 rotate-[-1deg] bg-haldi p-8 text-center">
        <div className="animate-wiggle text-7xl">🎉</div>
        <h2 className="mt-3 font-display text-4xl font-extrabold">Request bhej di!</h2>
        <p className="mx-auto mt-2 max-w-md text-lg">
          <b>{name}</b> is now waiting for an admin to approve it. Once it's approved it goes live on the map and you get <b>+10 points</b>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard" className="btn-ink">Track in dashboard</Link>
          <button onClick={() => window.location.reload()} className="btn-white">+ Add another</button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 grid gap-6 md:grid-cols-2">
      {/* LEFT */}
      <div className="space-y-6">
        <section className="pop p-5">
          <div className="flex items-center gap-3">
            <span className="step-num">1</span>
            <h2 className="font-display text-2xl font-extrabold">Live photo 📸</h2>
          </div>
          <div className="mt-4">
            <CameraCapture onCapture={setPhoto} />
          </div>
        </section>

        <section className="pop p-5">
          <div className="flex items-center gap-3">
            <span className="step-num">2</span>
            <h2 className="font-display text-2xl font-extrabold">Kahan hai? 📍</h2>
          </div>
          <div className="mt-4">
            <LocationPickerLoader value={loc} onChange={setLoc} emoji={cat?.emoji ?? '📍'} color={cat?.color ?? '#FF4D2E'} />
          </div>

          {nearby.length > 0 && (
            <div className={`mt-4 rounded-xl border-[3px] border-ink p-3 ${duplicate ? 'bg-masala/15' : 'bg-cream'}`}>
              <div className="font-display font-extrabold">
                {duplicate ? '🚫 Lagta hai ye adda pehle se hai!' : '👀 Paas mein ye addas already hain:'}
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {nearby.map((n) => (
                  <li key={n.id} className="flex items-center justify-between gap-2">
                    <span>
                      {getCategory(n.category).emoji} <b>{n.name}</b>{' '}
                      <span className="text-ink/60">· {formatDistance(n.dist_m)}</span>
                      {n.status === 'pending' && <span className="ml-1 rounded bg-haldi px-1 text-xs font-bold">pending</span>}
                    </span>
                    {n.status === 'approved' && (
                      <Link href={`/stall/${n.id}`} target="_blank" className="shrink-0 font-bold underline">
                        Rate it →
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
              {duplicate && (
                <p className="mt-2 text-sm">
                  Duplicates aren't allowed. If it's actually a different stall, give it a more specific name or fix the pin.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* RIGHT */}
      <div className="space-y-6">
        <section className="pop p-5">
          <div className="flex items-center gap-3">
            <span className="step-num">3</span>
            <h2 className="font-display text-2xl font-extrabold">Details 📝</h2>
          </div>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="name">Stall ka naam *</label>
              <input id="name" className="input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder='e.g. "Sharma Ji Ki Chai" or "Momos Bhaiya"' />
            </div>
            <div>
              <span className="label">Category *</span>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    type="button"
                    key={c.key}
                    onClick={() => setCategory(c.key)}
                    className={`chip ${category === c.key ? 'chip-on' : ''}`}
                    style={category === c.key ? undefined : { background: c.color }}
                  >
                    {c.emoji} {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="landmark">Landmark</label>
              <input id="landmark" className="input" maxLength={120} value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="e.g. Metro gate 2 ke saamne" />
            </div>
            <TimingsField open={openT} close={closeT} allDay={allDay} onOpen={setOpenT} onClose={setCloseT} onAllDay={setAllDay} />
            <div>
              <div>
                <span className="label">Price</span>
                <div className="flex gap-2">
                  {PRICES.map((p) => (
                    <button type="button" key={p} onClick={() => setPrice(price === p ? '' : p)} className={`chip flex-1 justify-center ${price === p ? 'chip-on' : ''}`}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <span className="label">Veg / Non-veg</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(FOOD_TYPES).map(([k, l]) => (
                  <button type="button" key={k} onClick={() => setFoodType(foodType === k ? '' : k)} className={`chip ${foodType === k ? 'chip-on' : ''}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="desc">What's special?</label>
              <textarea id="desc" rows={3} maxLength={500} className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Kadak adrak chai, bun maska must try…" />
            </div>
          </div>
        </section>

        <section className="pop bg-gulabi/30 p-5">
          <div className="flex items-center gap-3">
            <span className="step-num">4</span>
            <h2 className="font-display text-2xl font-extrabold">Tumhari rating ⭐</h2>
          </div>
          <div className="mt-4 space-y-3">
            <StarInput value={rating} onChange={setRating} />
            <textarea rows={2} maxLength={500} className="input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ek line ka review (optional)" />
          </div>
        </section>

        {error && <p className="rounded-xl border-[3px] border-ink bg-masala p-3 font-bold text-white">{error}</p>}

        <button disabled={submitting || !!duplicate} className="btn-masala w-full py-4 text-xl">
          {submitting ? '⏳ Bhej rahe hain…' : '🚀 Send for approval'}
        </button>
      </div>
    </form>
  )
}
