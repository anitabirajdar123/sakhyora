-- SAKHYORA 0004: a proper shop flow.
--   * Sizes and colours (variants), each with its own stock and an optional own price.
--   * More product details: material, care, dispatch time.
--   * The admin adds products for any approved shop (published at once) and uploads their photos.
--   * Seller or admin picks the cover photo.
--   * Cart lines and order lines carry the chosen size / colour; stock is reserved per size / colour.

-- ===============================================================
-- 1. More product details
-- ===============================================================
alter table public.products
  add column if not exists material      text check (char_length(material) <= 80),
  add column if not exists care          text check (char_length(care) <= 300),
  add column if not exists ships_in_days int  check (ships_in_days between 1 and 15);

-- ===============================================================
-- 2. Variants (size / colour)
-- ===============================================================
create table public.product_variants (
  id           bigint generated always as identity primary key,
  product_id   uuid not null references public.products (id) on delete cascade,
  size         text not null default '' check (char_length(size) <= 30),
  color        text not null default '' check (char_length(color) <= 30),
  price_paise  int  check (price_paise between 100 and 50000000),     -- null = the product's price
  stock        int  not null default 0 check (stock between 0 and 100000),
  sort         int  not null default 0,
  active       boolean not null default true,                         -- removed options are switched off, never deleted (old orders point at them)
  check (size <> '' or color <> ''),
  unique (product_id, size, color)
);
create index product_variants_idx on public.product_variants (product_id, sort);
alter table public.product_variants enable row level security;
create policy "product variants read" on public.product_variants for select
  using (exists (select 1 from public.products p where p.id = product_id));   -- visible when its product is
revoke insert, update, delete on public.product_variants from anon, authenticated;

-- "Size M · Red"
create or replace function public.variant_label(p_size text, p_color text) returns text
language sql immutable set search_path = public as $$
  select nullif(concat_ws(' · ', case when coalesce(p_size, '') <> '' then 'Size ' || p_size end, nullif(p_color, '')), '');
$$;

-- A product with sizes / colours always shows the total of their stock.
create or replace function public.products_sync_stock() returns trigger
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  select sum(stock) into v from public.product_variants where product_id = new.id and active;
  if v is not null then new.stock := least(v, 100000); end if;
  return new;
end $$;
create trigger products_sync_stock before update on public.products
  for each row execute function public.products_sync_stock();

create or replace function public.variants_touch_product() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.products set stock = stock where id = coalesce(new.product_id, old.product_id);   -- the trigger above recomputes it
  return null;
end $$;
create trigger variants_touch_product after insert or update or delete on public.product_variants
  for each row execute function public.variants_touch_product();

-- ===============================================================
-- 3. Saving a product (one writer for sellers and admins)
-- ===============================================================
-- Checks that depend on the selling mode; returns the mode.
create or replace function public.product_check(p jsonb) returns public.selling_mode
language plpgsql stable security definer set search_path = public as $$
declare v_mode public.selling_mode;
begin
  select mode into v_mode from public.categories where slug = p ->> 'category_slug';
  if v_mode is null then raise exception 'Choose a category'; end if;
  if v_mode = 'rental' and ((p ->> 'deposit_paise') is null or (p ->> 'rent_days') is null) then
    raise exception 'Rental items need a rental period and a security deposit';
  end if;
  if v_mode = 'service' and (p ->> 'delivery_days') is null then raise exception 'Services need a delivery time'; end if;
  if v_mode = 'food' and (p ->> 'is_veg') is null then raise exception 'Mark the food as veg or non-veg'; end if;
  return v_mode;
end $$;

