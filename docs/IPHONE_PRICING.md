# iPhone selling catalog

Preview only. Open /admin/pricing/iphones in the development owner session. Inventory links to /pricing/iphones. The pricing guide is independent of buyback, exact inventory prices and the sales ledger.

## Data

The 26 names and capacity sets were checked against https://support.apple.com/en-us/108044 on 2026-12-25. SE (3rd Gen) uses the full Apple spelling. Prices are owner inputs. New names are inactive until an authorized schema change adds verified capacities to the specs map and initializes the corresponding caps array in the same statement. No capacity is inferred. Price edits cannot modify specs. The catalog family and edition storage, cents calculator, range component, and CSV utilities are separate from iPhone-specific validation and navigation.

Only the owner can read or update book. The database trigger validates the document and increments revision and updated_at. On conflict export pending edits before reloading. Never overwrite another session without reconciling. Do not use service-role clients. A public read-only function returns active names and range endpoints. No individual inventory record changes on catalog save.

## Workflow

Condition and capacity columns show the base plus that surcharge alone. Edits override that model's surcharge. Manual range overrides only change the price guide. Add Product suggests the formula price for an exact active iPhone model, supported storage and condition. Use suggestion is optional. CSV imports merge by ID. Global and override fields use dollars. Blank override cells inherit defaults. Computed outputs are ignored on input. Save all persists the entire staged edition.

## Checks

Run node scripts/test-iphone-selling.mjs, npm test and npx tsc --noEmit. Development DB tested for owner persistence, stale revisions, private access, unsupported storage, range overrides, deactivation and all public ranges. Temporary pricing adjustments restored. Browser tests with local isolated auth and REST fixtures covered editing, CSV, enquiry prefill and inventory suggestions at phone and desktop widths.

## Release

Do not merge without separate owner approval. After approval, verify production schema and backup, apply supabase/migrations/20261225072918_iphone_selling_catalog.sql once before the app release. Check 26 ranges, private permissions, inventory and sale totals. To roll back the app use the prior deploy and leave isolated catalog records intact.
