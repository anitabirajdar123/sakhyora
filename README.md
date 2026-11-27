<div align="center">

# SAKHYORA
### सख्योरा

**Sakhi + Aura**

*A community where women bring their talents, creativity and businesses together.*

**Her Talent. Her Business. Her World.**

Created by **Anita Birajdar**

</div>

---

SAKHYORA is a marketplace for women-run home businesses: jewellery, homemade food, digital services, rental dresses and jewellery, and handmade home décor — one website (and soon one app) where customers shop, rent and book, and women sell from home.

### What it does

- **Customers:** browse six categories, search and filter, buy with cash on delivery or online (Razorpay), track orders, cancel, and review delivered items.
- **Sellers:** apply with ID and FSSAI documents, add products with photos, manage stock, and handle orders from accepted to delivered — seeing exactly what they earn.
- **Admin:** a full control panel — dashboard, orders, refunds, product approval and editing, sales, sellers, customers and roles, coupon codes, feedback, and site content.

### Built with

Next.js 15 · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage, row-level security) · Razorpay · Zod

### Author

**Anita Birajdar** — Full Stack Developer, Solapur · [github.com/anitabirajdar123](https://github.com/anitabirajdar123)

---

- `web/` — Next.js website (`cd web && npm install && npm run dev`, then open http://localhost:3000 and http://localhost:3000/design-system)
- `docs/PLAN.md` — project structure, database design and phases
- `docs/DECISIONS.md` — why things are built the way they are

## Connect Supabase (needed for accounts and the contact form)

1. Create a project at supabase.com (free plan allows 2 active projects).
2. **SQL Editor -> New query**: run each file in `supabase/migrations/` in order — `0001`, `0002`, `0003`, `0004_variants_admin_products.sql` (sizes & colours, admin adds products), then `0005_public_can_read.sql` (signed-out visitors can open product pages).
3. **Authentication -> URL Configuration**: Site URL `http://localhost:3000`; add Redirect URL `http://localhost:3000/**` (add your live address too when you deploy).
4. **Project Settings -> API**: copy the URL and the anon (publishable) key into `web/.env.local` (copy from `web/.env.example`).
5. Restart `npm run dev`.

To make yourself admin later: `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOU@EXAMPLE.COM');`

## Tests

`supabase/tests/0001_rls_test.sql` and `0002_sellers_products_test.sql` check the security rules: own profile only, no self-promotion, contact messages admin-only, FSSAI required for food, deposits required for rentals, sellers cannot publish their own products, pending/suspended shops are hidden, search and filters, cart stock limits, no one sees another person's cart. Both passed on a local PostgreSQL on 27-Nov-2026.

## Demo accounts (to test every flow)

Run `supabase/seed/demo_accounts.sql` in the SQL Editor (after the migrations). Password for all: `Sakhyora@123`.

| Email | Role |
|---|---|
| demo.admin@example.com | Admin → `/admin` |
| demo.seller@example.com | Seller "Asha Creations" (jewellery & décor, sizes and colours) |
| demo.kitchen@example.com | Seller "Aai's Kitchen" (food, pack sizes) |
| demo.newseller@example.com | Seller waiting for approval |
| demo.customer@example.com | Customer with a saved address · coupon `WELCOME10` |

Remove them all later with `supabase/seed/demo_accounts_remove.sql`.

## Try the seller flow (after connecting Supabase)

1. Register a customer account, make it admin with the SQL above, and log out.
2. Register a second account → **Become a Seller** → fill the application → upload an ID proof on the dashboard → **Add product** → add photos → **Save & send for review**.
3. Log in as admin → **/admin** → approve the shop and publish the product (star it to feature it on the homepage).
4. As a third account (a customer), find it in **Shop**, open it and **Add to cart**.

## Online payments (Razorpay)

Cash on delivery works straight away. For online payment (UPI, cards):

1. Create a Razorpay account → **Account & Settings → API Keys** → generate **Test** keys.
2. Put them in `web/.env.local`: `NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...` and `RAZORPAY_KEY_SECRET=...` (never commit this file).
3. Give the database the same secret so it can check payment signatures (Supabase SQL Editor):
   `insert into public.app_secrets (key, value) values ('razorpay_key_secret', 'YOUR_SECRET') on conflict (key) do update set value = excluded.value;`
4. Restart the site, then tick **Online payment** in **Admin → Content & settings**.

A payment is marked paid only when the database confirms Razorpay's HMAC-SHA256 signature with the secret — the browser can never mark an order paid by itself.
