-- SAKHYORA 0002: sellers (Phase 4), product catalogue and cart (Phase 5).
-- Run after 0001. Supabase: SQL Editor -> New query -> paste -> Run.
-- All writes that matter go through functions below; tables are read-only to the app.

create extension if not exists pg_trgm with schema extensions;

-- ===============================================================
-- Categories (mirrors web/src/lib/categories.ts)
-- ===============================================================
create type public.selling_mode as enum ('product', 'food', 'service', 'rental');

create table public.categories (
  slug  text primary key,
  name  text not null,
  mode  public.selling_mode not null,
  sort  int not null
);
insert into public.categories (slug, name, mode, sort) values
  ('jewellery', 'Jewellery & Accessories', 'product', 1),
  ('homemade-food', 'Homemade Food', 'food', 2),
  ('digital-services', 'Digital Media Services', 'service', 3),
  ('rental-dresses', 'Rental Dresses', 'rental', 4),
  ('rental-jewellery', 'Rental Jewellery', 'rental', 5),
  ('home-decor', 'Handmade Home Decor', 'product', 6);
alter table public.categories enable row level security;
create policy "categories public" on public.categories for select using (true);

-- ===============================================================
-- Sellers
-- ===============================================================
create type public.seller_status as enum ('pending', 'approved', 'rejected', 'suspended');

