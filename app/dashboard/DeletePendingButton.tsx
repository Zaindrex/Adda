'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { storagePathFromUrl } from '@/lib/image'

export default function DeletePendingButton({ id, photoUrl }: { id: string; photoUrl: string }) {
  const supabase = createClient()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function del() {
    if (!confirm('Withdraw this request?')) return
    setBusy(true)
    const { error } = await supabase.from('stalls').delete().eq('id', id)
    const path = storagePathFromUrl(photoUrl)
    if (!error && path) await supabase.storage.from('stall-photos').remove([path])
    setBusy(false)
    if (error) alert(error.message)
    router.refresh()
  }

  return (
    <button onClick={del} disabled={busy} className="mt-1 text-sm font-bold underline hover:text-masala">
      {busy ? 'Removing…' : 'Withdraw request'}
    </button>
  )
}
