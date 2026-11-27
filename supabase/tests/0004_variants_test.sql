-- Checks 0004: sizes / colours with their own stock and price, cart and orders per option, restock,
-- admin adding products and photos, cover photo, removing unavailable cart lines.
do $$
declare seller uuid := '00000000-0000-0000-0000-0000000000a1';
        buyer  uuid := '00000000-0000-0000-0000-0000000000b1';
        admin  uuid := '00000000-0000-0000-0000-0000000000c1';
        p1 uuid; p2 uuid; p3 uuid; addr uuid; q jsonb; res jsonb; v_s bigint; v_m bigint; v_l bigint; v_order uuid; ok boolean; n int; img bigint;
begin
  insert into auth.users (id, raw_user_meta_data) values (seller, '{"full_name":"Sunita"}'), (buyer, '{"full_name":"Asha"}'), (admin, '{"full_name":"Admin"}');
  update public.profiles set role = 'admin' where id = admin;

  -- Seller lists a kurti in sizes S (2 left) and M (3 left, costs more).
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  perform public.seller_apply('Sunita Styles', 'sunita-styles', '', repeat('Handmade clothes and jewellery. ', 3), array['jewellery', 'homemade-food'], 'Pune', '411001', '9876543210', '', '12345678901234', '');
  p1 := public.seller_save_product(null, jsonb_build_object('category_slug', 'jewellery', 'title', 'Oxidised bangle set',
          'description', 'Set of oxidised bangles, handmade and light.', 'price_paise', 50000, 'stock', 99,
          'material', 'Oxidised silver', 'care', 'Keep dry', 'ships_in_days', 2,
          'variants', jsonb_build_array(jsonb_build_object('size', '2.4', 'stock', 2), jsonb_build_object('size', '2.6', 'stock', 3, 'price_paise', 60000))), true);
  if (select stock from public.products where id = p1) <> 5 then raise exception 'product stock is not the total of its sizes'; end if;
  if (select material from public.products where id = p1) <> 'Oxidised silver' then raise exception 'material not saved'; end if;
  select id into v_s from public.product_variants where product_id = p1 and size = '2.4';
  select id into v_m from public.product_variants where product_id = p1 and size = '2.6';

  ok := false;  -- the same size twice is refused
  begin perform public.seller_save_product(p1, jsonb_build_object('category_slug', 'jewellery', 'title', 'Oxidised bangle set',
          'description', 'Set of oxidised bangles, handmade and light.', 'price_paise', 50000, 'stock', 1,
          'variants', jsonb_build_array(jsonb_build_object('size', '2.4'), jsonb_build_object('size', '2.4'))), true);
  exception when others then ok := sqlerrm like '%listed twice%'; end;
  if not ok then raise exception 'duplicate size accepted'; end if;

  ok := false;  -- the internal writer cannot be called from the app
  begin perform public.product_write(seller, null, '{}'::jsonb, 'live', 'product'); exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'product_write callable by a user'; end if;
  ok := false;  -- a seller is not an admin
  begin perform public.admin_save_product(null, seller, '{}'::jsonb, true); exception when others then ok := sqlerrm like 'Admins only%'; end;
  if not ok then raise exception 'seller used admin_save_product'; end if;
  reset role;

  -- Admin approves the shop and the product, and adds a second product directly (live at once).
  perform set_config('request.jwt.claim.sub', admin::text, true); set local role authenticated;
  perform public.admin_set_seller_status(seller, 'approved');
  perform public.admin_set_product_status(p1, 'live');
  p2 := public.admin_save_product(null, seller, jsonb_build_object('category_slug', 'homemade-food', 'title', 'Kaju katli',
          'description', 'Fresh kaju katli made with pure ghee.', 'price_paise', 30000, 'stock', 4, 'is_veg', true), true);
  if (select status from public.products where id = p2) <> 'live' or (select seller_id from public.products where id = p2) <> seller then
    raise exception 'admin product not live in the chosen shop';
  end if;
  ok := false;
  begin perform public.admin_add_product_image(p2, admin::text || '/' || p2::text || '/a.jpg'); exception when others then ok := sqlerrm like 'Wrong file%'; end;
  if not ok then raise exception 'admin photo in a wrong folder accepted'; end if;
  perform public.admin_add_product_image(p2, seller::text || '/' || p2::text || '/a.jpg');
  img := public.admin_add_product_image(p2, seller::text || '/' || p2::text || '/b.jpg');
  perform public.product_image_make_cover(img);
  if (select path from public.product_images where product_id = p2 order by sort limit 1) not like '%/b.jpg' then raise exception 'cover not changed'; end if;
  -- An edit by the admin without publishing keeps the status.
  perform public.admin_save_product(p2, null, jsonb_build_object('category_slug', 'homemade-food', 'title', 'Kaju katli (250 g)',
          'description', 'Fresh kaju katli made with pure ghee.', 'price_paise', 30000, 'stock', 4, 'is_veg', true), false);
  if (select status from public.products where id = p2) <> 'live' then raise exception 'admin edit changed the status'; end if;
  reset role;

  -- Buyer: a size must be chosen, stock is per size, prices per size.
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  ok := false;
  begin perform public.cart_set(p1, null::bigint, 1, true); exception when others then ok := sqlerrm like 'Choose a size%'; end;
  if not ok then raise exception 'added without a size'; end if;
  ok := false;
  begin perform public.cart_set(p1, v_s, 3, true); exception when others then ok := sqlerrm like 'Only 2 left%'; end;
  if not ok then raise exception 'size stock not checked'; end if;
  perform public.cart_set(p1, v_s, 2, true);
  perform public.cart_set(p1, v_m, 1, true);
  perform public.cart_set(p2, 1, true);                     -- old 3-argument form, product without sizes
  if (select count(*) from public.cart_items) <> 3 then raise exception 'expected three cart lines'; end if;
  q := public.checkout_quote(null);
  if (q ->> 'items')::int <> 2 * 50000 + 60000 + 30000 then raise exception 'quote wrong: %', q; end if;

  insert into public.addresses (name, phone, line1, city, state, pincode) values ('Asha', '9876500000', '12 MG Road', 'Pune', 'Maharashtra', '411001') returning id into addr;
  res := public.place_order(addr, null, 'cod');
  select id into v_order from public.orders where checkout_id = (res ->> 'checkout_id')::uuid;
  if (select stock from public.product_variants where id = v_s) <> 0 or (select stock from public.product_variants where id = v_m) <> 2
     or (select stock from public.products where id = p1) <> 2 or (select stock from public.products where id = p2) <> 3 then
    raise exception 'stock not reserved per size';
  end if;
  if (select variant_label from public.order_items where order_id = v_order and variant_id = v_m) <> 'Size 2.6'
     or (select price_paise from public.order_items where order_id = v_order and variant_id = v_m) <> 60000 then
    raise exception 'order line lost its size or price';
  end if;
  ok := false;
  begin perform public.cart_set(p1, v_s, 1, true); exception when others then ok := sqlerrm like '%out of stock%'; end;
  if not ok then raise exception 'sold-out size could be added'; end if;

  -- Cancelling puts every size back.
  perform public.update_order_status(v_order, 'cancelled', 'Ordered by mistake');
  if (select stock from public.product_variants where id = v_s) <> 2 or (select stock from public.product_variants where id = v_m) <> 3
     or (select stock from public.products where id = p1) <> 5 or (select stock from public.products where id = p2) <> 4 then
    raise exception 'restock wrong';
  end if;
  perform public.cart_set(p1, v_m, 1, true);
  reset role;

  -- Seller removes size 2.6: it is switched off (old order keeps it), the cart line blocks checkout but can be removed.
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  perform public.seller_save_product(p1, jsonb_build_object('category_slug', 'jewellery', 'title', 'Oxidised bangle set',
          'description', 'Set of oxidised bangles, handmade and light.', 'price_paise', 50000, 'stock', 0,
          'variants', jsonb_build_array(jsonb_build_object('size', '2.4', 'stock', 2), jsonb_build_object('size', '2.8', 'stock', 1))), false);
  if (select active from public.product_variants where id = v_m) then raise exception 'removed size still active'; end if;
  if (select stock from public.products where id = p1) <> 3 then raise exception 'stock not the total of active sizes'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub', admin::text, true); set local role authenticated;
  perform public.admin_set_product_status(p1, 'live');
  reset role;
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  ok := false;
  begin perform public.place_order(addr, null, 'cod'); exception when others then ok := sqlerrm like 'Some items are no longer available%'; end;
  if not ok then raise exception 'order placed with a removed size'; end if;
  perform public.cart_set(p1, v_m, 0);
  if exists (select 1 from public.cart_items) then raise exception 'could not remove an unavailable line'; end if;

  -- Removing all sizes turns it back into a plain product with the stock typed in.
  reset role;
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  perform public.seller_save_product(p1, jsonb_build_object('category_slug', 'jewellery', 'title', 'Oxidised bangle set',
          'description', 'Set of oxidised bangles, handmade and light.', 'price_paise', 50000, 'stock', 7, 'variants', '[]'::jsonb), false);
  if (select stock from public.products where id = p1) <> 7 then raise exception 'plain stock not restored'; end if;
  reset role;
  raise notice '0004 variants: all checks passed';
end $$;
