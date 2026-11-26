import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import SubmitForm from './SubmitForm'

export const metadata = { title: 'Add an Adda — Adda' }

export default async function SubmitPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/submit')

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <span className="sticker -rotate-2 bg-pudina text-sm">+10 points when approved 🎯</span>
      <h1 className="mt-4 font-display text-5xl font-extrabold leading-none md:text-6xl">Naya adda add karo</h1>
      <p className="mt-3 max-w-xl text-lg text-ink/70">
        Stand near the stall, click a photo, and drop the pin. An admin checks every request before it goes live.
      </p>
      <SubmitForm userId={user.id} />
    </main>
  )
}
