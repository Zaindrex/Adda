# 🛺 Adda — Apna Adda

A bold, playful map of the street food that's too small for Google Maps: thele, chai tapris, sutta-paan stalls, momos corners.

- 🗺️ **Live map** with category pins, search, filters, and a "Near me" button
- 📸 **Add an Adda**: photo plus GPS location (draggable pin) plus your own rating and review, in one go
- 🚫 **No duplicates**: the database blocks any stall that has a similar name within 50 m, or the same category within 10 m. Users see a live warning while they fill in the form.
- 🛡️ **Admin approval**: nothing goes live until an admin approves it. Admins get an approve/reject (with reason)/unpublish/delete flow, a nearby-duplicate warning on each request, and a reports queue. Stalls an admin adds go live instantly.
- 🔐 **Login** with Google (Gmail) or a one-time code (OTP) sent by email
- ⭐ **Ratings & reviews**: one per person per stall, editable
- 👑 **Leaderboard**: King / Queen / Monarch of the Streets (+10 per approved adda, +2 per review), plus a "Top Addas" ranking that uses a Bayesian average
- 🎒 **Dashboard**: your points, tier, rank, submissions with their status and rejection reasons, and your reviews
- 🚩 **Reports**: "moved / closed / wrong info" flags, because thele move around

**Stack:** Next.js 14 (App Router) · Supabase (Postgres, Auth, Storage, Row-Level Security) · Tailwind · Leaflet with free OpenStreetMap/CARTO tiles (no Maps API key needed).

---

## 1. Create the Supabase project (free)

1. Go to <https://supabase.com> → **New project**.
2. Open **SQL Editor** → paste the whole of [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   This creates the tables, the duplicate-blocking trigger, the security rules, and the `stall-photos` storage bucket.
3. **Project Settings → API**: copy the **Project URL** and the **anon public key**.

## 2. Turn on Google login (Gmail)

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials): **Create credentials → OAuth client ID → Web application**.
2. Under **Authorized redirect URIs**, add `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
3. In Supabase, go to **Authentication → Sign In / Providers → Google**, enable it, and paste the Client ID and Secret.
4. Email login uses a one-time code (OTP). Supabase only lets you put the code (`{{ .Token }}`) into the **Magic link or OTP** and **Confirm sign up** templates after you set up custom SMTP (for example, Resend) under **Authentication → Emails**, because Supabase's built-in mailer is rate-limited.

## 3. Set redirect URLs

Supabase → **Authentication → URL Configuration**:

- **Site URL**: `https://your-app.vercel.app`
- **Redirect URLs**: `http://localhost:3000/**` and `https://your-app.vercel.app/**`

## 4. Run locally

```bash
cp .env.example .env.local   # fill in the URL + anon key
npm install
npm run dev
```

Open <http://localhost:3000>, sign in once, then make yourself admin in the SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@gmail.com');
```

The **🛡️ Admin** link appears in the navbar.

## 5. Deploy on Vercel

1. Push this folder to a GitHub repo.
2. In [vercel.com/new](https://vercel.com/new), import the repo (Next.js is auto-detected).
3. Add the environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Deploy, then put the Vercel URL into the Supabase URL Configuration (step 3).

---

## How the important rules are enforced

All of these run in Postgres, so nobody can bypass them from the browser:

| Rule | Where |
|---|---|
| New stalls always start as `pending` (admin uploads are auto-approved) | `stalls_before_insert` trigger |
| Duplicates are rejected (similar name ≤ 50 m, or same category ≤ 10 m) | `find_nearby_stalls` + trigger, with an advisory lock against races |
| Max 10 pending requests per user | trigger |
| Only admins can approve, reject, or edit | RLS policy `stalls update admin` |
| The public only sees approved stalls | RLS select policy |
| One review per user per stall | `unique (stall_id, user_id)` |
| Users can't make themselves admin | `profiles_guard_role` trigger |
| Photos can only be uploaded into your own folder, max 5 MB | Storage policies + bucket limits |

Category keys live in `lib/categories.ts`. If you add one, also add it to the `CHECK` on `stalls.category` in the schema.
