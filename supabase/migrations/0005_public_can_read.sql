-- SAKHYORA 0005: signed-out visitors can open product, shop and review pages.
-- The read rules on products, shops, photos, sizes and reviews ask "is this an admin?" via is_admin().
-- Visitors who are not logged in had no permission to call it, so every such read failed
-- (a product opened from the shop list showed "404 — page not found").
-- is_admin() only ever answers about the person asking; for a visitor it is always false.
grant execute on function public.is_admin() to anon;