create or replace function public.product_write(p_seller uuid, p_id uuid, p jsonb, p_status public.product_status, v_mode public.selling_mode)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_shop boolean := v_mode in ('product', 'food');
begin
  if p_id is null then
    insert into public.products (seller_id, category_slug, subcategory, title, description, price_paise, mrp_paise, stock,
      weight, is_veg, shelf_life_days, rent_days, deposit_paise, late_fee_paise, delivery_days, revisions,
      material, care, ships_in_days, status)
    values (p_seller, p ->> 'category_slug', nullif(p ->> 'subcategory', ''), trim(p ->> 'title'), trim(p ->> 'description'),
      (p ->> 'price_paise')::int, nullif(p ->> 'mrp_paise', '')::int, coalesce(nullif(p ->> 'stock', '')::int, 0),
      case when v_mode = 'food' then nullif(p ->> 'weight', '') end,
      case when v_mode = 'food' then (p ->> 'is_veg')::boolean end,
      case when v_mode = 'food' then nullif(p ->> 'shelf_life_days', '')::int end,
      case when v_mode = 'rental' then (p ->> 'rent_days')::int end,
      case when v_mode = 'rental' then (p ->> 'deposit_paise')::int end,
      case when v_mode = 'rental' then nullif(p ->> 'late_fee_paise', '')::int end,
      case when v_mode = 'service' then (p ->> 'delivery_days')::int end,
      case when v_mode = 'service' then coalesce(nullif(p ->> 'revisions', '')::int, 0) end,
      case when v_mode = 'product' then nullif(trim(p ->> 'material'), '') end,
      case when v_mode = 'product' then nullif(trim(p ->> 'care'), '') end,
      case when v_shop then nullif(p ->> 'ships_in_days', '')::int end,
      p_status)
    returning id into v_id;
  else
    update public.products set
      category_slug = p ->> 'category_slug', subcategory = nullif(p ->> 'subcategory', ''), title = trim(p ->> 'title'),
      description = trim(p ->> 'description'), price_paise = (p ->> 'price_paise')::int,
      mrp_paise = nullif(p ->> 'mrp_paise', '')::int, stock = coalesce(nullif(p ->> 'stock', '')::int, 0),
      weight = case when v_mode = 'food' then nullif(p ->> 'weight', '') end,
      is_veg = case when v_mode = 'food' then (p ->> 'is_veg')::boolean end,
      shelf_life_days = case when v_mode = 'food' then nullif(p ->> 'shelf_life_days', '')::int end,
      rent_days = case when v_mode = 'rental' then (p ->> 'rent_days')::int end,
      deposit_paise = case when v_mode = 'rental' then (p ->> 'deposit_paise')::int end,
      late_fee_paise = case when v_mode = 'rental' then nullif(p ->> 'late_fee_paise', '')::int end,
      delivery_days = case when v_mode = 'service' then (p ->> 'delivery_days')::int end,
      revisions = case when v_mode = 'service' then coalesce(nullif(p ->> 'revisions', '')::int, 0) end,
      material = case when v_mode = 'product' then nullif(trim(p ->> 'material'), '') end,
      care = case when v_mode = 'product' then nullif(trim(p ->> 'care'), '') end,
      ships_in_days = case when v_shop then nullif(p ->> 'ships_in_days', '')::int end,
      status = p_status,
      review_note = case when p_status = 'rejected' then review_note end,
      updated_at = now()
    where id = p_id and seller_id = p_seller returning id into v_id;
    if v_id is null then raise exception 'Product not found'; end if;
  end if;

  -- Sizes / colours (only for things bought from the cart: products and food).
  if p ? 'variants' then
    perform public.product_variants_write(v_id, case when v_shop then p -> 'variants' else '[]'::jsonb end);
  end if;
  -- Plain stock for a product without options; the trigger replaces it with the options' total otherwise.
  update public.products set stock = coalesce(nullif(p ->> 'stock', '')::int, 0) where id = v_id;
  return v_id;
end $$;