create table public.sellers (
  id            uuid primary key references public.profiles (id) on delete cascade,
  shop_name     text not null check (char_length(shop_name) between 3 and 60),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  tagline       text check (char_length(tagline) <= 120),
  story         text not null check (char_length(story) between 30 and 1500),
  categories    text[] not null check (cardinality(categories) between 1 and 6),
  city          text not null check (char_length(city) between 2 and 60),
  pincode       text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  phone         text not null check (phone ~ '^[6-9][0-9]{9}$'),
  whatsapp      text check (whatsapp ~ '^[6-9][0-9]{9}$'),
  fssai_no      text check (fssai_no ~ '^[0-9]{14}$'),
  gstin         text check (gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  status        public.seller_status not null default 'pending',
  review_note   text check (char_length(review_note) <= 300),
  applied_at    timestamptz not null default now(),
  reviewed_at   timestamptz,
  reviewed_by   uuid,
  updated_at    timestamptz not null default now()
);
create index sellers_status_idx on public.sellers (status, applied_at);
alter table public.sellers enable row level security;

-- Approved shops are public; a seller sees her own row; admins see all.
create policy "sellers read" on public.sellers for select
  using (status = 'approved' or id = auth.uid() or public.is_admin());

create table public.seller_documents (
  seller_id    uuid not null references public.sellers (id) on delete cascade,
  kind         text not null check (kind in ('id_proof', 'fssai', 'other')),
  path         text not null,
  uploaded_at  timestamptz not null default now(),
  primary key (seller_id, kind)
);
alter table public.seller_documents enable row level security;
create policy "seller docs read" on public.seller_documents for select using (seller_id = auth.uid() or public.is_admin());

-- Every column of sellers / documents is changed only by the functions below.
revoke insert, update, delete on public.sellers, public.seller_documents from anon, authenticated;

-- Storage: seller documents are private; product images are public.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seller-docs', 'seller-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "sakhyora seller docs upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'seller-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sakhyora seller docs read" on storage.objects for select to authenticated
  using (bucket_id = 'seller-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "sakhyora product images upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text
              and exists (select 1 from public.sellers s where s.id = auth.uid() and s.status in ('pending', 'approved')));
create policy "sakhyora product images delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Apply (or update the application). A rejected applicant who edits goes back to pending.
create or replace function public.seller_apply(
  p_shop_name text, p_slug text, p_tagline text, p_story text, p_categories text[], p_city text,
  p_pincode text, p_phone text, p_whatsapp text, p_fssai text, p_gstin text)
returns void language plpgsql security definer set search_path = public as $$
declare v_old public.sellers;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  if exists (select 1 from unnest(p_categories) c where c not in (select slug from public.categories)) then
    raise exception 'Unknown category';
  end if;
  if 'homemade-food' = any (p_categories) and nullif(trim(p_fssai), '') is null then
    raise exception 'An FSSAI registration number is required to sell homemade food';
  end if;
  if exists (select 1 from public.sellers where slug = lower(p_slug) and id <> auth.uid()) then
    raise exception 'That shop address is taken — try another';
  end if;
  select * into v_old from public.sellers where id = auth.uid();
  if v_old.status = 'suspended' then raise exception 'This shop is suspended. Please contact us.'; end if;

  insert into public.sellers (id, shop_name, slug, tagline, story, categories, city, pincode, phone, whatsapp, fssai_no, gstin)
  values (auth.uid(), trim(p_shop_name), lower(p_slug), nullif(trim(p_tagline), ''), trim(p_story), p_categories, trim(p_city),
          p_pincode, p_phone, nullif(p_whatsapp, ''), nullif(trim(p_fssai), ''), nullif(upper(trim(p_gstin)), ''))
  on conflict (id) do update set
    shop_name = excluded.shop_name, slug = excluded.slug, tagline = excluded.tagline, story = excluded.story,
    categories = excluded.categories, city = excluded.city, pincode = excluded.pincode, phone = excluded.phone,
    whatsapp = excluded.whatsapp, fssai_no = excluded.fssai_no, gstin = excluded.gstin, updated_at = now(),
    status = case when public.sellers.status = 'rejected' then 'pending'::public.seller_status else public.sellers.status end;
end $$;

create or replace function public.seller_save_document(p_kind text, p_path text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.sellers where id = auth.uid()) then raise exception 'Apply as a seller first'; end if;
  if split_part(p_path, '/', 1) <> auth.uid()::text then raise exception 'Wrong file'; end if;
  insert into public.seller_documents (seller_id, kind, path) values (auth.uid(), p_kind, p_path)
  on conflict (seller_id, kind) do update set path = excluded.path, uploaded_at = now();
end $$;

-- Admin decides. Approval makes the person a seller; a suspension hides her products.
create or replace function public.admin_set_seller_status(p_seller uuid, p_status public.seller_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_status in ('rejected', 'suspended') and coalesce(trim(p_note), '') = '' then raise exception 'Write a reason — the seller will see it'; end if;
  update public.sellers set status = p_status, review_note = nullif(trim(p_note), ''), reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_seller;
  if not found then raise exception 'Seller not found'; end if;
  if p_status = 'approved' then
    update public.profiles set role = 'seller' where id = p_seller and role = 'customer';
  end if;
end $$;

-- ===============================================================
-- Products
-- ===============================================================
create type public.product_status as enum ('draft', 'pending', 'live', 'rejected', 'hidden');

create table public.products (
  id              uuid primary key default gen_random_uuid(),
  seller_id       uuid not null references public.sellers (id) on delete cascade,
  category_slug   text not null references public.categories (slug),
  subcategory     text check (char_length(subcategory) <= 60),
  title           text not null check (char_length(title) between 3 and 100),
  description     text not null check (char_length(description) between 20 and 3000),
  price_paise     int  not null check (price_paise between 100 and 50000000),
  mrp_paise       int  check (mrp_paise is null or mrp_paise >= price_paise),
  stock           int  not null default 0 check (stock between 0 and 100000),
  -- food
  weight          text check (char_length(weight) <= 40),
  is_veg          boolean,
  shelf_life_days int  check (shelf_life_days between 1 and 365),
  -- rental (booking itself arrives in Phase 7)
  rent_days       int  check (rent_days between 1 and 30),
  deposit_paise   int  check (deposit_paise between 0 and 50000000),
  late_fee_paise  int  check (late_fee_paise between 0 and 5000000),
  -- service (booking arrives in Phase 8)
  delivery_days   int  check (delivery_days between 1 and 60),
  revisions       int  check (revisions between 0 and 10),
  status          public.product_status not null default 'draft',
  review_note     text check (char_length(review_note) <= 300),
  featured        boolean not null default false,
  search          tsvector generated always as (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(subcategory, '') || ' ' || coalesce(description, ''))) stored,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index products_live_idx on public.products (status, category_slug, created_at desc);
create index products_seller_idx on public.products (seller_id, updated_at desc);
create index products_search_idx on public.products using gin (search);
create index products_title_trgm on public.products using gin (title extensions.gin_trgm_ops);
alter table public.products enable row level security;

create or replace function public.product_is_public(p public.products) returns boolean
language sql stable security definer set search_path = public as $$
  select p.status = 'live' and exists (select 1 from public.sellers s where s.id = p.seller_id and s.status = 'approved');
$$;

create policy "products read" on public.products for select
  using (public.product_is_public(products) or seller_id = auth.uid() or public.is_admin());

create table public.product_images (
  id          bigint generated always as identity primary key,
  product_id  uuid not null references public.products (id) on delete cascade,
  path        text not null,
  sort        int not null default 0,
  created_at  timestamptz not null default now()
);
create index product_images_idx on public.product_images (product_id, sort);
alter table public.product_images enable row level security;
create policy "product images read" on public.product_images for select
  using (exists (select 1 from public.products p where p.id = product_id));   -- visible when its product is

revoke insert, update, delete on public.products, public.product_images from anon, authenticated;

-- Seller creates or edits a product. p_submit = true sends it for review (pending); otherwise it is a draft.
-- Any edit to a live product sends it back for review.
create or replace function public.seller_save_product(p_id uuid, p jsonb, p_submit boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_seller public.sellers; v_mode public.selling_mode; v_id uuid; v_cat text := p ->> 'category_slug';
begin
  select * into v_seller from public.sellers where id = auth.uid();
  if v_seller.id is null or v_seller.status not in ('pending', 'approved') then raise exception 'Only registered sellers can add products'; end if;
  if not (v_cat = any (v_seller.categories)) then raise exception 'Add this category to your shop first'; end if;
  select mode into v_mode from public.categories where slug = v_cat;

  if v_mode = 'rental' and ((p ->> 'deposit_paise') is null or (p ->> 'rent_days') is null) then
    raise exception 'Rental items need a rental period and a security deposit';
  end if;
  if v_mode = 'service' and (p ->> 'delivery_days') is null then raise exception 'Services need a delivery time'; end if;
  if v_mode = 'food' and (p ->> 'is_veg') is null then raise exception 'Mark the food as veg or non-veg'; end if;

  if p_id is null then
    insert into public.products (seller_id, category_slug, subcategory, title, description, price_paise, mrp_paise, stock,
      weight, is_veg, shelf_life_days, rent_days, deposit_paise, late_fee_paise, delivery_days, revisions, status)
    values (auth.uid(), v_cat, nullif(p ->> 'subcategory', ''), trim(p ->> 'title'), trim(p ->> 'description'),
      (p ->> 'price_paise')::int, nullif(p ->> 'mrp_paise', '')::int, coalesce((p ->> 'stock')::int, 0),
      case when v_mode = 'food' then nullif(p ->> 'weight', '') end,
      case when v_mode = 'food' then (p ->> 'is_veg')::boolean end,
      case when v_mode = 'food' then nullif(p ->> 'shelf_life_days', '')::int end,
      case when v_mode = 'rental' then (p ->> 'rent_days')::int end,
      case when v_mode = 'rental' then (p ->> 'deposit_paise')::int end,
      case when v_mode = 'rental' then nullif(p ->> 'late_fee_paise', '')::int end,
      case when v_mode = 'service' then (p ->> 'delivery_days')::int end,
      case when v_mode = 'service' then coalesce(nullif(p ->> 'revisions', '')::int, 0) end,
      case when p_submit then 'pending'::public.product_status else 'draft' end)
    returning id into v_id;
  else
    update public.products set
      category_slug = v_cat, subcategory = nullif(p ->> 'subcategory', ''), title = trim(p ->> 'title'),
      description = trim(p ->> 'description'), price_paise = (p ->> 'price_paise')::int,
      mrp_paise = nullif(p ->> 'mrp_paise', '')::int, stock = coalesce((p ->> 'stock')::int, 0),
      weight = case when v_mode = 'food' then nullif(p ->> 'weight', '') end,
      is_veg = case when v_mode = 'food' then (p ->> 'is_veg')::boolean end,
      shelf_life_days = case when v_mode = 'food' then nullif(p ->> 'shelf_life_days', '')::int end,
      rent_days = case when v_mode = 'rental' then (p ->> 'rent_days')::int end,
      deposit_paise = case when v_mode = 'rental' then (p ->> 'deposit_paise')::int end,
      late_fee_paise = case when v_mode = 'rental' then nullif(p ->> 'late_fee_paise', '')::int end,
      delivery_days = case when v_mode = 'service' then (p ->> 'delivery_days')::int end,
      revisions = case when v_mode = 'service' then coalesce(nullif(p ->> 'revisions', '')::int, 0) end,
      status = case when p_submit then 'pending'::public.product_status
                    when status = 'live' then 'pending'::public.product_status else 'draft' end,
      review_note = null, updated_at = now()
    where id = p_id and seller_id = auth.uid() returning id into v_id;
    if v_id is null then raise exception 'Product not found'; end if;
  end if;
  return v_id;
end $$;

-- Hide / show (only between live and hidden) and delete (only if never sold — orders arrive in Phase 6).
create or replace function public.seller_set_product_visibility(p_id uuid, p_visible boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.products set status = case when p_visible then 'live'::public.product_status else 'hidden' end, updated_at = now()
   where id = p_id and seller_id = auth.uid() and status in ('live', 'hidden')
     and (not p_visible or review_note is null);
  if not found then raise exception 'Only an approved product can be hidden or shown again'; end if;
end $$;

create or replace function public.seller_delete_product(p_id uuid)
returns setof text language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.products where id = p_id and seller_id = auth.uid()) then raise exception 'Product not found'; end if;
  return query select path from public.product_images where product_id = p_id;   -- the app removes the files
  delete from public.products where id = p_id and seller_id = auth.uid();
end $$;

create or replace function public.seller_add_product_image(p_product uuid, p_path text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not exists (select 1 from public.products where id = p_product and seller_id = auth.uid()) then raise exception 'Product not found'; end if;
  if split_part(p_path, '/', 1) <> auth.uid()::text or split_part(p_path, '/', 2) <> p_product::text then raise exception 'Wrong file'; end if;
  if (select count(*) from public.product_images where product_id = p_product) >= 6 then raise exception 'Up to 6 photos per product'; end if;
  insert into public.product_images (product_id, path, sort)
  values (p_product, p_path, coalesce((select max(sort) + 1 from public.product_images where product_id = p_product), 0))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.seller_remove_product_image(p_image bigint)
returns text language plpgsql security definer set search_path = public as $$
declare v_path text;
begin
  delete from public.product_images i using public.products p
   where i.id = p_image and p.id = i.product_id and p.seller_id = auth.uid()
  returning i.path into v_path;
  if v_path is null then raise exception 'Photo not found'; end if;
  return v_path;
end $$;

create or replace function public.admin_set_product_status(p_id uuid, p_status public.product_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_status = 'rejected' and coalesce(trim(p_note), '') = '' then raise exception 'Write a reason — the seller will see it'; end if;
  update public.products set status = p_status, review_note = case when p_status = 'rejected' then trim(p_note) end, updated_at = now()
   where id = p_id;
  if not found then raise exception 'Product not found'; end if;
end $$;

create or replace function public.admin_set_featured(p_id uuid, p_featured boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.products set featured = p_featured where id = p_id;
end $$;

-- ===============================================================
-- Public catalogue reads
-- ===============================================================
create or replace function public.catalog_search(
  p_q text default null, p_category text default null, p_min int default null, p_max int default null,
  p_sort text default 'new', p_limit int default 24, p_offset int default 0, p_featured boolean default false)
returns table (id uuid, title text, category_slug text, subcategory text, price_paise int, mrp_paise int, stock int,
               rent_days int, deposit_paise int, delivery_days int, is_veg boolean, featured boolean,
               image text, shop_name text, shop_slug text, city text, total bigint)
language sql stable security definer set search_path = public, extensions as $$
  with f as (
    select p.*, s.shop_name, s.slug as shop_slug, s.city
    from public.products p join public.sellers s on s.id = p.seller_id
    where p.status = 'live' and s.status = 'approved'
      and (p_category is null or p.category_slug = p_category)
      and (p_min is null or p.price_paise >= p_min)
      and (p_max is null or p.price_paise <= p_max)
      and (not p_featured or p.featured)
      and (nullif(trim(p_q), '') is null
           or p.search @@ plainto_tsquery('simple', p_q)
           or p.title ilike '%' || trim(p_q) || '%'
           or s.shop_name ilike '%' || trim(p_q) || '%')
  )
  select f.id, f.title, f.category_slug, f.subcategory, f.price_paise, f.mrp_paise, f.stock, f.rent_days, f.deposit_paise,
         f.delivery_days, f.is_veg, f.featured,
         (select i.path from public.product_images i where i.product_id = f.id order by i.sort limit 1),
         f.shop_name, f.shop_slug, f.city, count(*) over ()
  from f
  order by case when p_sort = 'price_asc' then f.price_paise end asc,
           case when p_sort = 'price_desc' then f.price_paise end desc,
           f.featured desc, f.created_at desc, f.id
  limit least(greatest(p_limit, 1), 48) offset greatest(p_offset, 0);
$$;

-- ===============================================================
-- Cart (customers; only things that can be bought now: products and food)
-- ===============================================================
create table public.cart_items (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  qty         int  not null check (qty between 1 and 20),
  added_at    timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.cart_items enable row level security;
create policy "cart read own" on public.cart_items for select using (user_id = auth.uid());
revoke insert, update, delete on public.cart_items from anon, authenticated;

create or replace function public.cart_set(p_product uuid, p_qty int, p_add boolean default false)
returns int language plpgsql security definer set search_path = public as $$
declare v public.products; v_mode public.selling_mode; v_qty int;
begin
  if auth.uid() is null then raise exception 'Please log in to use the cart'; end if;
  select * into v from public.products where id = p_product;
  if v.id is null or not public.product_is_public(v) then raise exception 'This item is not available'; end if;
  if v.seller_id = auth.uid() then raise exception 'You cannot buy from your own shop'; end if;
  select mode into v_mode from public.categories where slug = v.category_slug;
  if v_mode not in ('product', 'food') then raise exception 'Rentals and services are booked, not added to the cart'; end if;

  v_qty := case when p_add then coalesce((select qty from public.cart_items where user_id = auth.uid() and product_id = p_product), 0) + p_qty else p_qty end;
  if v_qty <= 0 then
    delete from public.cart_items where user_id = auth.uid() and product_id = p_product;
    return 0;
  end if;
  if v_qty > least(v.stock, 20) then raise exception 'Only % left in stock', v.stock; end if;
  insert into public.cart_items (user_id, product_id, qty) values (auth.uid(), p_product, v_qty)
  on conflict (user_id, product_id) do update set qty = excluded.qty;
  return v_qty;
end $$;

-- ===============================================================
-- Permissions
-- ===============================================================
revoke all on function public.seller_apply(text, text, text, text, text[], text, text, text, text, text, text),
  public.seller_save_document(text, text), public.admin_set_seller_status(uuid, public.seller_status, text),
  public.seller_save_product(uuid, jsonb, boolean), public.seller_set_product_visibility(uuid, boolean),
  public.seller_delete_product(uuid), public.seller_add_product_image(uuid, text), public.seller_remove_product_image(bigint),
  public.admin_set_product_status(uuid, public.product_status, text), public.admin_set_featured(uuid, boolean),
  public.cart_set(uuid, int, boolean), public.catalog_search(text, text, int, int, text, int, int, boolean),
  public.product_is_public(public.products)
from public;
grant execute on function public.seller_apply(text, text, text, text, text[], text, text, text, text, text, text),
  public.seller_save_document(text, text), public.admin_set_seller_status(uuid, public.seller_status, text),
  public.seller_save_product(uuid, jsonb, boolean), public.seller_set_product_visibility(uuid, boolean),
  public.seller_delete_product(uuid), public.seller_add_product_image(uuid, text), public.seller_remove_product_image(bigint),
  public.admin_set_product_status(uuid, public.product_status, text), public.admin_set_featured(uuid, boolean),
  public.cart_set(uuid, int, boolean)
to authenticated;
grant execute on function public.catalog_search(text, text, int, int, text, int, int, boolean), public.product_is_public(public.products)
to anon, authenticated;
