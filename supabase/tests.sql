-- Adda database test suite. Creates 3 temporary users, runs checks, deletes everything it made.
create temp table t_results(n serial, test text, pass boolean, detail text);

do $$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid();
  s1 uuid; s2 uuid; s3 uuid; s4 uuid; v int; st text; msg text; num float8; cnt int;
  url text := 'https://x.supabase.co/storage/v1/object/public/stall-photos/test/p.jpg';
  ca text := json_build_object('sub', ua, 'role', 'authenticated')::text;
  cb text := json_build_object('sub', ub, 'role', 'authenticated')::text;
  cc text := json_build_object('sub', uc, 'role', 'authenticated')::text;
  canon text := '{"role":"anon"}';
begin
  insert into auth.users (id, email, raw_user_meta_data, aud, role) values
    (ua, 'adda-test-a@example.com', '{"full_name":"Test Ankit"}', 'authenticated', 'authenticated'),
    (ub, 'adda-test-b@example.com', '{"full_name":"Test Bhavna"}', 'authenticated', 'authenticated'),
    (uc, 'adda-test-c@example.com', '{"full_name":"Test Admin"}', 'authenticated', 'authenticated');
  select count(*) into v from public.profiles where id in (ua, ub, uc);
  insert into t_results(test, pass, detail) values ('01 Profile auto-created on signup', v = 3, v || ' of 3');
  update public.profiles set role = 'admin' where id = uc;

  -- 02 user submission starts pending + submitter rating saved
  perform set_config('request.jwt.claims', ca, true); perform set_config('role', 'authenticated', true);
  begin
    s1 := public.submit_stall('Sharma Ji Chai','chai','Kadak chai',url,28.6139,77.2090,'Gate 2','6am-10pm','₹','veg',5,'Best chai');
    select status into st from public.stalls where id = s1; msg := 'status=' || st;
  exception when others then st := null; msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('02 User submission starts as PENDING', st = 'pending', msg);
  select count(*) into v from public.reviews where stall_id = s1 and user_id = ua and rating = 5;
  insert into t_results(test, pass, detail) values ('03 Submitter''s own rating saved with request', v = 1, v || ' review');

  -- visibility of pending
  perform set_config('request.jwt.claims', canon, true); perform set_config('role', 'anon', true);
  select count(*) into v from public.stall_cards where id = s1;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('04 Public (logged out) cannot see pending stall', v = 0, v || ' visible');

  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  select count(*) into v from public.stall_cards where id = s1;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('05 Other user cannot see someone''s pending stall', v = 0, v || ' visible');

  perform set_config('request.jwt.claims', ca, true); perform set_config('role', 'authenticated', true);
  select count(*) into v from public.stall_cards where id = s1;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('06 Submitter can see own pending stall', v = 1, v || ' visible');

  -- self-approval / self-admin
  perform set_config('request.jwt.claims', ca, true); perform set_config('role', 'authenticated', true);
  update public.stalls set status = 'approved' where id = s1; get diagnostics v = row_count;
  perform set_config('role', 'none', true);
  select status into st from public.stalls where id = s1;
  insert into t_results(test, pass, detail) values ('07 User cannot approve own stall', v = 0 and st = 'pending', v || ' rows changed, status=' || st);

  perform set_config('request.jwt.claims', ca, true); perform set_config('role', 'authenticated', true);
  begin update public.profiles set role = 'admin' where id = ua; msg := 'NO ERROR';
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  select role into st from public.profiles where id = ua;
  insert into t_results(test, pass, detail) values ('08 User cannot make self admin', st = 'user', msg);

  -- duplicates
  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  begin perform public.submit_stall('Sharma ji ki Chai','chai',null,url,28.613635,77.2090,null,null,null,null,4,null); msg := 'NO ERROR';
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('09 Duplicate blocked: similar name ~15 m away', msg like 'DUPLICATE:%', msg);

  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  begin perform public.submit_stall('Gupta Tea Point','chai',null,url,28.613945,77.2090,null,null,null,null,4,null); msg := 'NO ERROR';
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('10 Duplicate blocked: same category ~5 m away', msg like 'DUPLICATE:%', msg);

  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  begin s2 := public.submit_stall('Momos Bhaiya','momos',null,url,28.6166,77.2090,null,null,null,'nonveg',4,null); msg := 'ok';
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('11 Different stall 300 m away is allowed', s2 is not null, msg);

  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  begin perform public.submit_stall('Fake Stall','chai',null,'https://evil.com/x.jpg',20.0,70.0,null,null,null,null,4,null); msg := 'NO ERROR';
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('12 Photo from outside our storage rejected', msg = 'BAD_PHOTO', msg);

  -- B cannot touch A's stuff
  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  delete from public.stalls where id = s1; get diagnostics v = row_count;
  begin insert into public.reviews(stall_id, user_id, rating) values (s1, ub, 1); msg := 'NO ERROR';
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('13 User cannot delete someone else''s stall', v = 0, v || ' rows deleted');
  insert into t_results(test, pass, detail) values ('14 Cannot review a stall that is still pending', msg <> 'NO ERROR', msg);

  -- admin approves
  perform set_config('request.jwt.claims', cc, true); perform set_config('role', 'authenticated', true);
  update public.stalls set status = 'approved' where id = s1; get diagnostics v = row_count;
  perform set_config('role', 'none', true);
  select status, case when approved_at is null then 'no date' else 'dated' end into st, msg from public.stalls where id = s1;
  insert into t_results(test, pass, detail) values ('15 Admin can approve; approval date set', v = 1 and st = 'approved' and msg = 'dated', st || ', ' || msg);

  perform set_config('request.jwt.claims', canon, true); perform set_config('role', 'anon', true);
  select count(*), max(avg_rating), max(review_count) into cnt, num, v from public.stall_cards where id = s1;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('16 Approved stall is public with rating', cnt = 1 and num = 5 and v = 1, 'visible=' || cnt || ', avg=' || num || ', reviews=' || v);

  -- reviews
  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  insert into public.reviews(stall_id, user_id, rating, comment) values (s1, ub, 3, 'Theek hai');
  begin insert into public.reviews(stall_id, user_id, rating) values (s1, ub, 2); msg := 'NO ERROR';
  exception when unique_violation then msg := 'unique_violation'; when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  select avg_rating, review_count into num, v from public.stall_cards where id = s1;
  insert into t_results(test, pass, detail) values ('17 Anyone logged in can review; average updates', num = 4 and v = 2, 'avg=' || num || ', reviews=' || v);
  insert into t_results(test, pass, detail) values ('18 Only one review per person per stall', msg = 'unique_violation', msg);

  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  insert into public.reviews(stall_id, user_id, rating) values (s1, ub, 4)
    on conflict (stall_id, user_id) do update set rating = excluded.rating;
  update public.reviews set rating = 1 where stall_id = s1 and user_id = ua; get diagnostics cnt = row_count;
  perform set_config('role', 'none', true);
  select avg_rating into num from public.stall_cards where id = s1;
  insert into t_results(test, pass, detail) values ('19 User can edit own review', num = 4.5, 'avg=' || num);
  insert into t_results(test, pass, detail) values ('20 User cannot edit someone else''s review', cnt = 0, cnt || ' rows changed');

  -- admin upload auto-approved
  perform set_config('request.jwt.claims', cc, true); perform set_config('role', 'authenticated', true);
  s3 := public.submit_stall('Raju Gola','gola',null,url,19.0760,72.8777,null,null,null,'veg',5,null);
  perform set_config('role', 'none', true);
  select status into st from public.stalls where id = s3;
  insert into t_results(test, pass, detail) values ('21 Admin uploads go live instantly', st = 'approved', st);

  -- leaderboard
  perform set_config('request.jwt.claims', canon, true); perform set_config('role', 'anon', true);
  select string_agg(display_name || '=' || points, ', ' order by display_name) into msg from public.leaderboard where id in (ua, ub, uc);
  select count(*) into v from public.leaderboard where (id = ua and points = 12) or (id = ub and points = 2) or (id = uc and points = 12);
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('22 Leaderboard points (+10 stall, +2 review)', v = 3, msg);

  -- RPC permissions for logged-out users
  perform set_config('request.jwt.claims', canon, true); perform set_config('role', 'anon', true);
  begin perform public.submit_stall('X','chai',null,url,1,1,null,null,null,null,5,null); msg := 'NO ERROR';
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('23 Logged-out users cannot submit', msg <> 'NO ERROR', msg);

  -- reports
  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  insert into public.reports(stall_id, reason, note) values (s1, 'moved', 'Shifted to next lane');
  begin insert into public.reports(stall_id, reason) values (s1, 'closed'); msg := 'NO ERROR';
  exception when unique_violation then msg := 'unique_violation'; when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('24 Same person cannot report a stall twice', msg = 'unique_violation', msg);
  perform set_config('request.jwt.claims', ca, true); perform set_config('role', 'authenticated', true);
  select count(*) into v from public.reports where stall_id = s1;
  perform set_config('request.jwt.claims', cc, true);
  select count(*) into cnt from public.reports where stall_id = s1;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('25 Reports private: others see 0, admin sees them', v = 0 and cnt = 1, 'other user=' || v || ', admin=' || cnt);

  -- rejection
  perform set_config('request.jwt.claims', cc, true); perform set_config('role', 'authenticated', true);
  update public.stalls set status = 'rejected', rejection_reason = 'Blurry photo' where id = s2;
  perform set_config('request.jwt.claims', cb, true);
  select status || ' / ' || coalesce(rejection_reason, '-') into msg from public.stalls where id = s2;
  perform set_config('request.jwt.claims', canon, true); perform set_config('role', 'anon', true);
  select count(*) into v from public.stalls where id = s2;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('26 Rejected: submitter sees reason, public sees nothing', msg = 'rejected / Blurry photo' and v = 0, msg || ', public=' || v);

  -- withdraw own pending
  perform set_config('request.jwt.claims', cb, true); perform set_config('role', 'authenticated', true);
  s4 := public.submit_stall('Chole Kulche Wala','paratha',null,url,12.9716,77.5946,null,null,null,null,4,null);
  delete from public.stalls where id = s4; get diagnostics v = row_count;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('27 User can withdraw own pending request', v = 1, v || ' deleted');

  -- pending limit
  perform set_config('request.jwt.claims', ca, true); perform set_config('role', 'authenticated', true);
  cnt := 0; msg := 'NO ERROR';
  begin
    for i in 1..11 loop
      perform public.submit_stall('Spam ' || i, 'other', null, url, 10 + i, 70, null, null, null, null, 3, null);
      cnt := cnt + 1;
    end loop;
  exception when others then msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  insert into t_results(test, pass, detail) values ('28 Max 10 pending requests per user', cnt = 10 and msg = 'TOO_MANY_PENDING', cnt || ' accepted, then: ' || msg);

  -- cleanup
  delete from auth.users where id in (ua, ub, uc);
  select (select count(*) from public.profiles where id in (ua, ub, uc)) + (select count(*) from public.stalls where submitted_by in (ua, ub, uc)) into v;
  insert into t_results(test, pass, detail) values ('29 Cleanup: all test data removed', v = 0, v || ' leftover rows');
end $$;

select n, test, case when pass then '✅ PASS' else '❌ FAIL' end as result, detail from t_results order by n;
