-- Checks 0005: a signed-out visitor reads live products and approved shops, and nothing else.
do $$
declare seller uuid := '00000000-0000-0000-0000-0000000000a1'; admin uuid := '00000000-0000-0000-0000-0000000000c1';
        p_live uuid; p_draft uuid; n int;
begin
  insert into auth.users (id, raw_user_meta_data) values (seller, '{"full_name":"Sunita"}'), (admin, '{"full_name":"Admin"}');
  update public.profiles set role = 'admin' where id = admin;
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  perform public.seller_apply('Sunita Styles', 'sunita-styles', '', repeat('Handmade jewellery with love. ', 3), array['jewellery'], 'Pune', '411001', '9876543210', '', '', '');
  p_live := public.seller_save_product(null, jsonb_build_object('category_slug', 'jewellery', 'title', 'Neckpiece', 'description', 'Gold plated neckpiece with stones.', 'price_paise', 20000, 'stock', 3,
              'variants', jsonb_build_array(jsonb_build_object('color', 'Gold', 'stock', 3))), true);
  p_draft := public.seller_save_product(null, jsonb_build_object('category_slug', 'jewellery', 'title', 'Draft ring', 'description', 'Not ready to be shown to anyone yet.', 'price_paise', 20000, 'stock', 1), false);
  reset role;
  perform set_config('request.jwt.claim.sub', admin::text, true); set local role authenticated;
  perform public.admin_set_seller_status(seller, 'approved'); perform public.admin_set_product_status(p_live, 'live');
  reset role;

  perform set_config('request.jwt.claim.sub', '', true); set local role anon;
  select count(*) into n from public.products;           if n <> 1 then raise exception 'visitor sees % products, expected 1', n; end if;
  if not exists (select 1 from public.products where id = p_live) then raise exception 'visitor cannot open the live product'; end if;
  select count(*) into n from public.sellers;            if n <> 1 then raise exception 'visitor cannot see the shop'; end if;
  select count(*) into n from public.product_variants;   if n <> 1 then raise exception 'visitor cannot see the colours'; end if;
  perform count(*) from public.product_images;
  perform count(*) from public.reviews;
  if public.is_admin() then raise exception 'visitor counted as admin'; end if;
  reset role;
  raise notice 'ALL CHECKS PASSED (0005)';
end $$;
