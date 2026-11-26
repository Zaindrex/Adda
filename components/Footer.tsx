import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="mt-16 border-t-[3px] border-ink bg-ink text-cream">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-display text-2xl font-extrabold">
            Adda <span className="font-hindi text-haldi">अपना अड्डा</span>
          </div>
          <p className="text-sm text-cream/70">Chhota dhanda, bada swaad. Made for the streets. ☕🥟🍧</p>
        </div>
        <div className="flex gap-4 text-sm font-bold">
          <Link href="/" className="hover:text-haldi">Map</Link>
          <Link href="/leaderboard" className="hover:text-haldi">Leaderboard</Link>
          <Link href="/submit" className="hover:text-haldi">Add an Adda</Link>
        </div>
      </div>
    </footer>
  )
}
