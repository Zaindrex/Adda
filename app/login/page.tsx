import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import LoginForm from './LoginForm'

export default async function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  const next = searchParams.next && searchParams.next.startsWith('/') && !searchParams.next.startsWith('//') ? searchParams.next : '/'
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) redirect(next)

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-8 sm:py-14">
      <div className="pop p-5 sm:rotate-[-1deg] sm:p-7">
        <span className="sticker rotate-2 bg-haldi text-sm">Welcome to the adda 👋</span>
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">Login karo, aur shuru ho jao.</h1>
        <p className="mt-2 text-ink/70">Add stalls, rate them, and climb the leaderboard.</p>
        <LoginForm next={next} hadError={!!searchParams.error} />
      </div>
    </main>
  )
}
