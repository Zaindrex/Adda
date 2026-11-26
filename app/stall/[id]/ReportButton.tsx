'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const REASONS = [
  { k: 'moved', l: '🚚 Moved somewhere else' },
  { k: 'closed', l: '🔒 Permanently closed' },
  { k: 'wrong_info', l: '✏️ Wrong info / pin' },
  { k: 'duplicate', l: '👯 Duplicate' },
  { k: 'inappropriate', l: '⚠️ Inappropriate' },
]

export default function ReportButton({ stallId }: { stallId: string }) {
  const supabase = createClient()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'dupe' | 'error'>('idle')

  async function send() {
    if (!reason) return
    setState('busy')
    const { error } = await supabase.from('reports').insert({ stall_id: stallId, reason, note: note.trim() || null })
    if (!error) setState('done')
    else setState(error.code === '23505' ? 'dupe' : 'error')
  }

  if (state === 'done') return <span className="sticker bg-pudina text-sm">Thanks! Admin will check 👍</span>
  if (state === 'dupe') return <span className="sticker bg-haldi text-sm">You already reported this one</span>

  return (
    <div className="relative z-30">
      <button type="button" onClick={() => setOpen(!open)} className="btn-white">🚩 Report</button>
      {open && (
        <div className="pop absolute left-0 z-30 mt-2 w-72 space-y-2 p-4 sm:left-auto sm:right-0">
          <div className="font-display font-extrabold">What's wrong?</div>
          {REASONS.map((r) => (
            <label key={r.k} className="flex cursor-pointer items-center gap-2 text-sm font-bold">
              <input type="radio" name="reason" checked={reason === r.k} onChange={() => setReason(r.k)} className="accent-masala" />
              {r.l}
            </label>
          ))}
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className="input text-sm" placeholder="Details (optional)" />
          <button onClick={send} disabled={!reason || state === 'busy'} className="btn-masala w-full text-sm">
            {state === 'busy' ? '…' : 'Send report'}
          </button>
          {state === 'error' && <p className="text-xs font-bold text-masala">Couldn't send. Try again.</p>}
        </div>
      )}
    </div>
  )
}
