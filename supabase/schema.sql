-- =====================================================================
--  ADDA — APNA ADDA  ·  Supabase schema
--  Run this ONCE in Supabase → SQL Editor on a fresh project.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- PROFILES (one per auth user, auto-created on signup)
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  avatar_url   text,
  title_pref   text not null default 'King' check (title_pref in ('King','Queen','Monarch')),
  role         text not null default 'user' check (role in ('user','admin')),
  created_at   timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), 40),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Only admins (or the SQL editor, where auth.uid() is null) may change roles
create or replace function public.profiles_guard_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'NOT_ALLOWED';
  end if;
  return new;
end $$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.profiles_guard_role();

-- ---------------------------------------------------------------------
-- STALLS (thele, tapri, nukkad shops)
-- ---------------------------------------------------------------------
create table public.stalls (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(trim(name)) between 2 and 80),
  category         text not null check (category in (
                     'chai','sutta','chaat','golgappe','momos','snacks','paratha',
                     'anda','chinese','juice','gola','sweets','fruits','other')),
  description      text check (char_length(description) <= 500),
  photo_url        text not null,
  lat              double precision not null check (lat between -90 and 90),
  lng              double precision not null check (lng between -180 and 180),
  landmark         text check (char_length(landmark) <= 120),
  timings          text constraint stalls_timings_format check (timings is null or timings = '24x7' or timings ~ '^([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9]$'),
  price_range      text check (price_range in ('₹','₹₹','₹₹₹')),
  food_type        text check (food_type in ('veg','nonveg','both')),
  status           text not null default 'pending' check (status in ('pending','approved','rejected')),
  rejection_reason text,
  submitted_by     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  approved_at      timestamptz,
  created_at       timestamptz not null default now()
);

create index stalls_latlng_idx on public.stalls (lat, lng);
create index stalls_status_idx on public.stalls (status);
create index stalls_submitter_idx on public.stalls (submitted_by);

