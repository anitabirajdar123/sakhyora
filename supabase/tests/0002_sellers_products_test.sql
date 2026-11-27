-- Checks 0002: seller applications, approval, product review, public catalogue, cart rules.
-- Run after 0001 + 0002 in a TEST database. Raises an error at the first broken rule.
do $$
declare seller uuid := '00000000-0000-0000-0000-0000000000a1';
        rival  uuid := '00000000-0000-0000-0000-0000000000a2';
        buyer  uuid := '00000000-0000-0000-0000-0000000000b1';
        admin  uuid := '00000000-0000-0000-0000-0000000000c1';
        p_ladoo uuid; p_lehenga uuid; n int; ok boolean; q int;
  procedure_as text;
begin
  insert into auth.users (id, raw_user_meta_data) values
    (seller, '{"full_name":"Sunita Patil"}'), (rival, '{"full_name":"Rival Seller"}'),
    (buyer, '{"full_name":"Asha Buyer"}'), (admin, '{"full_name":"Admin"}');
  update public.profiles set role = 'admin' where id = admin;

  -- 1. A customer applies to sell food without FSSAI: refused. With it: pending.
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  ok := false;
  begin perform public.seller_apply('Aai''s Kitchen', 'aais-kitchen', 'Fresh snacks', repeat('Traditional snacks made at home. ', 3),
    array['homemade-food', 'rental-dresses'], 'Solapur', '413001', '9876543210', '', '', ''); exception when others then ok := sqlerrm like '%FSSAI%'; end;
  if not ok then raise exception 'food seller without FSSAI was accepted'; end if;
  perform public.seller_apply('Aai''s Kitchen', 'aais-kitchen', 'Fresh snacks', repeat('Traditional snacks made at home. ', 3),
    array['homemade-food', 'rental-dresses'], 'Solapur', '413001', '9876543210', '', '12345678901234', '');
  reset role;
  if (select status from public.sellers where id = seller) <> 'pending' then raise exception 'application is not pending'; end if;

  -- 2. A pending seller may prepare products but they are not public.
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  p_ladoo := public.seller_save_product(null, jsonb_build_object('category_slug', 'homemade-food', 'title', 'Besan ladoo 500 g',
    'description', 'Roasted besan ladoo made with pure ghee, fresh every morning.', 'price_paise', 32000, 'stock', 3, 'is_veg', true), true);
  ok := false;
  begin perform public.seller_save_product(null, jsonb_build_object('category_slug', 'jewellery', 'title', 'Earrings',
    'description', 'A category she has not added to her shop.', 'price_paise', 50000), true); exception when others then ok := true; end;
  if not ok then raise exception 'product in a category outside the shop was accepted'; end if;
  ok := false;
  begin perform public.seller_save_product(null, jsonb_build_object('category_slug', 'rental-dresses', 'title', 'Bridal lehenga',
    'description', 'Maroon and gold bridal lehenga, dry-cleaned after each rental.', 'price_paise', 249900), true); exception when others then ok := sqlerrm like '%deposit%'; end;
  if not ok then raise exception 'rental without deposit was accepted'; end if;
  p_lehenga := public.seller_save_product(null, jsonb_build_object('category_slug', 'rental-dresses', 'title', 'Bridal lehenga',
    'description', 'Maroon and gold bridal lehenga, dry-cleaned after each rental.', 'price_paise', 249900, 'stock', 1,
    'rent_days', 3, 'deposit_paise', 200000), true);
  -- She cannot publish her own product by writing to the table.
  ok := false;
  begin update public.products set status = 'live' where id = p_ladoo; exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'seller could write the product status directly'; end if;
  reset role;

  set local role anon;
  if (select count(*) from public.catalog_search()) <> 0 then raise exception 'pending product is public'; end if;
  reset role;

  -- 3. Admin approves the seller and both products.
  perform set_config('request.jwt.claim.sub', admin::text, true); set local role authenticated;
  ok := false;
  begin perform public.admin_set_seller_status(seller, 'rejected', ''); exception when others then ok := true; end;
  if not ok then raise exception 'rejection without a reason was accepted'; end if;
  perform public.admin_set_seller_status(seller, 'approved');
  perform public.admin_set_product_status(p_ladoo, 'live');
  perform public.admin_set_product_status(p_lehenga, 'live');
  reset role;
  if (select role from public.profiles where id = seller) <> 'seller' then raise exception 'approved applicant did not become a seller'; end if;

  -- 4. Public catalogue: search and filters.
  set local role anon;
  if (select count(*) from public.catalog_search()) <> 2 then raise exception 'live products are not public'; end if;
  if (select count(*) from public.catalog_search('ladoo')) <> 1 then raise exception 'search by word failed'; end if;
  if (select count(*) from public.catalog_search(null, 'rental-dresses')) <> 1 then raise exception 'category filter failed'; end if;
  if (select count(*) from public.catalog_search(null, null, 100000)) <> 1 then raise exception 'min price filter failed'; end if;
  reset role;

  -- 5. Another seller cannot edit her product.
  perform set_config('request.jwt.claim.sub', rival::text, true); set local role authenticated;
  ok := false;
  begin perform public.seller_save_product(p_ladoo, '{}'::jsonb, false); exception when others then ok := true; end;
  if not ok then raise exception 'another user edited the product'; end if;
  reset role;

  -- 6. Cart rules.
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  q := public.cart_set(p_ladoo, 2, true);
  if q <> 2 then raise exception 'cart add failed'; end if;
  ok := false;
  begin perform public.cart_set(p_ladoo, 2, true); exception when others then ok := sqlerrm like 'Only 3 left%'; end;
  if not ok then raise exception 'cart allowed more than stock'; end if;
  ok := false;
  begin perform public.cart_set(p_lehenga, 1, true); exception when others then ok := sqlerrm like 'Rentals%'; end;
  if not ok then raise exception 'rental went into the cart'; end if;
  perform public.cart_set(p_ladoo, 0);
  if (select count(*) from public.cart_items) <> 0 then raise exception 'qty 0 did not remove the item'; end if;
  perform public.cart_set(p_ladoo, 1, true);
  reset role;
  perform set_config('request.jwt.claim.sub', rival::text, true); set local role authenticated;
  if (select count(*) from public.cart_items) <> 0 then raise exception 'one user can see another cart'; end if;
  reset role;

  -- 7. Editing a live product sends it back for review; the public stops seeing it.
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  perform public.seller_save_product(p_ladoo, jsonb_build_object('category_slug', 'homemade-food', 'title', 'Besan ladoo 1 kg',
    'description', 'Roasted besan ladoo made with pure ghee, fresh every morning.', 'price_paise', 60000, 'stock', 5, 'is_veg', true), false);
  reset role;
  if (select status from public.products where id = p_ladoo) <> 'pending' then raise exception 'edited live product stayed live'; end if;

  -- 8. Suspending the seller hides everything she sells.
  perform set_config('request.jwt.claim.sub', admin::text, true); set local role authenticated;
  perform public.admin_set_seller_status(seller, 'suspended', 'Quality complaints under review');
  reset role;
  set local role anon;
  if (select count(*) from public.catalog_search()) <> 0 then raise exception 'suspended seller still visible'; end if;
  reset role;

  raise notice 'ALL CHECKS PASSED (0002)';
end $$;
