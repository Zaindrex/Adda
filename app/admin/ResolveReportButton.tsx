'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { storagePathFromUrl } from '@/lib/image'

export default function ResolveReportButton({ id, stall }: { id: string; stall: { id: string; photoUrl: string } | null }) {
  const supabase = createClient()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function resolve() {
    setBusy(true)
    await supabase.from('reports').update({ resolved: true }).eq('id', id)
    setBusy(false)
    router.refresh()
  }

  async function removeStall() {
    if (!stall || !confirm('Delete the reported adda permanently?')) return
    setBusy(true)
    const { error } = await supabase.from('stalls').delete().eq('id', stall.id)
    const path = storagePathFromUrl(stall.photoUrl)
    if (!error && path) await supabase.storage.from('stall-photos').remove([path])
    setBusy(false)
    if (error) return alert(error.message)
    router.refresh()
  }

  return (
    <div className="flex gap-2">
      <button disabled={busy} onClick={resolve} className="btn bg-pudina text-sm">✔ Resolve</button>
      {stall && (
        <button disabled={busy} onClick={removeStall} className="btn-white text-sm text-masala">🗑️ Delete adda</button>
      )}
    </div>
  )
}
