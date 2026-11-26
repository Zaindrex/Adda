'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { storagePathFromUrl } from '@/lib/image'

const QUICK_REASONS = ['Duplicate', 'Blurry / wrong photo', 'Wrong location', 'Not a street stall', 'Inappropriate']

export default function AdminStallActions({ id, status, photoUrl }: { id: string; status: string; photoUrl: string }) {
  const supabase = createClient()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  async function update(patch: Record<string, unknown>) {
    setBusy(true)
    const { error } = await supabase.from('stalls').update(patch).eq('id', id)
    setBusy(false)
    if (error) return alert(error.message)
    setRejecting(false)
    router.refresh()
  }

  async function remove() {
    if (!confirm('Delete this adda permanently? Its reviews will be deleted too.')) return
    setBusy(true)
    const { error } = await supabase.from('stalls').delete().eq('id', id)
    const path = storagePathFromUrl(photoUrl)
    if (!error && path) await supabase.storage.from('stall-photos').remove([path])
    setBusy(false)
    if (error) return alert(error.message)
    router.refresh()
  }

  if (rejecting) {
    return (
      <div className="flex w-full flex-col gap-2 md:w-60">
        <div className="flex flex-wrap gap-1">
          {QUICK_REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} className={`chip px-2 py-0.5 text-xs ${reason === r ? 'chip-on' : ''}`}>
              {r}
            </button>
          ))}
        </div>
        <input value={reason} onChange={(e) => setReason(e.target.value)} className="input text-sm" placeholder="Reason (shown to the user)" />
        <button disabled={busy} onClick={() => update({ status: 'rejected', rejection_reason: reason.trim() || null })} className="btn-masala text-sm">
          Confirm reject
        </button>
        <button onClick={() => setRejecting(false)} className="text-sm font-bold underline">Cancel</button>
      </div>
    )
  }

  return (
    <div className="flex flex-row flex-wrap gap-2 md:w-40 md:flex-col">
      {status !== 'approved' && (
        <button disabled={busy} onClick={() => update({ status: 'approved' })} className="btn bg-pudina">
          ✅ Approve
        </button>
      )}
      {status !== 'rejected' && (
        <button disabled={busy} onClick={() => setRejecting(true)} className="btn-white">
          {status === 'approved' ? '🙈 Unpublish' : '❌ Reject'}
        </button>
      )}
      <button disabled={busy} onClick={remove} className="btn-white text-masala">
        🗑️ Delete
      </button>
    </div>
  )
}
