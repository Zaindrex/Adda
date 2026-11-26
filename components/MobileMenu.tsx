'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function MobileMenu({ loggedIn, isAdmin }: { loggedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const ref = useRef<HTMLDivElement>(null)

  // close when the page changes or when tapping outside
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const item = 'flex items-center gap-3 rounded-lg px-3 py-2.5 font-display font-bold hover:bg-haldi'

  return (
    <div ref={ref} className="relative sm:hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Menu"
        className="btn-white h-9 w-9 p-0 text-lg"
      >
        {open ? '✕' : '☰'}
      </button>
      {open && (
        <div className="pop absolute right-0 top-12 w-56 p-2">
          <Link href="/#map" className={item}>🗺️ Map</Link>
          <Link href="/leaderboard" className={item}>👑 Leaderboard</Link>
          {loggedIn && <Link href="/dashboard" className={item}>🎒 Dashboard</Link>}
          {isAdmin && <Link href="/admin" className={item}>🛡️ Admin</Link>}
          <div className="my-1 h-[3px] rounded bg-ink/10" />
          {loggedIn ? (
            <form action="/auth/signout" method="post">
              <button className={`${item} w-full text-left text-masala`}>🚪 Logout</button>
            </form>
          ) : (
            <Link href="/login" className={item}>🔑 Login</Link>
          )}
        </div>
      )}
    </div>
  )
}
