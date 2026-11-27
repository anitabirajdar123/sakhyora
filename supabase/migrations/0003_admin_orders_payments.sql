-- SAKHYORA 0003: admin controls (settings, coupons, roles, content), Phase 6 checkout/orders/payments, reviews.
-- Run after 0001 and 0002. Supabase: SQL Editor -> New query -> paste -> Run.

create extension if not exists pgcrypto with schema extensions;

-- ===============================================================
-- Site settings (one row) — edited from Admin > Content & settings
-- ===============================================================
create table public.site_settings (
  id                      int primary key default 1 check (id = 1),
  announcement            text not null default 'Every purchase supports a woman-run home business 💛' check (char_length(announcement) <= 140),
  hero_title              text not null default 'Empowering Women Entrepreneurs' check (char_length(hero_title) between 3 and 80),
  hero_subtitle           text not null default 'Shop unique products, book services and support home businesses.' check (char_length(hero_subtitle) <= 200),
  hero_image              text,
  contact_email           text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone           text check (char_length(contact_phone) <= 20),
  contact_whatsapp        text check (char_length(contact_whatsapp) <= 20),
  contact_address         text check (char_length(contact_address) <= 200),
  commission_pct          numeric(5,2) not null default 10 check (commission_pct between 0 and 50),
  delivery_fee_paise      int not null default 4900 check (delivery_fee_paise between 0 and 100000),
  free_delivery_over_paise int not null default 99900 check (free_delivery_over_paise between 0 and 10000000),
  cod_enabled             boolean not null default true,
  online_enabled          boolean not null default false,
  updated_at              timestamptz not null default now(),
  updated_by              uuid
);
insert into public.site_settings (id) values (1) on conflict do nothing;
alter table public.site_settings enable row level security;
create policy "settings public" on public.site_settings for select using (true);
revoke insert, update, delete on public.site_settings from anon, authenticated;

-- Secrets the database needs (payment signature checks). No one can read this table through the API.
create table public.app_secrets (key text primary key, value text not null);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;

