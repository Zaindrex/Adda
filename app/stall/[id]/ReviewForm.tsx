'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import StarInput from '@/components/StarInput'

export default function ReviewForm({
  stallId,
  existing,
}: {
  stallId: string
  existing: { rating: number; comment: string } | null
}) {
  const supabase = createClient()
  const router = useRouter()
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!rating) return setMsg('Pick a star rating ⭐')
    setBusy(true)
    setMsg('')
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return router.push(`/login?next=/stall/${stallId}`)
    const { error } = await supabase
      .from('reviews')
      .upsert({ stall_id: stallId, user_id: user.id, rating, comment: comment.trim() || null }, { onConflict: 'stall_id,user_id' })
    setBusy(false)
    if (error) return setMsg(error.message)
    setMsg(existing ? 'Review updated ✅' : 'Shukriya! +2 points 🎉')
    router.refresh()
  }

  async function remove() {
    if (!confirm('Delete your review?')) return
    setBusy(true)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    await supabase.from('reviews').delete().eq('stall_id', stallId).eq('user_id', user?.id ?? '')
    setBusy(false)
    setRating(0)
    setComment('')
    router.refresh()
  }

  return (
    <form onSubmit={save} className="pop space-y-3 bg-gulabi/30 p-5">
      <h2 className="font-display text-2xl font-extrabold">{existing ? 'Your review' : 'Rate this adda'}</h2>
      <StarInput value={rating} onChange={setRating} />
      <textarea rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} className="input" placeholder="Kaisa laga? Kya try karna chahiye?" />
      <div className="flex items-center gap-3">
        <button disabled={busy} className="btn-ink">{busy ? '…' : existing ? 'Update' : 'Post review'}</button>
        {existing && (
          <button type="button" onClick={remove} disabled={busy} className="text-sm font-bold underline">
            Delete
          </button>
        )}
      </div>
      {msg && <p className="text-sm font-bold">{msg}</p>}
    </form>
  )
}
