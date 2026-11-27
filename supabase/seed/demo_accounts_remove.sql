-- Removes the SAKHYORA demo accounts and everything they made (shops, products, orders, addresses, reviews).
-- Run in Supabase → SQL Editor when you no longer need them. Real customers and shops are not touched,
-- except: an order a real customer placed with a demo shop is removed with that shop.
-- Photos uploaded during testing stay in Storage → product-images (delete the d0000000-… folders there by hand).

do $$
declare demo uuid[] := array[
  'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003',
  'd0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000005']::uuid[];
begin
  delete from public.reviews r where r.user_id = any (demo)
     or r.order_item_id in (select oi.id from public.order_items oi join public.orders o on o.id = oi.order_id
                            where o.customer_id = any (demo) or o.seller_id = any (demo));
  delete from public.orders where customer_id = any (demo) or seller_id = any (demo);
  delete from public.checkouts c where c.user_id = any (demo) and not exists (select 1 from public.orders o where o.checkout_id = c.id);
  delete from auth.users where id = any (demo);   -- profiles, shops, products, sizes, cart and addresses go with them
end $$;

delete from public.coupons c where c.code = 'WELCOME10' and not exists (select 1 from public.checkouts x where x.coupon_code = c.code);
select 'Demo accounts removed' as result;
