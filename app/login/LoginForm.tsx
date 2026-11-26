'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const RESEND_AFTER = 60 // seconds

export default function LoginForm({ next, hadError }: { next: string; hadError: boolean }) {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState<'google' | 'send' | 'verify' | null>(null)
  const [error, setError] = useState(hadError ? 'Login fail ho gaya. Phir se try karo.' : '')
  const [cooldown, setCooldown] = useState(0)
  const codeRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  useEffect(() => {
    if (step === 'code') codeRef.current?.focus()
  }, [step])

  async function google() {
    setLoading('google')
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    if (error) {
      setError(error.message)
      setLoading(null)
    }
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault()
    setLoading('send')
    setError('')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      // the redirect keeps the email's link working too (Supabase's default template only has a link
      // until custom SMTP is set up and {{ .Token }} is added to the template)
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    setLoading(null)
    if (error) {
      setError(
        error.status === 429 ? 'Bahut saare codes maang liye. Thodi der baad try karo.' : error.message,
      )
      return
    }
    setCode('')
    setStep('code')
    setCooldown(RESEND_AFTER)
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault()
    const token = code.replace(/\D/g, '')
    if (token.length < 6) return setError('Poora code daalo.')
    setLoading('verify')
    setError('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'email' })
    if (error) {
      setLoading(null)
      setError(
        /expired|invalid/i.test(error.message)
          ? 'Code galat hai ya expire ho gaya. Dobara check karo, ya naya code mangao.'
          : error.message,
      )
      return
    }
    window.location.assign(next)
  }

  if (step === 'code') {
    return (
      <form onSubmit={verify} className="mt-6 space-y-4">
        <div className="rounded-xl border-[3px] border-ink bg-pudina p-4">
          <div className="font-display text-lg font-extrabold">📬 Code bhej diya!</div>
          <p className="mt-1 text-sm">
            Check <b className="break-all">{email}</b> and enter the code below. (Email mein sirf link hai? Usse bhi login ho jayega, isi browser mein kholo.) Spam folder bhi dekh lena.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="otp">
            Login code
          </label>
          <input
            ref={codeRef}
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={8}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            className="input text-center font-display text-2xl font-extrabold tracking-[0.4em]"
          />
        </div>

        <button disabled={!!loading} className="btn-haldi w-full py-3">
          {loading === 'verify' ? 'Check kar rahe…' : '✅ Verify & login'}
        </button>

        {error && <p className="rounded-lg border-2 border-ink bg-masala/15 p-2 text-sm font-bold">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
          <button
            type="button"
            onClick={() => {
              setStep('email')
              setError('')
            }}
            className="underline"
          >
            ← Wrong email?
          </button>
          <button type="button" onClick={() => sendCode()} disabled={cooldown > 0 || !!loading} className="underline disabled:no-underline disabled:opacity-50">
            {cooldown > 0 ? `Resend in ${cooldown}s` : loading === 'send' ? 'Bhej rahe…' : 'Resend code'}
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="mt-6 space-y-5">
      <button onClick={google} disabled={!!loading} className="btn-white w-full py-3 text-base sm:text-lg">
        <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        {loading === 'google' ? 'Opening Google…' : 'Continue with Google'}
      </button>

      <div className="flex items-center gap-3 text-sm font-bold text-ink/50">
        <span className="h-[3px] flex-1 rounded bg-ink/15" /> ya phir <span className="h-[3px] flex-1 rounded bg-ink/15" />
      </div>

      <form onSubmit={sendCode} className="space-y-3">
        <label className="label" htmlFor="email">
          Email (Gmail chalega)
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tum@gmail.com"
          className="input"
        />
        <button disabled={!!loading} className="btn-haldi w-full py-3">
          {loading === 'send' ? 'Bhej rahe…' : '🔢 Send me a login code'}
        </button>
      </form>

      {error && <p className="rounded-lg border-2 border-ink bg-masala/15 p-2 text-sm font-bold">{error}</p>}
    </div>
  )
}
