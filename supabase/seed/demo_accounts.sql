-- SAKHYORA demo accounts — for testing every flow. Run in Supabase → SQL Editor AFTER migrations 0001–0004.
-- Safe to run again: nothing is duplicated. Remove everything later with demo_accounts_remove.sql.
--
--   Password for every account:  Sakhyora@123
--   demo.admin@example.com      Admin           → /admin
--   demo.seller@example.com     Seller (approved) "Asha Creations" — jewellery & home decor
--   demo.kitchen@example.com    Seller (approved) "Aai's Kitchen"  — homemade food
--   demo.newseller@example.com  Seller (waiting)  — approve her from Admin → Sellers
--   demo.customer@example.com   Customer, with a saved delivery address
--   Coupon: WELCOME10 (10% off orders of ₹500 or more)

do $$
declare
  pw text := extensions.crypt('Sakhyora@123', extensions.gen_salt('bf'));
  u record;
begin
  for u in select * from (values
    ('d0000000-0000-4000-8000-000000000001'::uuid, 'demo.admin@example.com',     'Demo Admin',        '9800000001'),
    ('d0000000-0000-4000-8000-000000000002'::uuid, 'demo.seller@example.com',    'Asha Patil',        '9800000002'),
    ('d0000000-0000-4000-8000-000000000003'::uuid, 'demo.kitchen@example.com',   'Sunita Deshmukh',   '9800000003'),
    ('d0000000-0000-4000-8000-000000000004'::uuid, 'demo.newseller@example.com', 'Meera Joshi',       '9800000004'),
    ('d0000000-0000-4000-8000-000000000005'::uuid, 'demo.customer@example.com',  'Priya Kulkarni',    '9800000005')
  ) as t(id, email, name, phone)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, pw, now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.name, 'phone', u.phone), now(), now(),
      '', '', '', '', '', '')
    on conflict (id) do nothing;
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text,
      jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now())
    on conflict (provider_id, provider) do nothing;
  end loop;
end $$;

-- Roles (the sign-up trigger made everyone a customer).
update public.profiles set role = 'admin'  where id = 'd0000000-0000-4000-8000-000000000001';
update public.profiles set role = 'seller' where id in ('d0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000004') and role = 'customer';
update public.profiles set city = 'Pune', pincode = '411004' where id = 'd0000000-0000-4000-8000-000000000005';

-- Shops
insert into public.sellers (id, shop_name, slug, tagline, story, categories, city, pincode, phone, whatsapp, fssai_no, status, reviewed_at)
values
  ('d0000000-0000-4000-8000-000000000002', 'Asha Creations', 'asha-creations', 'Handmade jewellery and décor from Pune',
   'I started making jewellery at home in 2019 for friends and family. Every piece is made by hand with care.',
   array['jewellery', 'home-decor'], 'Pune', '411001', '9800000002', '9800000002', null, 'approved', now()),
  ('d0000000-0000-4000-8000-000000000003', 'Aai''s Kitchen', 'aais-kitchen', 'Fresh homemade sweets and snacks',
   'Traditional Maharashtrian sweets made fresh every morning with pure ghee, just like my mother taught me.',
   array['homemade-food'], 'Solapur', '413001', '9800000003', null, '12345678901234', 'approved', now()),
  ('d0000000-0000-4000-8000-000000000004', 'Meera Stitches', 'meera-stitches', 'Hand-embroidered décor',
   'I hand-embroider cushion covers, table runners and wall pieces in my free time and want to sell them online.',
   array['home-decor'], 'Nashik', '422001', '9800000004', null, null, 'pending', null)
on conflict (id) do nothing;

-- Products (all live except one waiting for review)
insert into public.products (id, seller_id, category_slug, subcategory, title, description, price_paise, mrp_paise, stock,
  material, care, ships_in_days, weight, is_veg, shelf_life_days, status, featured)
values
  ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 'jewellery', null, 'Oxidised silver jhumka earrings',
   'Lightweight oxidised jhumkas with tiny ghungroo drops. Perfect with sarees and kurtis.', 49900, 79900, 12,
   'Oxidised brass', 'Keep dry; store in a zip pouch', 2, null, null, null, 'live', true),
  ('e0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000002', 'jewellery', null, 'Silk thread bangle set (pair)',
   'Hand-wrapped silk thread bangles with stone work. Choose your size and colour.', 39900, 59900, 0,
   'Silk thread on plastic base', 'Avoid water', 3, null, null, null, 'live', true),
  ('e0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000002', 'home-decor', null, 'Macramé wall hanging',
   'Hand-knotted cotton macramé wall hanging, about 60 cm long, with a wooden rod.', 89900, null, 0,
   'Cotton rope, pine wood', 'Dust gently; do not wash', 4, null, null, null, 'live', false),
  ('e0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000003', 'homemade-food', null, 'Besan ladoo (pure ghee)',
   'Roasted besan, pure cow ghee and sugar — made fresh after you order.', 18000, null, 0,
   null, null, 1, null, true, 15, 'live', true),
  ('e0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000003', 'homemade-food', null, 'Kaju katli',
   'Soft cashew katli with silver varq, 250 g box.', 32000, 36000, 8,
   null, null, 1, '250 g', true, 10, 'live', false),
  ('e0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000002', 'home-decor', null, 'Hand-painted diya set (6)',
   'Six terracotta diyas hand-painted in festive colours. Waiting for admin review — approve it from Admin → Products.', 29900, null, 20,
   'Terracotta', null, 2, null, null, null, 'pending', false)
on conflict (id) do nothing;

-- Sizes / colours (stock and price per option; the product's stock follows automatically)
insert into public.product_variants (product_id, size, color, price_paise, stock, sort) values
  ('e0000000-0000-4000-8000-000000000002', '2.4', 'Red',   null, 4, 1),
  ('e0000000-0000-4000-8000-000000000002', '2.4', 'Green', null, 2, 2),
  ('e0000000-0000-4000-8000-000000000002', '2.6', 'Red',   null, 3, 3),
  ('e0000000-0000-4000-8000-000000000002', '2.6', 'Green', null, 0, 4),
  ('e0000000-0000-4000-8000-000000000002', '2.8', 'Red',   44900, 2, 5),
  ('e0000000-0000-4000-8000-000000000003', '',    'Beige', null, 3, 1),
  ('e0000000-0000-4000-8000-000000000003', '',    'White', null, 2, 2),
  ('e0000000-0000-4000-8000-000000000004', '250 g', '', 18000, 10, 1),
  ('e0000000-0000-4000-8000-000000000004', '500 g', '', 34000, 6, 2),
  ('e0000000-0000-4000-8000-000000000004', '1 kg',  '', 65000, 3, 3)
on conflict (product_id, size, color) do nothing;

-- The customer's saved address
insert into public.addresses (id, user_id, name, phone, line1, line2, landmark, city, state, pincode)
values ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000005', 'Priya Kulkarni', '9800000005',
        'Flat 12, Shanti Apartments, FC Road', 'Shivajinagar', 'Near Fergusson College', 'Pune', 'Maharashtra', '411004')
on conflict (id) do nothing;

-- A coupon to try at checkout
insert into public.coupons (code, description, kind, value, min_order_paise, max_discount_paise, per_user_limit, active)
values ('WELCOME10', 'Demo: 10% off orders of ₹500+', 'percent', 10, 50000, 20000, 5, true)
on conflict (code) do nothing;

select 'Demo accounts ready. Password for all: Sakhyora@123' as result;
