// ─── KEEP-ALIVE ADD-ON ──────────────────────────────────────────────
// Pings Supabase so the Free-plan project isn't paused after 7 days
// of inactivity. Triggered by the Vercel cron in vercel.json (every 4 days).
//
// To remove: delete this folder (app/api/keepalive) and vercel.json
// (or just its "crons" entry). Nothing else depends on it.
// ────────────────────────────────────────────────────────────────────
import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  // Optional: set CRON_SECRET in Vercel env vars — Vercel sends it automatically.
  const secret = process.env.CRON_SECRET
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  )

  // Tiny real DB query — this is what counts as activity.
  const { count, error } = await supabase
    .from('stalls')
    .select('id', { count: 'exact', head: true })

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true, stalls: count, at: new Date().toISOString() })
}
