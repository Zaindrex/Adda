'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AVATARS, avatarSrc } from '@/lib/avatars'
import Avatar from '@/components/Avatar'

const TITLES = [
  { k: 'King', l: '🤴 King' },
  { k: 'Queen', l: '👸 Queen' },
  { k: 'Monarch', l: '👑 Monarch' },
]

const FILTERS = [
  { k: 'all', l: 'Sab' },
  { k: 'm', l: '👦 Ladke' },
  { k: 'f', l: '👧 Ladkiyan' },
] as const

export default function ProfileForm({
  userId,
  initialName,
  initialTitle,
  initialAvatar,
}: {
  userId: string
  initialName: string
  initialTitle: string
  initialAvatar: string | null
}) {
  const supabase = createClient()
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [title, setTitle] = useState(initialTitle)
  const [avatar, setAvatar] = useState<string | null>(initialAvatar)
  const [filter, setFilter] = useState<'all' | 'm' | 'f'>('all')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const dirty = name !== initialName || title !== initialTitle || avatar !== initialAvatar
  const shown = AVATARS.filter((a) => filter === 'all' || a.gender === filter)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2) return setMsg('Name too short')
    setBusy(true)
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: name.trim(), title_pref: title, avatar_url: avatar })
      .eq('id', userId)
    setBusy(false)
    setMsg(error ? error.message : 'Saved ✅')
    router.refresh()
  }

  return (
    <form onSubmit={save} className="pop space-y-5 p-6">
      <h2 className="font-display text-2xl font-extrabold">Your street identity</h2>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="label mb-0">Profile picture</span>
          <div className="flex gap-1.5">
            {FILTERS.map((f) => (
              <button
                type="button"
                key={f.k}
                onClick={() => setFilter(f.k)}
                className={`chip px-2.5 py-0.5 text-xs ${filter === f.k ? 'chip-on' : ''}`}
              >
                {f.l}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Avatar name={name} url={avatar} size={64} />
          <p className="text-sm text-ink/70">Pick a character below. It shows up on reviews and the leaderboard.</p>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8 md:grid-cols-4 lg:grid-cols-8">
          {shown.map((a) => {
            const value = `preset:${a.id}`
            const on = avatar === value
            return (
              <button
                type="button"
                key={a.id}
                onClick={() => setAvatar(value)}
                title={a.name}
                aria-label={`Choose ${a.name}`}
                aria-pressed={on}
                className={`group relative rounded-full transition-transform hover:-translate-y-0.5 ${on ? 'scale-105' : ''}`}
              >
                <img
                  src={avatarSrc(a.id)}
                  alt={a.name}
                  loading="lazy"
                  className={`aspect-square w-full rounded-full border-[3px] ${on ? 'border-ink shadow-pop-sm' : 'border-transparent group-hover:border-ink/40'}`}
                />
                {on && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink bg-pudina text-[10px] font-extrabold">
                    ✓
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {avatar && (
          <button type="button" onClick={() => setAvatar(null)} className="mt-2 text-xs font-bold underline">
            Remove picture (use my initial)
          </button>
        )}
      </div>

      <div>
        <label className="label" htmlFor="dn">Display name</label>
        <input id="dn" className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div>
        <span className="label">If you top the leaderboard, call me…</span>
        <div className="flex flex-wrap gap-2">
          {TITLES.map((t) => (
            <button type="button" key={t.k} onClick={() => setTitle(t.k)} className={`chip ${title === t.k ? 'chip-on' : ''}`}>
              {t.l} of the Streets
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button disabled={busy || !dirty} className="btn-ink">{busy ? '…' : 'Save'}</button>
        {msg && <span className="text-sm font-bold">{msg}</span>}
      </div>
    </form>
  )
}
