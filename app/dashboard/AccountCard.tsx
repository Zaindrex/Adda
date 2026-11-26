const PROVIDER_LABEL: Record<string, string> = {
  google: '🟢 Google',
  email: '🔢 Email code',
}

export default function AccountCard({ email, providers, joined }: { email: string; providers: string[]; joined: string }) {
  return (
    <section className="pop mt-6 p-4 sm:p-6">
      <h2 className="font-display text-2xl font-extrabold">Account</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="label">Email</dt>
          <dd className="break-all font-bold">{email}</dd>
        </div>
        <div>
          <dt className="label">Login methods</dt>
          <dd className="flex flex-wrap gap-1.5">
            {providers.map((p) => (
              <span key={p} className="chip px-2.5 py-0.5 text-xs">
                {PROVIDER_LABEL[p] ?? p}
              </span>
            ))}
          </dd>
        </div>
        <div>
          <dt className="label">Member since</dt>
          <dd className="font-bold">{joined}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-ink/60">No password needed: log in with Google, or with a one-time code sent to this email.</p>
    </section>
  )
}
