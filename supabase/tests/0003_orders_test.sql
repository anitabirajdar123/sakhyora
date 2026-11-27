-- Checks 0003: settings, coupons, checkout pricing, stock, payment signature, order status rules, refunds, reviews.
do $$
declare seller uuid := '00000000-0000-0000-0000-0000000000a1';
        seller2 uuid := '00000000-0000-0000-0000-0000000000a2';
        buyer  uuid := '00000000-0000-0000-0000-0000000000b1';
        other  uuid := '00000000-0000-0000-0000-0000000000b2';
        admin  uuid := '00000000-0000-0000-0000-0000000000c1';
        p1 uuid; p2 uuid; addr uuid; res jsonb; q jsonb; v_order uuid; v_order2 uuid; v_item bigint; ok boolean; n int; v_checkout uuid;
        sig text;
begin
  insert into auth.users (id, raw_user_meta_data) values (seller, '{"full_name":"Sunita"}'), (seller2, '{"full_name":"Meera"}'),
    (buyer, '{"full_name":"Asha Buyer"}'), (other, '{"full_name":"Other"}'), (admin, '{"full_name":"Admin"}');
  update public.profiles set role = 'admin' where id = admin;

  -- Two approved shops with one live product each.
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  perform public.seller_apply('Aai Kitchen', 'aai-kitchen', '', repeat('Fresh homemade snacks daily. ', 3), array['homemade-food'], 'Solapur', '413001', '9876543210', '', '12345678901234', '');
  p1 := public.seller_save_product(null, jsonb_build_object('category_slug', 'homemade-food', 'title', 'Besan ladoo', 'description', 'Pure ghee besan ladoo, fresh every morning.', 'price_paise', 40000, 'stock', 5, 'is_veg', true), true);
  reset role;
  perform set_config('request.jwt.claim.sub', seller2::text, true); set local role authenticated;
  perform public.seller_apply('Meera Jewels', 'meera-jewels', '', repeat('Handmade jewellery with love. ', 3), array['jewellery'], 'Pune', '411001', '9876543211', '', '', '');
  p2 := public.seller_save_product(null, jsonb_build_object('category_slug', 'jewellery', 'title', 'Jhumka earrings', 'description', 'Kundan jhumka earrings, light and elegant.', 'price_paise', 70000, 'stock', 2), true);
  reset role;
  perform set_config('request.jwt.claim.sub', admin::text, true); set local role authenticated;
  perform public.admin_set_seller_status(seller, 'approved'); perform public.admin_set_seller_status(seller2, 'approved');
  perform public.admin_set_product_status(p1, 'live'); perform public.admin_set_product_status(p2, 'live');
  perform public.admin_update_settings('{"delivery_fee_paise": 5000, "free_delivery_over_paise": 60000, "commission_pct": 10}');
  ok := false;
  begin perform public.admin_update_settings('{"cod_enabled": false, "online_enabled": false}'); exception when others then ok := true; end;
  if not ok then raise exception 'both payment methods could be switched off'; end if;
  perform public.admin_save_coupon('{"code": "FIRST10", "kind": "percent", "value": 10, "min_order_paise": 50000, "per_user_limit": 1}');
  reset role;

  -- A customer cannot change settings or read coupons.
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  ok := false;
  begin perform public.admin_update_settings('{"commission_pct": 0}'); exception when others then ok := true; end;
  if not ok then raise exception 'customer changed settings'; end if;
  if (select count(*) from public.coupons) <> 0 then raise exception 'customer can read coupons'; end if;

  -- Cart: 2 ladoo (800) + 1 jhumka (700). Delivery: ladoo shop 800>=600 free; jhumka 700>=600 free.
  perform public.cart_set(p1, 2, true); perform public.cart_set(p2, 1, true);
  insert into public.addresses (name, phone, line1, city, state, pincode) values ('Asha', '9812345678', '12 MG Road', 'Pune', 'Maharashtra', '411001') returning id into addr;
  q := public.checkout_quote('FIRST10');
  if (q ->> 'items')::int <> 150000 or (q ->> 'delivery')::int <> 0 or (q ->> 'discount')::int <> 15000 or (q ->> 'total')::int <> 135000 then
    raise exception 'wrong quote: %', q;
  end if;
  q := public.checkout_quote('NOPE');
  if q ->> 'coupon_error' is null then raise exception 'bad coupon was not reported'; end if;

  -- Online is off: refused. Cash on delivery: placed, stock reserved, cart emptied, one order per shop.
  ok := false;
  begin perform public.place_order(addr, 'FIRST10', 'online'); exception when others then ok := sqlerrm like 'Online payment%'; end;
  if not ok then raise exception 'online payment accepted while switched off'; end if;
  res := public.place_order(addr, 'FIRST10', 'cod');
  if (res ->> 'amount')::int <> 135000 then raise exception 'wrong amount %', res; end if;
  reset role;
  if (select stock from public.products where id = p1) <> 3 then raise exception 'stock not reserved'; end if;
  if (select count(*) from public.cart_items) <> 0 then raise exception 'cart not emptied'; end if;
  if (select count(*) from public.orders) <> 2 then raise exception 'expected one order per shop'; end if;
  if (select sum(discount) from public.orders) <> 15000 then raise exception 'coupon split does not add up'; end if;
  if (select sum(commission_paise) from public.orders) <> 13500 then raise exception 'commission wrong: %', (select sum(commission_paise) from public.orders); end if;
  select id into v_order from public.orders where seller_id = seller;
  select id into v_order2 from public.orders where seller_id = seller2;

  -- Coupon can be used once per customer.
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  perform public.cart_set(p1, 2, true);
  q := public.checkout_quote('FIRST10');
  if q ->> 'coupon_error' is null then raise exception 'coupon reused'; end if;
  perform public.cart_set(p1, 0);

  -- Visibility: buyer sees 2 orders, seller sees only hers, a stranger none.
  if (select count(*) from public.orders) <> 2 then raise exception 'buyer cannot see her orders'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub', seller::text, true); set local role authenticated;
  if (select count(*) from public.orders) <> 1 then raise exception 'seller sees other shops orders'; end if;
  -- Seller flow: cannot skip to delivered; accept -> packed -> shipped -> delivered.
  ok := false;
  begin perform public.update_order_status(v_order, 'delivered'); exception when others then ok := true; end;
  if not ok then raise exception 'seller skipped straight to delivered'; end if;
  perform public.update_order_status(v_order, 'accepted');
  perform public.update_order_status(v_order, 'packed');
  perform public.update_order_status(v_order, 'shipped', null, 'DTDC 1234567');
  perform public.update_order_status(v_order, 'delivered');
  reset role;
  perform set_config('request.jwt.claim.sub', other::text, true); set local role authenticated;
  if (select count(*) from public.orders) <> 0 then raise exception 'stranger sees orders'; end if;
  ok := false;
  begin perform public.update_order_status(v_order2, 'cancelled', 'not mine'); exception when others then ok := true; end;
  if not ok then raise exception 'stranger cancelled an order'; end if;
  reset role;

  -- Customer cancels the jhumka order (still "placed"): stock returns.
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  ok := false;
  begin perform public.update_order_status(v_order2, 'cancelled', ''); exception when others then ok := true; end;
  if not ok then raise exception 'cancel without a reason accepted'; end if;
  perform public.update_order_status(v_order2, 'cancelled', 'Ordered by mistake');
  ok := false;
  begin perform public.update_order_status(v_order, 'cancelled', 'too late'); exception when others then ok := true; end;
  if not ok then raise exception 'delivered order cancelled by customer'; end if;
  -- Review the delivered item; cannot review the cancelled one.
  select oi.id into v_item from public.order_items oi where oi.order_id = v_order;
  perform public.submit_review(v_item, 5, 'Tastes like home!');
  ok := false;
  begin perform public.submit_review((select id from public.order_items where order_id = v_order2), 4, 'x'); exception when others then ok := true; end;
  if not ok then raise exception 'review of an undelivered item accepted'; end if;
  reset role;
  if (select stock from public.products where id = p2) <> 2 then raise exception 'stock not returned on cancel'; end if;
  if (select payment_status from public.checkouts) <> 'cod_collected' then raise exception 'COD not marked collected after the last delivery'; end if;
  set local role anon;
  if (select count(*) from public.product_reviews(p1)) <> 1 then raise exception 'review not public'; end if;
  reset role;

  -- Online payment: only a correct Razorpay signature marks the order paid.
  insert into public.app_secrets values ('razorpay_key_secret', 'test_secret_123');
  update public.site_settings set online_enabled = true;
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  perform public.cart_set(p2, 1, true);
  res := public.place_order(addr, null, 'online');
  v_checkout := (res ->> 'checkout_id')::uuid;
  perform public.attach_razorpay_order(v_checkout, 'order_ABC');
  ok := false;
  begin perform public.attach_razorpay_order(v_checkout, 'order_OTHER'); exception when others then ok := true; end;
  if not ok then raise exception 'razorpay order could be swapped'; end if;
  ok := false;
  begin perform public.confirm_payment(v_checkout, 'order_ABC', 'pay_1', 'forged'); exception when others then ok := sqlerrm like '%verified%'; end;
  if not ok then raise exception 'forged signature accepted'; end if;
  reset role;
  sig := encode(extensions.hmac('order_ABC|pay_1', 'test_secret_123', 'sha256'), 'hex');
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  perform public.confirm_payment(v_checkout, 'order_ABC', 'pay_1', sig);
  perform public.confirm_payment(v_checkout, 'order_ABC', 'pay_1', sig);   -- repeat is harmless
  -- A customer cannot read the secret.
  ok := false;
  begin perform count(*) from public.app_secrets; exception when insufficient_privilege then ok := true; end;
  if not ok then raise exception 'customer can read app_secrets'; end if;
  -- Cancel the paid order: refund becomes due.
  perform public.update_order_status((select id from public.orders where checkout_id = v_checkout), 'cancelled', 'Changed my mind');
  reset role;
  if (select status from public.orders where checkout_id = v_checkout) <> 'cancelled' then raise exception 'paid order not cancelled'; end if;
  if (select refund_status from public.orders where checkout_id = v_checkout) <> 'due' then raise exception 'refund not marked due'; end if;
  perform set_config('request.jwt.claim.sub', admin::text, true); set local role authenticated;
  perform public.admin_mark_refunded((select id from public.orders where checkout_id = v_checkout));
  if (select (public.admin_stats() ->> 'refunds_due')::int) <> 0 then raise exception 'refund still due'; end if;
  if (select count(*) from public.admin_list_users()) <> 5 then raise exception 'admin user list wrong'; end if;
  ok := false;
  begin perform public.admin_set_role(admin, 'customer'); exception when others then ok := true; end;
  if not ok then raise exception 'admin removed own admin role'; end if;
  reset role;

  -- Abandoned online checkout returns stock.
  perform set_config('request.jwt.claim.sub', buyer::text, true); set local role authenticated;
  perform public.cart_set(p1, 1, true);
  res := public.place_order(addr, null, 'online');
  perform public.cancel_unpaid_checkout((res ->> 'checkout_id')::uuid);
  reset role;
  if (select stock from public.products where id = p1) <> 3 then raise exception 'abandoned checkout kept the stock'; end if;

  raise notice 'ALL CHECKS PASSED (0003)';
end $$;
