import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <div className="pop rotate-[-2deg] p-8">
        <div className="text-7xl">🛺💨</div>
        <h1 className="mt-4 font-display text-4xl font-extrabold">Thela aage nikal gaya!</h1>
        <p className="mt-2">This page doesn't exist, or it's waiting for approval.</p>
        <Link href="/" className="btn-haldi mt-5">Back to the map</Link>
      </div>
    </main>
  )
}
