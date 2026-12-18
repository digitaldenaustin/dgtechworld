# Purchase-to-sale workflow (local dev, labeled test data)
1. Dashboard → "Load TEST demo item" (creates TEST DEMO PS5 Slim, cost $260,
   purchase record auto-created, unpublished, listing date 9 days ago so aging shows).
2. Inventory → Edit: add phone photos, details, list price $399 → Save.
   Expected local profit shown ($139). Duplicate slug blocked; duplicate
   serial/IMEI warns.
3. Inventory → Publish: item becomes available in the storefront catalog data
   layer (Supabase `public_products` when connected; local seed otherwise).
4. Inventory → Listing: generate Facebook/OfferUp/etc copy, Copy button.
5. Inventory → Mark sold: enter sale price + platform → sale recorded,
   net profit auto-calculated (price − cost basis − fees/shipping),
   status=sold, unpublished, so storefront availability updates.
6. Dashboard/Sales: revenue, net profit, avg profit/sale and charts update.
Test data is labeled TEST/seed everywhere and never published to production.
