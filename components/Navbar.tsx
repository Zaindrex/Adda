import Link from 'next/link'
import { getUserAndProfile } from '@/lib/supabase/server'
import Avatar from './Avatar'
import MobileMenu from './MobileMenu'

export default async function Navbar() {
  const { user, profile } = await getUserAndProfile()
  const isAdmin = profile?.role === 'admin'

  return (
    <header className="sticky top-0 z-[1100] border-b-[3px] border-ink bg-cream/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-4">
        <Link href="/" className="group flex items-center gap-2">
          <span className="font-display text-3xl font-extrabold tracking-tight">Adda</span>
          <span className="sticker hidden -rotate-6 bg-masala px-2 py-0 font-hindi text-sm font-normal text-white transition-transform group-hover:rotate-3 sm:inline-block">
            अपना अड्डा
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          {/* tablet / desktop links */}
          <div className="hidden items-center gap-2 sm:flex">
            <NavLink href="/leaderboard" emoji="👑" label="Leaderboard" />
            {user && <NavLink href="/dashboard" emoji="🎒" label="Dashboard" />}
            {isAdmin && <NavLink href="/admin" emoji="🛡️" label="Admin" />}
          </div>

          <Link href="/submit" className="btn-masala px-3 py-1.5 text-sm">
            + <span className="hidden sm:inline">Add Adda</span>
            <span className="sm:hidden">Add</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link href="/dashboard" aria-label="Your dashboard">
                <Avatar name={profile?.display_name} url={profile?.avatar_url} size={36} />
              </Link>
              <form action="/auth/signout" method="post" className="hidden sm:block">
                <button className="text-sm font-bold underline decoration-2 underline-offset-2 hover:text-masala">Logout</button>
              </form>
            </div>
          ) : (
            <Link href="/login" className="btn-white hidden px-3 py-1.5 text-sm sm:inline-flex">
              Login
            </Link>
          )}

          {/* phone menu */}
          <MobileMenu loggedIn={!!user} isAdmin={isAdmin} />
        </div>
      </nav>
    </header>
  )
}

function NavLink({ href, emoji, label }: { href: string; emoji: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1 rounded-lg px-2 py-1.5 font-display text-sm font-bold hover:bg-haldi"
      title={label}
    >
      <span className="text-lg">{emoji}</span>
      <span className="hidden md:inline">{label}</span>
    </Link>
  )
}