-- Replace the option list. Options left out are switched off (kept for old orders).
create or replace function public.product_variants_write(p_product uuid, p_variants jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare r record; v_keys text[] := '{}'; v_key text;
begin
  if p_variants is null or jsonb_typeof(p_variants) <> 'array' then return; end if;
  if jsonb_array_length(p_variants) > 30 then raise exception 'Up to 30 sizes / colours per product'; end if;
  for r in
    select trim(coalesce(e ->> 'size', '')) as s, trim(coalesce(e ->> 'color', '')) as c,
           nullif(e ->> 'price_paise', '')::int as pr, coalesce(nullif(e ->> 'stock', '')::int, 0) as st, o
    from jsonb_array_elements(p_variants) with ordinality as t(e, o)
  loop
    if r.s = '' and r.c = '' then raise exception 'Each option needs a size or a colour'; end if;
    if r.st < 0 then raise exception 'Stock cannot be negative'; end if;
    v_key := lower(r.s) || chr(31) || lower(r.c);
    if v_key = any (v_keys) then raise exception 'The option "%" is listed twice', public.variant_label(r.s, r.c); end if;
    v_keys := v_keys || v_key;
    insert into public.product_variants (product_id, size, color, price_paise, stock, sort, active)
    values (p_product, r.s, r.c, r.pr, r.st, r.o, true)
    on conflict (product_id, size, color) do update
      set price_paise = excluded.price_paise, stock = excluded.stock, sort = excluded.sort, active = true;
  end loop;
  update public.product_variants set active = false
   where product_id = p_product and active and not ((lower(size) || chr(31) || lower(color)) = any (v_keys));
end $$;

-- Seller: same rules as before (draft / send for review; editing a live product sends it back for review).
create or replace function public.seller_save_product(p_id uuid, p jsonb, p_submit boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_seller public.sellers; v_mode public.selling_mode; v_cur public.product_status; v_status public.product_status;
begin
  select * into v_seller from public.sellers where id = auth.uid();
  if v_seller.id is null or v_seller.status not in ('pending', 'approved') then raise exception 'Only registered sellers can add products'; end if;
  if not ((p ->> 'category_slug') = any (v_seller.categories)) then raise exception 'Add this category to your shop first'; end if;
  v_mode := public.product_check(p);
  if p_id is null then
    v_status := case when p_submit then 'pending' else 'draft' end;
  else
    select status into v_cur from public.products where id = p_id and seller_id = auth.uid();
    if v_cur is null then raise exception 'Product not found'; end if;
    v_status := case when p_submit or v_cur = 'live' then 'pending' else 'draft' end;
  end if;
  return public.product_write(auth.uid(), p_id, p, v_status, v_mode);
end $$;

-- Admin: add a product to any approved shop, or edit any product. Publishing makes it live at once.
create or replace function public.admin_save_product(p_id uuid, p_seller uuid, p jsonb, p_publish boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_mode public.selling_mode; v_seller uuid; v_cur public.product_status; v_status public.product_status;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  v_mode := public.product_check(p);
  if p_id is null then
    if not exists (select 1 from public.sellers where id = p_seller and status = 'approved') then raise exception 'Choose an approved shop'; end if;
    v_seller := p_seller;
    v_status := case when p_publish then 'live' else 'draft' end;
  else
    select seller_id, status into v_seller, v_cur from public.products where id = p_id;
    if v_seller is null then raise exception 'Product not found'; end if;
    v_status := case when p_publish then 'live' else v_cur end;
  end if;
  return public.product_write(v_seller, p_id, p, v_status, v_mode);
end $$;

-- ===============================================================
-- 4. Photos: admin uploads, either side picks the cover
-- ===============================================================
create policy "sakhyora product images admin upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

create or replace function public.admin_add_product_image(p_product uuid, p_path text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_seller uuid; v_id bigint;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select seller_id into v_seller from public.products where id = p_product;
  if v_seller is null then raise exception 'Product not found'; end if;
  if split_part(p_path, '/', 1) <> v_seller::text or split_part(p_path, '/', 2) <> p_product::text then raise exception 'Wrong file'; end if;
  if (select count(*) from public.product_images where product_id = p_product) >= 6 then raise exception 'Up to 6 photos per product'; end if;
  insert into public.product_images (product_id, path, sort)
  values (p_product, p_path, coalesce((select max(sort) + 1 from public.product_images where product_id = p_product), 0))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.product_image_make_cover(p_image bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v_product uuid;
begin
  select i.product_id into v_product from public.product_images i join public.products p on p.id = i.product_id
   where i.id = p_image and (p.seller_id = auth.uid() or public.is_admin());
  if v_product is null then raise exception 'Photo not found'; end if;
  update public.product_images set sort = (select min(sort) - 1 from public.product_images where product_id = v_product) where id = p_image;
end $$;

-- ===============================================================
-- 5. Cart: one line per product + size / colour
-- ===============================================================
alter table public.cart_items drop constraint cart_items_pkey;
alter table public.cart_items add column id bigint generated always as identity primary key;
alter table public.cart_items add column variant_id bigint references public.product_variants (id) on delete cascade;
create unique index cart_items_line_idx on public.cart_items (user_id, product_id, coalesce(variant_id, 0));

create or replace function public.cart_set(p_product uuid, p_variant bigint, p_qty int, p_add boolean default false)
returns int language plpgsql security definer set search_path = public as $$
declare v public.products; vr public.product_variants; v_mode public.selling_mode; v_qty int; v_stock int;
begin
  if auth.uid() is null then raise exception 'Please log in to use the cart'; end if;
  -- Removing always works, even when the item is no longer for sale.
  if not p_add and p_qty <= 0 then
    delete from public.cart_items where user_id = auth.uid() and product_id = p_product and coalesce(variant_id, 0) = coalesce(p_variant, 0);
    return 0;
  end if;
  select * into v from public.products where id = p_product;
  if v.id is null or not public.product_is_public(v) then raise exception 'This item is not available'; end if;
  if v.seller_id = auth.uid() then raise exception 'You cannot buy from your own shop'; end if;
  select mode into v_mode from public.categories where slug = v.category_slug;
  if v_mode not in ('product', 'food') then raise exception 'Rentals and services are booked, not added to the cart'; end if;

  if exists (select 1 from public.product_variants where product_id = p_product and active) then
    if p_variant is null then raise exception 'Choose a size or colour first'; end if;
    select * into vr from public.product_variants where id = p_variant and product_id = p_product and active;
    if vr.id is null then raise exception 'This option is not available'; end if;
    v_stock := vr.stock;
  else
    if p_variant is not null then raise exception 'This option is not available'; end if;
    v_stock := v.stock;
  end if;

  v_qty := case when p_add then coalesce((select qty from public.cart_items where user_id = auth.uid() and product_id = p_product
                                           and coalesce(variant_id, 0) = coalesce(p_variant, 0)), 0) + p_qty else p_qty end;
  if v_qty <= 0 then
    delete from public.cart_items where user_id = auth.uid() and product_id = p_product and coalesce(variant_id, 0) = coalesce(p_variant, 0);
    return 0;
  end if;
  if v_stock = 0 then raise exception 'This is out of stock'; end if;
  if v_qty > v_stock then raise exception 'Only % left in stock', v_stock; end if;
  if v_qty > 20 then raise exception 'You can buy up to 20 at a time'; end if;
  insert into public.cart_items (user_id, product_id, variant_id, qty) values (auth.uid(), p_product, p_variant, v_qty)
  on conflict (user_id, product_id, coalesce(variant_id, 0)) do update set qty = excluded.qty;
  return v_qty;
end $$;

-- The old three-argument form keeps working for products without options.
create or replace function public.cart_set(p_product uuid, p_qty int, p_add boolean default false)
returns int language sql security definer set search_path = public as $$
  select public.cart_set(p_product, null::bigint, p_qty, p_add);
$$;

-- ===============================================================
-- 6. Orders remember the size / colour; stock is reserved per option
-- ===============================================================
alter table public.order_items
  add column variant_id    bigint references public.product_variants (id) on delete set null,
  add column variant_label text check (char_length(variant_label) <= 80);

create or replace function public.checkout_quote(p_coupon text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.site_settings; v_items int := 0; v_delivery int := 0; v_disc int := 0; r record; v_err text;
begin
  if auth.uid() is null then raise exception 'Please log in'; end if;
  select * into s from public.site_settings where id = 1;
  for r in
    select p.seller_id, sum(coalesce(vr.price_paise, p.price_paise) * ci.qty)::int as sub
    from public.cart_items ci join public.products p on p.id = ci.product_id
    left join public.product_variants vr on vr.id = ci.variant_id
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

  -- Lock products and options in the cart so two buyers cannot take the last piece at once.
  perform 1 from public.products p join public.cart_items ci on ci.product_id = p.id where ci.user_id = auth.uid() for update of p;
  perform 1 from public.product_variants vr join public.cart_items ci on ci.variant_id = vr.id where ci.user_id = auth.uid() for update of vr;
  if not exists (select 1 from public.cart_items where user_id = auth.uid()) then raise exception 'Your cart is empty'; end if;
  if exists (select 1 from public.cart_items ci join public.products p on p.id = ci.product_id
             left join public.product_variants vr on vr.id = ci.variant_id
             where ci.user_id = auth.uid() and (
               not public.product_is_public(p)
               or (ci.variant_id is not null and (not vr.active or vr.stock < ci.qty))
               or (ci.variant_id is null and (p.stock < ci.qty
                   or exists (select 1 from public.product_variants x where x.product_id = p.id and x.active))))) then
    raise exception 'Some items are no longer available in that quantity or size. Please check your cart.';
  end if;

  select sum(coalesce(vr.price_paise, p.price_paise) * ci.qty)::int into v_items
    from public.cart_items ci join public.products p on p.id = ci.product_id left join public.product_variants vr on vr.id = ci.variant_id
   where ci.user_id = auth.uid();
  if nullif(trim(p_coupon), '') is not null then v_disc := public.coupon_discount(p_coupon, auth.uid(), v_items); end if;
  select count(distinct p.seller_id) into v_n from public.cart_items ci join public.products p on p.id = ci.product_id where ci.user_id = auth.uid();

  insert into public.checkouts (user_id, items_total, delivery_total, discount, grand_total, coupon_code, payment_method, payment_status)
  values (auth.uid(), v_items, 0, v_disc, 0, case when v_disc > 0 then upper(trim(p_coupon)) end, p_method,
          case when p_method = 'cod' then 'cod_pending' else 'pending' end)
  returning id into v_checkout;

  v_status := case when p_method = 'cod' then 'placed'::public.order_status else 'pending_payment' end;
  v_left := v_disc;
  for r in
    select p.seller_id, sum(coalesce(vr.price_paise, p.price_paise) * ci.qty)::int as sub
    from public.cart_items ci join public.products p on p.id = ci.product_id left join public.product_variants vr on vr.id = ci.variant_id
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
    insert into public.order_items (order_id, product_id, title, image, category_slug, price_paise, qty, variant_id, variant_label)
    select v_order, p.id, p.title,
           (select i.path from public.product_images i where i.product_id = p.id order by i.sort limit 1),
           p.category_slug, coalesce(vr.price_paise, p.price_paise), ci.qty, vr.id, public.variant_label(vr.size, vr.color)
    from public.cart_items ci join public.products p on p.id = ci.product_id left join public.product_variants vr on vr.id = ci.variant_id
    where ci.user_id = auth.uid() and p.seller_id = r.seller_id
    order by ci.added_at, ci.id;
    insert into public.order_events (order_id, status, actor) values (v_order, v_status, auth.uid());
  end loop;

  update public.checkouts set delivery_total = v_delivery, grand_total = v_items + v_delivery - v_disc where id = v_checkout;
  -- Options: one cart line per option. The product total follows through the trigger.
  update public.product_variants vr set stock = vr.stock - ci.qty
    from public.cart_items ci where ci.user_id = auth.uid() and ci.variant_id = vr.id;
  update public.products p set stock = p.stock - ci.qty, updated_at = now()
    from public.cart_items ci where ci.user_id = auth.uid() and ci.product_id = p.id and ci.variant_id is null;
  delete from public.cart_items where user_id = auth.uid();

  return jsonb_build_object('checkout_id', v_checkout, 'amount', v_items + v_delivery - v_disc, 'method', p_method);
end $$;

-- Put the stock back for an order (used on every cancel).
create or replace function public.restock_order(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.product_variants vr set stock = vr.stock + x.q
    from (select variant_id, sum(qty)::int as q from public.order_items where order_id = p_order and variant_id is not null group by variant_id) x
   where x.variant_id = vr.id;
  update public.products p set stock = p.stock + x.q
    from (select product_id, sum(qty)::int as q from public.order_items where order_id = p_order and variant_id is null and product_id is not null group by product_id) x
   where x.product_id = p.id;
end $$;

-- ===============================================================
-- 7. Permissions
-- ===============================================================
revoke all on function public.products_sync_stock(), public.variants_touch_product(), public.product_check(jsonb),
  public.product_write(uuid, uuid, jsonb, public.product_status, public.selling_mode), public.product_variants_write(uuid, jsonb),
  public.restock_order(uuid)
from public, anon, authenticated;
revoke all on function public.admin_save_product(uuid, uuid, jsonb, boolean), public.admin_add_product_image(uuid, text),
  public.product_image_make_cover(bigint), public.cart_set(uuid, bigint, int, boolean), public.cart_set(uuid, int, boolean),
  public.variant_label(text, text)
from public, anon;
grant execute on function public.admin_save_product(uuid, uuid, jsonb, boolean), public.admin_add_product_image(uuid, text),
  public.product_image_make_cover(bigint), public.cart_set(uuid, bigint, int, boolean), public.cart_set(uuid, int, boolean)
to authenticated;
grant execute on function public.variant_label(text, text) to anon, authenticated;
