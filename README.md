# SAKHYORA

**Her Talent. Her Business. Her World.** — a marketplace for women-run home businesses: jewellery, homemade food, digital services, rental dresses and jewellery, and handmade home décor.

- `web/` — Next.js website (`cd web && npm install && npm run dev`, then open http://localhost:3000 and http://localhost:3000/design-system)
- `docs/PLAN.md` — project structure, database design and phases
- `docs/DECISIONS.md` — why things are built the way they are

## Connect Supabase (needed for accounts and the contact form)

1. Create a project at supabase.com (free plan allows 2 active projects).
2. **SQL Editor -> New query**: run each file in `supabase/migrations/` in order — `0001_profiles_and_contact.sql`, then `0002_sellers_products_cart.sql`.
3. **Authentication -> URL Configuration**: Site URL `http://localhost:3000`; add Redirect URL `http://localhost:3000/**` (add your live address too when you deploy).
4. **Project Settings -> API**: copy the URL and the anon (publishable) key into `web/.env.local` (copy from `web/.env.example`).
5. Restart `npm run dev`.

To make yourself admin later: `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOU@EXAMPLE.COM');`

## Tests

`supabase/tests/0001_rls_test.sql` and `0002_sellers_products_test.sql` check the security rules: own profile only, no self-promotion, contact messages admin-only, FSSAI required for food, deposits required for rentals, sellers cannot publish their own products, pending/suspended shops are hidden, search and filters, cart stock limits, no one sees another person's cart. Both passed on a local PostgreSQL on 27-Nov-2026.

## Try the seller flow (after connecting Supabase)

1. Register a customer account, make it admin with the SQL above, and log out.
2. Register a second account → **Become a Seller** → fill the application → upload an ID proof on the dashboard → **Add product** → add photos → **Save & send for review**.
3. Log in as admin → **/admin** → approve the shop and publish the product (star it to feature it on the homepage).
4. As a third account (a customer), find it in **Shop**, open it and **Add to cart**.