-- Distance in metres (haversine)
create or replace function public.geo_dist(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8 language sql immutable as $$
  select 6371000 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

-- Nearby stalls + duplicate detection.
-- A stall is a LIKELY DUPLICATE if it is pending/approved AND
--   (within 50 m with a similar name)  OR  (within 10 m with the same category)
create or replace function public.find_nearby_stalls(
  p_lat float8, p_lng float8, p_name text, p_category text, p_exclude uuid default null
)
returns table (id uuid, name text, category text, status text, dist_m float8, likely_duplicate boolean)
language sql stable security definer set search_path = public, extensions as $$
  select s.id, s.name, s.category, s.status, d.dist,
         (d.dist < 50 and coalesce(p_name, '') <> '' and similarity(lower(s.name), lower(p_name)) > 0.45)
      or (d.dist < 10 and s.category = p_category)
  from public.stalls s
  cross join lateral (select public.geo_dist(s.lat, s.lng, p_lat, p_lng) as dist) d
  where s.status in ('pending','approved')
    and (p_exclude is null or s.id <> p_exclude)
    and s.lat between p_lat - 0.001 and p_lat + 0.001
    and s.lng between p_lng - 0.001 and p_lng + 0.001
    and d.dist < 80
  order by d.dist
  limit 10;
$$;

revoke execute on function public.find_nearby_stalls from public, anon;
grant execute on function public.find_nearby_stalls to authenticated;

-- Force safe values on insert + block duplicates (cannot be bypassed from the client)
create or replace function public.stalls_before_insert()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  dup record;
  pending_count int;
begin
  new.name := trim(new.name);

  if auth.uid() is not null then
    new.submitted_by := auth.uid();
    if public.is_admin() then
      new.status := 'approved';           -- admin uploads go live instantly
      new.approved_at := now();
    else
      new.status := 'pending';
      new.approved_at := null;
      new.rejection_reason := null;
      select count(*) into pending_count from public.stalls
        where submitted_by = auth.uid() and status = 'pending';
      if pending_count >= 10 then
        raise exception 'TOO_MANY_PENDING';
      end if;
    end if;
  end if;

  if new.photo_url not like '%/storage/v1/object/public/stall-photos/%' then
    raise exception 'BAD_PHOTO';
  end if;

  -- serialise inserts in the same ~100 m grid cell so two people can't race a duplicate in
  perform pg_advisory_xact_lock(hashtext(round(new.lat::numeric, 3)::text || ',' || round(new.lng::numeric, 3)::text));

  select * into dup from public.find_nearby_stalls(new.lat, new.lng, new.name, new.category) f
    where f.likely_duplicate limit 1;
  if found then
    raise exception 'DUPLICATE:%', dup.name;
  end if;

  return new;
end $$;

create trigger stalls_before_insert
  before insert on public.stalls
  for each row execute function public.stalls_before_insert();

create or replace function public.stalls_before_update()
returns trigger language plpgsql as $$
begin
  new.submitted_by := old.submitted_by;
  if new.status = 'approved' and old.status <> 'approved' then
    new.approved_at := now();
    new.rejection_reason := null;
  end if;
  return new;
end $$;

create trigger stalls_before_update
  before update on public.stalls
  for each row execute function public.stalls_before_update();

-- ---------------------------------------------------------------------
-- REVIEWS (one per user per stall; submitter rates while submitting)
-- ---------------------------------------------------------------------
create table public.reviews (
  id         uuid primary key default gen_random_uuid(),
  stall_id   uuid not null references public.stalls(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  rating     int  not null check (rating between 1 and 5),
  comment    text check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (stall_id, user_id)
);
create index reviews_stall_idx on public.reviews (stall_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger reviews_touch before update on public.reviews
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- REPORTS (moved / closed / wrong info …)
-- ---------------------------------------------------------------------
create table public.reports (
  id         uuid primary key default gen_random_uuid(),
  stall_id   uuid not null references public.stalls(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reason     text not null check (reason in ('moved','closed','wrong_info','duplicate','inappropriate')),
  note       text check (char_length(note) <= 300),
  resolved   boolean not null default false,
  created_at timestamptz not null default now(),
  unique (stall_id, user_id)
);

-- ---------------------------------------------------------------------
-- RPC: submit a stall + the submitter's own rating in one transaction
-- ---------------------------------------------------------------------
create or replace function public.submit_stall(
  p_name text, p_category text, p_description text, p_photo_url text,
  p_lat float8, p_lng float8, p_landmark text, p_timings text,
  p_price_range text, p_food_type text, p_rating int, p_comment text
)
returns uuid language plpgsql security invoker set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'NOT_LOGGED_IN'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'RATING_REQUIRED'; end if;

  insert into public.stalls (name, category, description, photo_url, lat, lng, landmark, timings, price_range, food_type)
  values (p_name, p_category, nullif(trim(p_description), ''), p_photo_url, p_lat, p_lng,
          nullif(trim(p_landmark), ''), nullif(trim(p_timings), ''), nullif(p_price_range, ''), nullif(p_food_type, ''))
  returning id into new_id;

  insert into public.reviews (stall_id, user_id, rating, comment)
  values (new_id, auth.uid(), p_rating, nullif(trim(p_comment), ''));

  return new_id;
end $$;

revoke execute on function public.submit_stall from public, anon;
grant execute on function public.submit_stall to authenticated;

-- ---------------------------------------------------------------------
-- VIEWS
-- ---------------------------------------------------------------------
create or replace view public.stall_cards with (security_invoker = true) as
select s.*,
       coalesce(round(avg(r.rating)::numeric, 1), 0)::float8 as avg_rating,
       count(r.id)::int as review_count,
       p.display_name as submitter_name
from public.stalls s
left join public.reviews r on r.stall_id = s.id
left join public.profiles p on p.id = s.submitted_by
group by s.id, p.display_name;

create or replace view public.leaderboard with (security_invoker = true) as
select p.id, p.display_name, p.avatar_url, p.title_pref,
       coalesce(sa.n, 0)::int as stalls_added,
       coalesce(rw.n, 0)::int as reviews_written,
       (coalesce(sa.n, 0) * 10 + coalesce(rw.n, 0) * 2)::int as points
from public.profiles p
left join (select submitted_by as uid, count(*) n from public.stalls where status = 'approved' group by 1) sa on sa.uid = p.id
left join (select r.user_id as uid, count(*) n from public.reviews r
           join public.stalls s on s.id = r.stall_id where s.status = 'approved' group by 1) rw on rw.uid = p.id;

grant select on public.stall_cards, public.leaderboard to anon, authenticated;
grant select on public.profiles, public.stalls, public.reviews to anon;
grant select, insert, update, delete on public.profiles, public.stalls, public.reviews, public.reports to authenticated;

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.stalls   enable row level security;
alter table public.reviews  enable row level security;
alter table public.reports  enable row level security;

-- profiles
create policy "profiles readable by all" on public.profiles for select using (true);
create policy "profiles update own or admin" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- stalls
create policy "stalls approved public, own + admin see all" on public.stalls for select
  using (status = 'approved' or submitted_by = (select auth.uid()) or (select public.is_admin()));
create policy "stalls insert when logged in" on public.stalls for insert to authenticated
  with check ((select auth.uid()) is not null);
create policy "stalls update admin" on public.stalls for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "stalls delete admin or own pending" on public.stalls for delete to authenticated
  using ((select public.is_admin()) or (submitted_by = (select auth.uid()) and status = 'pending'));

-- reviews
create policy "reviews visible if stall visible" on public.reviews for select
  using (exists (select 1 from public.stalls s where s.id = stall_id));
create policy "reviews insert own" on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.stalls s where s.id = stall_id
                and (s.status = 'approved' or s.submitted_by = (select auth.uid())))
  );
create policy "reviews update own" on public.reviews for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "reviews delete own or admin" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- reports
create policy "reports insert own" on public.reports for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "reports read own or admin" on public.reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "reports admin update" on public.reports for update to authenticated
  using ((select public.is_admin()));
create policy "reports admin delete" on public.reports for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- STORAGE: public bucket for stall photos (5 MB, images only)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stall-photos', 'stall-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "stall photos public read" on storage.objects for select
  using (bucket_id = 'stall-photos');
create policy "stall photos upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'stall-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "stall photos delete own or admin" on storage.objects for delete to authenticated
  using (bucket_id = 'stall-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

-- ---------------------------------------------------------------------
-- MAKE YOURSELF ADMIN (run after you sign in once):
-- update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'you@gmail.com');
-- ---------------------------------------------------------------------