create or replace function public.admin_update_settings(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.site_settings set
    announcement = coalesce(p ->> 'announcement', announcement),
    hero_title = coalesce(nullif(p ->> 'hero_title', ''), hero_title),
    hero_subtitle = coalesce(p ->> 'hero_subtitle', hero_subtitle),
    hero_image = case when p ? 'hero_image' then nullif(p ->> 'hero_image', '') else hero_image end,
    contact_email = case when p ? 'contact_email' then nullif(p ->> 'contact_email', '') else contact_email end,
    contact_phone = case when p ? 'contact_phone' then nullif(p ->> 'contact_phone', '') else contact_phone end,
    contact_whatsapp = case when p ? 'contact_whatsapp' then nullif(p ->> 'contact_whatsapp', '') else contact_whatsapp end,
    contact_address = case when p ? 'contact_address' then nullif(p ->> 'contact_address', '') else contact_address end,
    commission_pct = coalesce((p ->> 'commission_pct')::numeric, commission_pct),
    delivery_fee_paise = coalesce((p ->> 'delivery_fee_paise')::int, delivery_fee_paise),
    free_delivery_over_paise = coalesce((p ->> 'free_delivery_over_paise')::int, free_delivery_over_paise),
    cod_enabled = coalesce((p ->> 'cod_enabled')::boolean, cod_enabled),
    online_enabled = coalesce((p ->> 'online_enabled')::boolean, online_enabled),
    updated_at = now(), updated_by = auth.uid()
  where id = 1;
  if not (select cod_enabled or online_enabled from public.site_settings where id = 1) then
    raise exception 'Keep at least one payment method switched on';
  end if;
end $$;

-- Public bucket for banners and site images (admins upload).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "sakhyora site assets upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-assets' and public.is_admin());
create policy "sakhyora site assets delete" on storage.objects for delete to authenticated
  using (bucket_id = 'site-assets' and public.is_admin());
-- Admins may also tidy product photos of any seller.
create policy "sakhyora product images admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ===============================================================
-- People: admin sees everyone with email, and can change roles
-- ===============================================================

create or replace function public.admin_set_role(p_user uuid, p_role public.user_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_user = auth.uid() and p_role <> 'admin' then raise exception 'You cannot remove your own admin role'; end if;
  if p_role = 'seller' and not exists (select 1 from public.sellers where id = p_user and status = 'approved') then
    raise exception 'Approve their seller application instead';
  end if;
  update public.profiles set role = p_role where id = p_user;
end $$;

-- Admin quick edit of any product (title, description, prices, stock).
create or replace function public.admin_update_product(p_id uuid, p jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.products set
    title = coalesce(nullif(trim(p ->> 'title'), ''), title),
    description = coalesce(nullif(trim(p ->> 'description'), ''), description),
    price_paise = coalesce((p ->> 'price_paise')::int, price_paise),
    mrp_paise = case when p ? 'mrp_paise' then nullif(p ->> 'mrp_paise', '')::int else mrp_paise end,
    stock = coalesce((p ->> 'stock')::int, stock),
    updated_at = now()
  where id = p_id;
  if not found then raise exception 'Product not found'; end if;
end $$;

create or replace function public.admin_remove_product_image(p_image bigint)
returns text language plpgsql security definer set search_path = public as $$
declare v_path text;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  delete from public.product_images where id = p_image returning path into v_path;
  return v_path;
end $$;

-- Contact messages: admin moves them through new -> in progress -> closed, with a private note.
alter table public.contact_messages add column if not exists admin_note text check (char_length(admin_note) <= 1000);
create or replace function public.admin_update_message(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.contact_messages set status = p_status, admin_note = coalesce(nullif(trim(p_note), ''), admin_note) where id = p_id;
end $$;

-- ===============================================================
-- Coupons (Admin > Discounts)
-- ===============================================================
create table public.coupons (
  code              text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  description       text check (char_length(description) <= 120),
  kind              text not null check (kind in ('percent', 'flat')),
  value             int  not null check (value > 0),
  min_order_paise   int  not null default 0 check (min_order_paise >= 0),
  max_discount_paise int check (max_discount_paise > 0),
  starts_at         timestamptz,
  ends_at           timestamptz,
  usage_limit       int check (usage_limit > 0),
  per_user_limit    int not null default 1 check (per_user_limit between 1 and 100),
  active            boolean not null default true,
  created_at        timestamptz not null default now(),
  check (kind <> 'percent' or value between 1 and 90),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
alter table public.coupons enable row level security;
create policy "coupons admin read" on public.coupons for select to authenticated using (public.is_admin());
revoke insert, update, delete on public.coupons from anon, authenticated;

create or replace function public.admin_save_coupon(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  insert into public.coupons (code, description, kind, value, min_order_paise, max_discount_paise, starts_at, ends_at, usage_limit, per_user_limit, active)
  values (upper(trim(p ->> 'code')), nullif(p ->> 'description', ''), p ->> 'kind', (p ->> 'value')::int,
          coalesce(nullif(p ->> 'min_order_paise', '')::int, 0), nullif(p ->> 'max_discount_paise', '')::int,
          nullif(p ->> 'starts_at', '')::timestamptz, nullif(p ->> 'ends_at', '')::timestamptz,
          nullif(p ->> 'usage_limit', '')::int, coalesce(nullif(p ->> 'per_user_limit', '')::int, 1), coalesce((p ->> 'active')::boolean, true))
  on conflict (code) do update set description = excluded.description, kind = excluded.kind, value = excluded.value,
    min_order_paise = excluded.min_order_paise, max_discount_paise = excluded.max_discount_paise, starts_at = excluded.starts_at,
    ends_at = excluded.ends_at, usage_limit = excluded.usage_limit, per_user_limit = excluded.per_user_limit, active = excluded.active;
end $$;

-- ===============================================================
-- Addresses (customers manage their own)
-- ===============================================================
create table public.addresses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  name        text not null check (char_length(name) between 2 and 80),
  phone       text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1       text not null check (char_length(line1) between 3 and 120),
  line2       text check (char_length(line2) <= 120),
  landmark    text check (char_length(landmark) <= 80),
  city        text not null check (char_length(city) between 2 and 60),
  state       text not null check (char_length(state) between 2 and 40),
  pincode     text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  created_at  timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id, created_at desc);
alter table public.addresses enable row level security;
create policy "addresses own" on public.addresses for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant insert, update, delete on public.addresses to authenticated;

-- ===============================================================
-- Orders. One checkout = one payment; it holds one order per shop.
-- ===============================================================
create type public.order_status as enum ('pending_payment', 'placed', 'accepted', 'packed', 'shipped', 'delivered', 'cancelled');

create table public.checkouts (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id),
  items_total          int not null,
  delivery_total       int not null,
  discount             int not null default 0,
  grand_total          int not null check (grand_total >= 0),
  coupon_code          text references public.coupons (code),
  payment_method       text not null check (payment_method in ('cod', 'online')),
  payment_status       text not null check (payment_status in ('pending', 'paid', 'failed', 'cod_pending', 'cod_collected')),
  razorpay_order_id    text unique,
  razorpay_payment_id  text unique,
  paid_at              timestamptz,
  created_at           timestamptz not null default now()
);
create index checkouts_user_idx on public.checkouts (user_id, created_at desc);

create table public.orders (
  id                  uuid primary key default gen_random_uuid(),
  order_no            text not null unique,
  checkout_id         uuid not null references public.checkouts (id),
  customer_id         uuid not null references public.profiles (id),
  seller_id           uuid not null references public.sellers (id),
  status              public.order_status not null,
  items_total         int not null,
  delivery_fee        int not null,
  discount            int not null default 0,
  total               int not null,
  commission_pct      numeric(5,2) not null,
  commission_paise    int not null,
  seller_payout_paise int not null,
  ship_name           text not null,
  ship_phone          text not null,
  ship_address        text not null,
  tracking            text check (char_length(tracking) <= 200),
  cancel_reason       text check (char_length(cancel_reason) <= 300),
  refund_status       text not null default 'none' check (refund_status in ('none', 'due', 'refunded')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  delivered_at        timestamptz
);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_seller_idx on public.orders (seller_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);

create table public.order_items (
  id             bigint generated always as identity primary key,
  order_id       uuid not null references public.orders (id) on delete cascade,
  product_id     uuid references public.products (id) on delete set null,
  title          text not null,
  image          text,
  category_slug  text not null,
  price_paise    int not null,
  qty            int not null check (qty > 0)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  status      public.order_status not null,
  note        text,
  actor       uuid,
  created_at  timestamptz not null default now()
);

alter table public.checkouts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
create policy "checkouts read" on public.checkouts for select using (user_id = auth.uid() or public.is_admin());
-- A seller sees the payment status of checkouts that contain her orders (cash on delivery or paid).
create policy "checkouts read seller" on public.checkouts for select using (exists (select 1 from public.orders o where o.checkout_id = checkouts.id and o.seller_id = auth.uid()));
create policy "orders read" on public.orders for select using (customer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());
create policy "order items read" on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id));
create policy "order events read" on public.order_events for select using (exists (select 1 from public.orders o where o.id = order_id));
revoke insert, update, delete on public.checkouts, public.orders, public.order_items, public.order_events from anon, authenticated;

-- Coupon maths on an amount, for a given user. Raises a plain message when it cannot be used.
create or replace function public.coupon_discount(p_code text, p_user uuid, p_items int)
returns int language plpgsql stable security definer set search_path = public as $$
declare c public.coupons; v_used int; v_mine int; v int;
begin
  select * into c from public.coupons where code = upper(trim(p_code));
  if c.code is null or not c.active then raise exception 'This coupon is not valid'; end if;
  if c.starts_at is not null and now() < c.starts_at then raise exception 'This coupon is not active yet'; end if;
  if c.ends_at is not null and now() > c.ends_at then raise exception 'This coupon has expired'; end if;
  if p_items < c.min_order_paise then raise exception 'Add items worth ₹% to use this coupon', c.min_order_paise / 100; end if;
  select count(*), count(*) filter (where user_id = p_user) into v_used, v_mine
    from public.checkouts where coupon_code = c.code and payment_status <> 'failed';
  if c.usage_limit is not null and v_used >= c.usage_limit then raise exception 'This coupon has been fully used'; end if;
  if v_mine >= c.per_user_limit then raise exception 'You have already used this coupon'; end if;
  v := case when c.kind = 'percent' then round(p_items * c.value / 100.0)::int else c.value end;
  if c.max_discount_paise is not null then v := least(v, c.max_discount_paise); end if;
  return least(v, p_items);
end $$;

-- What checkout will charge for the current cart (shown before placing the order).
create or replace function public.checkout_quote(p_coupon text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.site_settings; v_items int := 0; v_delivery int := 0; v_disc int := 0; r record; v_err text;
begin
  if auth.uid() is null then raise exception 'Please log in'; end if;
  select * into s from public.site_settings where id = 1;
  for r in
    select p.seller_id, sum(p.price_paise * ci.qty)::int as sub
    from public.cart_items ci join public.products p on p.id = ci.product_id
    where ci.user_id = auth.uid() and public.product_is_public(p) group by p.seller_id
  loop
    v_items := v_items + r.sub;
    v_delivery := v_delivery + case when r.sub >= s.free_delivery_over_paise then 0 else s.delivery_fee_paise end;
  end loop;
  if nullif(trim(p_coupon), '') is not null then
    begin v_disc := public.coupon_discount(p_coupon, auth.uid(), v_items);
    exception when others then v_err := sqlerrm; end;
  end if;
  return jsonb_build_object('items', v_items, 'delivery', v_delivery, 'discount', v_disc,
    'total', v_items + v_delivery - v_disc, 'coupon_error', v_err,
    'cod_enabled', s.cod_enabled, 'online_enabled', s.online_enabled);
end $$;

-- Place the order: the server reads the cart, checks stock, prices everything and reserves stock.
create or replace function public.place_order(p_address uuid, p_coupon text, p_method text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare s public.site_settings; a public.addresses; v_checkout uuid; v_items int := 0; v_delivery int := 0; v_disc int := 0;
        r record; v_order uuid; v_fee int; v_share int; v_left int; v_n int; v_i int := 0; v_status public.order_status;
        v_comm int; v_addr text;
begin
  if auth.uid() is null then raise exception 'Please log in'; end if;
  select * into s from public.site_settings where id = 1;
  if p_method not in ('cod', 'online') then raise exception 'Choose a payment method'; end if;
  if p_method = 'cod' and not s.cod_enabled then raise exception 'Cash on delivery is not available right now'; end if;
  if p_method = 'online' and not s.online_enabled then raise exception 'Online payment is not available right now'; end if;
  select * into a from public.addresses where id = p_address and user_id = auth.uid();
  if a.id is null then raise exception 'Choose a delivery address'; end if;
  v_addr := concat_ws(', ', a.line1, nullif(a.line2, ''), nullif(a.landmark, ''), a.city, a.state || ' ' || a.pincode);

  -- Lock the products in the cart so two buyers cannot take the last piece at once.
  perform 1 from public.products p join public.cart_items ci on ci.product_id = p.id where ci.user_id = auth.uid() for update of p;
  if not exists (select 1 from public.cart_items where user_id = auth.uid()) then raise exception 'Your cart is empty'; end if;
  if exists (select 1 from public.cart_items ci join public.products p on p.id = ci.product_id
             where ci.user_id = auth.uid() and (not public.product_is_public(p) or p.stock < ci.qty)) then
    raise exception 'Some items are no longer available in that quantity. Please check your cart.';
  end if;

  select sum(p.price_paise * ci.qty)::int into v_items from public.cart_items ci join public.products p on p.id = ci.product_id where ci.user_id = auth.uid();
  if nullif(trim(p_coupon), '') is not null then v_disc := public.coupon_discount(p_coupon, auth.uid(), v_items); end if;
  select count(distinct p.seller_id) into v_n from public.cart_items ci join public.products p on p.id = ci.product_id where ci.user_id = auth.uid();

  insert into public.checkouts (user_id, items_total, delivery_total, discount, grand_total, coupon_code, payment_method, payment_status)
  values (auth.uid(), v_items, 0, v_disc, 0, case when v_disc > 0 then upper(trim(p_coupon)) end, p_method,
          case when p_method = 'cod' then 'cod_pending' else 'pending' end)
  returning id into v_checkout;

  v_status := case when p_method = 'cod' then 'placed'::public.order_status else 'pending_payment' end;
  v_left := v_disc;
  for r in
    select p.seller_id, sum(p.price_paise * ci.qty)::int as sub
    from public.cart_items ci join public.products p on p.id = ci.product_id
    where ci.user_id = auth.uid() group by p.seller_id order by p.seller_id
  loop
    v_i := v_i + 1;
    v_fee := case when r.sub >= s.free_delivery_over_paise then 0 else s.delivery_fee_paise end;
    -- Share the coupon across shops by value; the last shop takes the rounding remainder.
    v_share := case when v_i = v_n then v_left else round(v_disc::numeric * r.sub / v_items)::int end;
    v_left := v_left - v_share;
    v_comm := round((r.sub - v_share) * s.commission_pct / 100.0)::int;
    v_delivery := v_delivery + v_fee;
    insert into public.orders (order_no, checkout_id, customer_id, seller_id, status, items_total, delivery_fee, discount, total,
      commission_pct, commission_paise, seller_payout_paise, ship_name, ship_phone, ship_address)
    values ('SKY' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5)),
      v_checkout, auth.uid(), r.seller_id, v_status, r.sub, v_fee, v_share, r.sub + v_fee - v_share,
      s.commission_pct, v_comm, r.sub + v_fee - v_share - v_comm, a.name, a.phone, v_addr)
    returning id into v_order;
    insert into public.order_items (order_id, product_id, title, image, category_slug, price_paise, qty)
    select v_order, p.id, p.title,
           (select i.path from public.product_images i where i.product_id = p.id order by i.sort limit 1),
           p.category_slug, p.price_paise, ci.qty
    from public.cart_items ci join public.products p on p.id = ci.product_id
    where ci.user_id = auth.uid() and p.seller_id = r.seller_id;
    insert into public.order_events (order_id, status, actor) values (v_order, v_status, auth.uid());
  end loop;

  update public.checkouts set delivery_total = v_delivery, grand_total = v_items + v_delivery - v_disc where id = v_checkout;
  update public.products p set stock = p.stock - ci.qty, updated_at = now()
    from public.cart_items ci where ci.user_id = auth.uid() and ci.product_id = p.id;
  delete from public.cart_items where user_id = auth.uid();

  return jsonb_build_object('checkout_id', v_checkout, 'amount', v_items + v_delivery - v_disc, 'method', p_method);
end $$;

-- Put the stock back for an order (used on every cancel).
create or replace function public.restock_order(p_order uuid)
returns void language sql security definer set search_path = public as $$
  update public.products p set stock = p.stock + oi.qty from public.order_items oi where oi.order_id = p_order and oi.product_id = p.id;
$$;
revoke all on function public.restock_order(uuid) from public, anon, authenticated;

-- The server records the Razorpay order it created (once per checkout; each Razorpay order fits one checkout only).
create or replace function public.attach_razorpay_order(p_checkout uuid, p_rzp_order text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.checkouts set razorpay_order_id = p_rzp_order
   where id = p_checkout and user_id = auth.uid() and payment_method = 'online' and payment_status = 'pending' and razorpay_order_id is null;
  if not found then raise exception 'This payment cannot be started'; end if;
end $$;

-- Razorpay's signature proves the payment is real: HMAC-SHA256(order_id|payment_id) with the secret key.
create or replace function public.confirm_payment(p_checkout uuid, p_rzp_order text, p_rzp_payment text, p_signature text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare c public.checkouts; v_secret text; r record;
begin
  select * into c from public.checkouts where id = p_checkout and user_id = auth.uid() for update;
  if c.id is null then raise exception 'Checkout not found'; end if;
  if c.payment_status = 'paid' then return; end if;                -- already confirmed (safe to repeat)
  if c.payment_status <> 'pending' or c.razorpay_order_id is distinct from p_rzp_order then raise exception 'Payment does not match this order'; end if;
  select value into v_secret from public.app_secrets where key = 'razorpay_key_secret';
  if v_secret is null then raise exception 'Online payments are not set up'; end if;
  if encode(hmac(p_rzp_order || '|' || p_rzp_payment, v_secret, 'sha256'), 'hex') <> lower(p_signature) then
    raise exception 'Payment could not be verified';
  end if;
  update public.checkouts set payment_status = 'paid', razorpay_payment_id = p_rzp_payment, paid_at = now() where id = c.id;
  for r in select id from public.orders where checkout_id = c.id and status = 'pending_payment' loop
    update public.orders set status = 'placed', updated_at = now() where id = r.id;
    insert into public.order_events (order_id, status, note, actor) values (r.id, 'placed', 'Paid online', auth.uid());
  end loop;
end $$;

-- Customer gives up on an unpaid online checkout (or payment failed): orders cancelled, stock returned.
create or replace function public.cancel_unpaid_checkout(p_checkout uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  update public.checkouts set payment_status = 'failed' where id = p_checkout and user_id = auth.uid() and payment_status = 'pending';
  if not found then return; end if;
  for r in select id from public.orders where checkout_id = p_checkout and status = 'pending_payment' loop
    perform public.restock_order(r.id);
    update public.orders set status = 'cancelled', cancel_reason = 'Payment not completed', updated_at = now() where id = r.id;
    insert into public.order_events (order_id, status, note, actor) values (r.id, 'cancelled', 'Payment not completed', auth.uid());
  end loop;
end $$;

-- One place decides who may move an order where.
create or replace function public.update_order_status(p_order uuid, p_status public.order_status, p_note text default null, p_tracking text default null)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; v_admin boolean := public.is_admin(); v_seller boolean; v_customer boolean; v_ok boolean := false; v_paid boolean;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found'; end if;
  v_seller := o.seller_id = auth.uid(); v_customer := o.customer_id = auth.uid();
  if not (v_admin or v_seller or v_customer) then raise exception 'Order not found'; end if;
  if o.status in ('delivered', 'cancelled') and not v_admin then raise exception 'This order is already %', o.status; end if;

  if p_status = 'cancelled' then
    v_ok := v_admin or (v_seller and o.status in ('placed', 'accepted', 'packed')) or (v_customer and o.status in ('placed', 'accepted'));
    if not v_ok then raise exception 'This order can no longer be cancelled'; end if;
    if coalesce(trim(p_note), '') = '' then raise exception 'Please give a reason'; end if;
  elsif v_admin then v_ok := true;
  elsif v_seller then
    v_ok := (o.status, p_status) in (('placed', 'accepted'), ('accepted', 'packed'), ('packed', 'shipped'), ('shipped', 'delivered'), ('accepted', 'shipped'));
  end if;
  if not v_ok then raise exception 'You cannot change this order to %', p_status; end if;
  if p_status = o.status then return; end if;

  if p_status = 'cancelled' and o.status <> 'cancelled' then
    perform public.restock_order(o.id);
    select payment_status = 'paid' into v_paid from public.checkouts where id = o.checkout_id;
    update public.orders set refund_status = case when v_paid then 'due' else 'none' end where id = o.id;
  end if;
  update public.orders set status = p_status, updated_at = now(),
    tracking = coalesce(nullif(trim(p_tracking), ''), tracking),
    cancel_reason = case when p_status = 'cancelled' then left(trim(p_note), 300) else cancel_reason end,
    delivered_at = case when p_status = 'delivered' then now() else delivered_at end
  where id = o.id;
  -- Cash on delivery is collected once every order of the checkout is finished and at least one was delivered.
  update public.checkouts c set payment_status = 'cod_collected' where c.id = o.checkout_id and c.payment_status = 'cod_pending'
    and not exists (select 1 from public.orders x where x.checkout_id = c.id and x.status not in ('delivered', 'cancelled'))
    and exists (select 1 from public.orders x where x.checkout_id = c.id and x.status = 'delivered');
  insert into public.order_events (order_id, status, note, actor) values (o.id, p_status, nullif(trim(coalesce(p_note, p_tracking)), ''), auth.uid());
end $$;

create or replace function public.admin_mark_refunded(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.orders set refund_status = 'refunded', updated_at = now() where id = p_order and refund_status = 'due';
  if not found then raise exception 'No refund is due on this order'; end if;
  insert into public.order_events (order_id, status, note, actor) select id, status, 'Refund sent', auth.uid() from public.orders where id = p_order;
end $$;

-- ===============================================================
-- Reviews (customers rate delivered items; admin can hide)
-- ===============================================================
create table public.reviews (
  id             bigint generated always as identity primary key,
  order_item_id  bigint not null unique references public.order_items (id) on delete cascade,
  product_id     uuid references public.products (id) on delete set null,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  rating         int not null check (rating between 1 and 5),
  body           text check (char_length(body) <= 1000),
  status         text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at     timestamptz not null default now()
);
create index reviews_product_idx on public.reviews (product_id, created_at desc);
alter table public.reviews enable row level security;
create policy "reviews read" on public.reviews for select using (status = 'visible' or user_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.reviews from anon, authenticated;

create or replace function public.submit_review(p_item bigint, p_rating int, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare v_product uuid;
begin
  select oi.product_id into v_product from public.order_items oi join public.orders o on o.id = oi.order_id
   where oi.id = p_item and o.customer_id = auth.uid() and o.status = 'delivered';
  if not found then raise exception 'You can review an item once it is delivered'; end if;
  insert into public.reviews (order_item_id, product_id, user_id, rating, body)
  values (p_item, v_product, auth.uid(), p_rating, nullif(trim(p_body), ''))
  on conflict (order_item_id) do update set rating = excluded.rating, body = excluded.body, created_at = now();
end $$;

create or replace function public.admin_set_review_status(p_id bigint, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.reviews set status = p_status where id = p_id;
end $$;

-- Public review list with first names only.
create or replace function public.product_reviews(p_product uuid)
returns table (rating int, body text, created_at timestamptz, name text, avg numeric, total bigint)
language sql stable security definer set search_path = public as $$
  select r.rating, r.body, r.created_at, split_part(p.full_name, ' ', 1),
         round(avg(r.rating) over (), 1), count(*) over ()
  from public.reviews r join public.profiles p on p.id = r.user_id
  where r.product_id = p_product and r.status = 'visible'
  order by r.created_at desc limit 20;
$$;

-- ===============================================================
-- Admin dashboard numbers
-- ===============================================================
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_today timestamptz := date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return jsonb_build_object(
    'customers', (select count(*) from public.profiles),
    'sellers_live', (select count(*) from public.sellers where status = 'approved'),
    'sellers_waiting', (select count(*) from public.sellers where status = 'pending'),
    'products_live', (select count(*) from public.products where status = 'live'),
    'products_waiting', (select count(*) from public.products where status = 'pending'),
    'orders_today', (select count(*) from public.orders where created_at >= v_today and status <> 'pending_payment'),
    'orders_open', (select count(*) from public.orders where status in ('placed', 'accepted', 'packed', 'shipped')),
    'sales_today', (select coalesce(sum(total), 0) from public.orders where created_at >= v_today and status not in ('pending_payment', 'cancelled')),
    'sales_30d', (select coalesce(sum(total), 0) from public.orders where created_at >= now() - interval '30 days' and status not in ('pending_payment', 'cancelled')),
    'commission_30d', (select coalesce(sum(commission_paise), 0) from public.orders where created_at >= now() - interval '30 days' and status not in ('pending_payment', 'cancelled')),
    'refunds_due', (select count(*) from public.orders where refund_status = 'due'),
    'messages_new', (select count(*) from public.contact_messages where status = 'new'),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'sales', coalesce(x.s, 0), 'orders', coalesce(x.n, 0)) order by d)
      from generate_series((now() at time zone 'Asia/Kolkata')::date - 13, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
      left join (select (created_at at time zone 'Asia/Kolkata')::date as day, sum(total) s, count(*) n from public.orders
                 where status not in ('pending_payment', 'cancelled') group by 1) x on x.day = d::date), '[]'));
end $$;

create or replace function public.admin_list_users(p_q text default null, p_role text default null, p_limit int default 50, p_offset int default 0)
returns table (id uuid, email text, full_name text, phone text, city text, role public.user_role, created_at timestamptz, orders bigint, total bigint)
language sql stable security definer set search_path = public, auth as $$
  select p.id, u.email::text, p.full_name, p.phone, p.city, p.role, p.created_at,
         (select count(*) from public.orders o where o.customer_id = p.id),
         count(*) over ()
  from public.profiles p join auth.users u on u.id = p.id
  where public.is_admin()
    and (p_role is null or p.role::text = p_role)
    and (nullif(trim(p_q), '') is null or p.full_name ilike '%' || p_q || '%' or u.email ilike '%' || p_q || '%' or p.phone like '%' || p_q || '%')
  order by p.created_at desc
  limit least(p_limit, 100) offset greatest(p_offset, 0);
$$;

-- ===============================================================
-- Permissions
-- ===============================================================
revoke all on function public.admin_update_settings(jsonb), public.admin_list_users(text, text, int, int), public.admin_set_role(uuid, public.user_role),
  public.admin_update_product(uuid, jsonb), public.admin_remove_product_image(bigint), public.admin_update_message(bigint, text, text),
  public.admin_save_coupon(jsonb), public.coupon_discount(text, uuid, int), public.checkout_quote(text), public.place_order(uuid, text, text),
  public.attach_razorpay_order(uuid, text), public.confirm_payment(uuid, text, text, text), public.cancel_unpaid_checkout(uuid),
  public.update_order_status(uuid, public.order_status, text, text), public.admin_mark_refunded(uuid), public.submit_review(bigint, int, text),
  public.admin_set_review_status(bigint, text), public.product_reviews(uuid), public.admin_stats()
from public;
revoke all on function public.coupon_discount(text, uuid, int) from anon, authenticated;
grant execute on function public.admin_update_settings(jsonb), public.admin_list_users(text, text, int, int), public.admin_set_role(uuid, public.user_role),
  public.admin_update_product(uuid, jsonb), public.admin_remove_product_image(bigint), public.admin_update_message(bigint, text, text),
  public.admin_save_coupon(jsonb), public.checkout_quote(text), public.place_order(uuid, text, text),
  public.attach_razorpay_order(uuid, text), public.confirm_payment(uuid, text, text, text), public.cancel_unpaid_checkout(uuid),
  public.update_order_status(uuid, public.order_status, text, text), public.admin_mark_refunded(uuid), public.submit_review(bigint, int, text),
  public.admin_set_review_status(bigint, text), public.admin_stats()
to authenticated;
grant execute on function public.product_reviews(uuid) to anon, authenticated;
