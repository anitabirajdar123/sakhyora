# Decisions

| # | Date | Decision | Why |
|---|---|---|---|
| D-1 | 27-Nov-2026 | One repo: `web/` now, `mobile/` and `packages/shared/` added in Phase 10. | Website and app share types, validation and category config without copying. |
| D-2 | 27-Nov-2026 | Next.js 15 + Tailwind CSS v4; brand tokens only in `globals.css` `@theme`. | One place to change a colour; every component reads tokens, none hard-codes hex. |
| D-3 | 27-Nov-2026 | The UI logo is a vector mark (shopping bag + lotus) with the SAKHYORA wordmark. | The brand-board illustration is a raster image; a vector mark stays sharp from a 16 px favicon to a banner. The illustrated woman logo is for marketing material and should be redrawn as vector by a designer. |
| D-4 | 27-Nov-2026 | Each category has a selling mode: product, food, service, rental. | The four modes need different checkout and dashboard flows; the mode drives both. |
| D-5 | 27-Nov-2026 | Homepage listings, sellers and reviews come from `lib/preview-content.ts` and are labelled "Sample" on screen. | There are no sellers yet. Nothing in a real workflow reads this file; it is replaced by database queries in Phases 4–7. |
| D-6 | 27-Nov-2026 | Pages for later phases show an honest "coming in Phase N" screen. | Every link works now, and nothing pretends to function before it does. |
| D-7 | 27-Nov-2026 | Rentals will use a PostgreSQL exclusion constraint on a date range per unit. | Double booking becomes impossible at the database level, even if two people book at the same second. |
| D-8 | 27-Nov-2026 | Phase 3 signs in with email + password. Mobile number is collected at sign-up; phone OTP login comes later. | Supabase phone OTP needs a paid SMS provider (MSG91/Twilio) and DLT registration in India. Email works free from day one. |
| D-9 | 27-Nov-2026 | Forms post to Next.js server actions; every input is checked again on the server with Zod. | Browser checks can be skipped; the server's check is the one that counts. |
| D-10 | 27-Nov-2026 | `profiles.role` cannot be changed from the app: only `full_name, phone, city, pincode` are updatable by the user. | Nobody can make themselves a seller or admin. Seller and admin roles are granted by the server (Phase 4, Phase 9). |
| D-11 | 27-Nov-2026 | Contact messages are written only through `submit_contact()`, limited to 5 per email per hour, with a hidden honeypot field. | Stops spam without a CAPTCHA. Only admins can read the messages. |
| D-12 | 27-Nov-2026 | Policy pages carry a visible DRAFT notice. | The text is a starting point; a lawyer must approve it before real orders. |
| D-13 | 27-Nov-2026 | One shop per account (`sellers.id` = the person's id). A seller still shops as a customer with the same login. | Simple and matches how home businesses work; a second shop can be a later feature. |
| D-14 | 27-Nov-2026 | Sellers can prepare products while their application is pending; nothing is public until both the shop **and** the product are approved. | She is ready to sell the day she is approved, and the public never sees unchecked listings. |
| D-15 | 27-Nov-2026 | Editing a live product sends it back to review. | Stops a reviewed listing being swapped for something else afterwards. |
| D-16 | 27-Nov-2026 | Every product write goes through `seller_save_product()`; the tables have no insert/update grant. | The server enforces the category is in her shop, rental items have a deposit, food is marked veg/non-veg, and status can never be set to live by a seller. |
| D-17 | 27-Nov-2026 | Food sellers must give an FSSAI number (checked in the form **and** the database). | FSSAI registration is a legal requirement for selling food in India. |
| D-18 | 27-Nov-2026 | Only products and food go in the cart; rentals and services show "booking opens soon". | They need dates (Phase 7) or a brief (Phase 8), not a quantity. |
| D-19 | 27-Nov-2026 | The cart lives in the database (`cart_items`), quantity capped at stock and 20. | Same cart on web and the future app; stock is checked by the server. |
| D-20 | 27-Nov-2026 | Seller documents are in a private bucket; admins open them through 5-minute signed links. Product photos are in a public bucket (3 MB, JPG/PNG/WebP, max 6). | ID proofs never get a public address; product photos load fast. |
| D-21 | 27-Nov-2026 | The admin approval page was built now (it is part of Phase 9). | Without it, no shop or product could ever go live. |
| D-22 | 27-Nov-2026 | The homepage shows real products as soon as one is live, and the sample cards only before that. | Sample content never sits next to real listings. |
| D-23 | 27-Nov-2026 | One checkout = one payment; it holds one order per shop. | Each woman packs and ships her own parcel and sees only her order; the customer pays once. |
| D-24 | 27-Nov-2026 | `place_order()` prices everything on the server, locks the products and reserves stock in one transaction. | The browser's prices are never trusted; two buyers cannot both get the last piece. |
| D-25 | 27-Nov-2026 | A coupon is split across shops by value; commission is charged on what the customer paid for items (after discount), not on delivery. | Sellers are not charged commission on money they never received. |
| D-26 | 27-Nov-2026 | Online payment is confirmed by checking Razorpay's HMAC signature **inside the database** with a secret in `app_secrets` (no API access). | Even a tampered browser cannot mark an order paid. No service-role key is needed in the web app. |
| D-27 | 27-Nov-2026 | Closing the Razorpay window cancels the unpaid orders and returns the stock. | Stock is never stuck on abandoned payments. |
| D-28 | 27-Nov-2026 | Customers cancel until "accepted"; sellers until "packed"; admins any time. Cancelling a paid order marks the refund "due" for the admin to send and tick off. | Clear rules; refunds are tracked, not forgotten. |
| D-29 | 27-Nov-2026 | Reviews only for delivered items, one per item, first name shown; admins can hide. | Honest reviews from real buyers. |
| D-30 | 27-Nov-2026 | Site text, hero image, contact details, commission, delivery fee and payment methods live in `site_settings`, edited in Admin. | The owner changes the site without code. |
