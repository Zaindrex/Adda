'use client'

import { useEffect, useState } from 'react'
import { isOpenNow } from '@/lib/timings'

export default function OpenNow({ timings }: { timings: string | null }) {
  const [open, setOpen] = useState<boolean | null>(null)
  useEffect(() => {
    const tick = () => setOpen(isOpenNow(timings))
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [timings])
  if (open === null) return null
  return (
    <span className={`chip ${open ? 'bg-pudina' : 'bg-ink text-cream'}`}>
      {open ? '🟢 Abhi khula hai' : '🌙 Abhi band hai'}
    </span>
  )
}
