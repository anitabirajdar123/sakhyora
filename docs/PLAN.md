# SAKHYORA — Project Plan

*Her Talent. Her Business. Her World.*
A marketplace where women running home businesses sell products, offer services and rent festive fashion — one website and one mobile app on a shared backend.

---

## 1. Project structure

```
sakhyora/
├── web/                         Next.js 15 website (built now)
│   ├── public/brand/            Logo, app icon, favicon, splash, social avatar (SVG)
│   └── src/
│       ├── app/                 Pages (App Router)
│       │   ├── page.tsx           Home
│       │   ├── category/[slug]/   Six category pages
│       │   ├── design-system/     Living style guide
│       │   ├── shop, about, contact, login, cart, orders, rentals,
│       │   │   seller/register, seller/login, privacy, terms, refund-policy
│       │   └── (later) seller/dashboard, admin/*, product/[id], checkout
│       ├── components/
│       │   ├── brand/           Logo, LogoMark
│       │   ├── ui/              Button, Badge, SectionHeading, Rating (primitives)
│       │   ├── cards/           CategoryCard, ProductCard
│       │   ├── layout/          Header, Footer, ComingSoon
│       │   └── home/            Homepage sections
│       └── lib/
│           ├── categories.ts    The six categories + selling mode (real config)
│           └── preview-content.ts  DESIGN PREVIEW ONLY — replaced by the database in Phase 4–7
├── mobile/                      (Phase 10) Expo / React Native app
├── packages/shared/             (Phase 10) types, validation, category config shared by web + mobile
├── supabase/
│   ├── migrations/              Versioned SQL (from Phase 3)
│   └── tests/                   SQL tests for security rules
└── docs/
    ├── PLAN.md                  This file
    └── DECISIONS.md             Design and build decisions
```

## 2. Design system (Phase 1 — done)

| Token | Value | Use |
|---|---|---|
| Royal Plum | `#5A0B4F` | brand, headings, primary buttons, footer |
| Grace Pink | `#E91E63` | eyebrows, highlights, accents (sparingly) |
| Elegant Gold | `#D4AF37` | rules, icons, ratings, rings |
| Soft Cream | `#FFF8E1` | hero/section backgrounds, text on plum |
| Ink / Muted | `#2B1A28` / `#6F5F6B` | body / secondary text |
| Fonts | Playfair Display (logo, headings) · Montserrat (UI) | |
| Radius / shadow | 1rem cards, soft plum-tinted shadows | |

All tokens live in `web/src/app/globals.css` (`@theme`). See them rendered at **/design-system**.

## 3. Selling modes — the core of the data model

Every category has one mode; checkout and the seller dashboard follow it.

| Mode | Categories | Flow |
|---|---|---|
| `product` | Jewellery, Home Decor | cart → pay → ship/pickup; stock count |
| `food` | Homemade Food | cart → choose date & time slot → delivery area check; FSSAI no. shown |
| `service` | Digital Services | choose package → brief + files → delivery date → revisions |
| `rental` | Rental Dresses, Rental Jewellery | choose dates → availability check → rent + refundable deposit → handover → return → deposit refund / damage |

## 4. Database (Supabase PostgreSQL) — draft for review

Money is stored in **paise** (integers). Every table has **Row Level Security**; writes that move money or stock go through server functions, never straight from the browser.

| Table | Key columns |
|---|---|
| `profiles` | id (auth user), role `customer / seller / admin`, name, phone, city |
| `sellers` | profile_id, shop_name, slug, story, city, pincode, status `pending/approved/suspended`, fssai_no, gstin, bank/UPI (encrypted), plan |
| `seller_documents` | seller_id, kind (ID, FSSAI, bank proof), file path (private bucket), status |
| `categories` | slug, name, mode, sort — seeded from `lib/categories.ts` |
| `subcategories` | category_id, name |
| `products` | seller_id, category_id, subcategory_id, title, description, mode, price, mrp, stock, status `draft/pending/live/hidden`, featured_until |
| `product_media` | product_id, path, kind image/video, sort |
| `product_variants` | product_id, label (size/colour/weight), price, stock |
| `rental_items` | product_id, deposit, min_days, late_fee_per_day, units |
| `rental_blocks` | rental_item_id, unit_no, **daterange** — `EXCLUDE USING gist` so two bookings can never overlap |
| `service_packages` | product_id, name, price, delivery_days, revisions |
| `food_slots` | seller_id, date, slot, capacity; delivery pincodes |
| `carts`, `cart_items` | customer cart |
| `orders` | customer_id, seller_id, type, status, totals (items, delivery, discount, commission, seller payout) |
| `order_items` | order_id, product/variant, qty, price snapshot |
| `rental_bookings` | order_id, item, dates, deposit, status `requested/approved/handed_over/returned/closed`, damage_note, late_fee |
| `service_bookings` | order_id, package, brief, files, due date, revisions used |
| `payments` | order_id, gateway ids, amount, status — updated only by verified gateway webhooks |
| `settlements` | seller_id, period, gross, commission, payout, status |
| `commission_rules` | category or seller, percent — editable by admin |
| `subscriptions` | seller_id, plan, period, status |
| `reviews` | order_item_id, rating, text, status |
| `complaints`, `refunds` | order, reason, status, resolution |
| `audit_log` | who did what, when (admin actions, money) |

## 5. Phases

| # | Phase | Status |
|---|---|---|
| 1 | Brand identity & design system | **Done** |
| 2 | Homepage, category pages, All Categories, About, Contact (form saved to database), draft policies | **Done** |
| 3 | Customer registration, login, forgot/reset password, My Account (Supabase Auth, email + password) | **Done** — phone OTP later (needs an SMS provider) |
| 4 | Seller application, documents, admin approval, seller dashboard, public shop page | **Done** |
| 5 | Product form (per selling mode) + photos, product review, shop search/filters, product page, cart | **Done** — checkout in Phase 6 |
| 6 | Checkout (addresses, coupons), cash on delivery + Razorpay, one order per shop, stock reservation, seller order flow, cancellations & refunds, reviews | **Done** — seller payouts via Razorpay Route later |
| 7 | Rental booking system | — |
| 8 | Digital services booking | — |
| 9 | Admin dashboard | **Mostly done early**: dashboard, orders, products (edit/sale/photos/feature), sellers, customers & roles, discounts, feedback, content & settings. Left: payout settlements, reports export |
| 10 | Mobile app (Expo) on the same backend | — |

## 6. Before launch (not code)

- Business registration and a **Razorpay** account (marketplace / Route).
- **FSSAI** registration for every food seller; show the number on listings.
- **GST**: marketplace TCS rules — confirm with a CA.
- Privacy Policy, Terms, Refund & Cancellation and Rental Damage policy — final text from a lawyer.
- Real product and seller photography to replace the design placeholders.
