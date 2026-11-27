-- Checks the 0001 security rules. Run after 0001 in a test database (never production).
-- Each check raises an error if a rule is broken; "ALL CHECKS PASSED" at the end means all held.
do $$
declare a uuid := '00000000-0000-0000-0000-00000000000a';
        b uuid := '00000000-0000-0000-0000-00000000000b';
        n int; ok boolean;
begin
  -- Two sign-ups through the trigger.
  insert into auth.users (id, raw_user_meta_data) values
    (a, '{"full_name":"Asha Patil","phone":"9876543210"}'),
    (b, '{"full_name":"Bina Shah","phone":"12345"}');                 -- bad phone is dropped, not stored
  if (select role from public.profiles where id = a) <> 'customer' then raise exception 'new user is not a customer'; end if;
  if (select phone from public.profiles where id = b) is not null then raise exception 'invalid phone was stored'; end if;

  -- Act as Asha (an ordinary signed-in customer).
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;

  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'customer can see % profiles (expected only her own)', n; end if;

  update public.profiles set full_name = 'Asha P' where id = a;
  update public.profiles set full_name = 'Hacked' where id = b;          -- someone else's row: no effect
  reset role;
  if (select full_name from public.profiles where id = b) <> 'Bina Shah' then raise exception 'customer changed another profile'; end if;
  if (select full_name from public.profiles where id = a) <> 'Asha P' then raise exception 'customer could not change her own name'; end if;

  -- Making herself admin must be refused.
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  ok := false;
  begin update public.profiles set role = 'admin' where id = a; exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'customer was able to change her role'; end if;

  -- Contact: allowed through the function, reading is admin-only, flooding is limited.
  perform public.submit_contact('Asha', 'asha@test.in', '', 'customer', 'Where is my order please?');
  select count(*) into n from public.contact_messages;
  if n <> 0 then raise exception 'customer can read contact messages'; end if;
  ok := false;
  begin insert into public.contact_messages (name, email, topic, message) values ('x', 'x@x.in', 'other', 'direct insert attempt'); exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'direct insert into contact_messages was allowed'; end if;
  perform public.submit_contact('Asha', 'asha@test.in', '', 'customer', 'Message number two here');
  perform public.submit_contact('Asha', 'asha@test.in', '', 'customer', 'Message number three here');
  perform public.submit_contact('Asha', 'asha@test.in', '', 'customer', 'Message number four here');
  perform public.submit_contact('Asha', 'asha@test.in', '', 'customer', 'Message number five here');
  ok := false;
  begin perform public.submit_contact('Asha', 'asha@test.in', '', 'customer', 'Message number six here'); exception when others then ok := sqlerrm like 'Too many%'; end;
  if not ok then raise exception 'sixth message in an hour was not refused'; end if;
  reset role;

  -- An admin sees all profiles and messages.
  update public.profiles set role = 'admin' where id = b;
  perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated;
  if (select count(*) from public.profiles) <> 2 then raise exception 'admin cannot see all profiles'; end if;
  if (select count(*) from public.contact_messages) <> 5 then raise exception 'admin cannot see messages'; end if;
  reset role;

  -- A visitor who is not signed in can send a message but read nothing.
  perform set_config('request.jwt.claim.sub', '', true);
  set local role anon;
  perform public.submit_contact('Guest', 'guest@test.in', '9812345678', 'seller', 'I make ladoos and want to sell');
  ok := false;
  begin select count(*) into n from public.profiles; exception when insufficient_privilege then ok := true; end;
  if not ok and n > 0 then raise exception 'visitor can read profiles'; end if;
  reset role;

  raise notice 'ALL CHECKS PASSED';
end $$;
