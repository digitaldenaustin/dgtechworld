# DigitalDen deal review

Preview only. Go to Today → Review a deal. Paste a single authorized Marketplace Monitor alert, dictate into the note field, or load a seller inquiry. No scraping or provider login. Verify the parsed fields against the listing. Use a realistic quick-sale estimate based on sold comps. The sample mileage cost and one-hour duration are editable assumptions.

Watch saves the estimate. A purchase requires a separate check after inspection and payment. Confirm actual travel and amount paid. Other expenses are projections and must be recorded separately. Inventory and purchase writes are sequential. On interrupted saves reconcile both before retrying. Existing website inquiries stay in the inbox for manual status updates. Similar models may match multiple buyers. Check specs and consent before any outreach. Use Inventory for testing and photos, Marketing for edits and Today for the ledger. No automatic messages to customers or marketplace posts.

## Optional local Mac intake

Use Node 22+ and local Ollama with gemma3:4b. Crop private details out of photos. The helper uses only loopback for model requests. It accepts JPG/PNG up to 5 MB. Treat model output as unverified. From the repo root, set DD_REVIEW_ORIGIN to the HTTPS Netlify PR preview origin without a trailing slash. Log in to preview admin before opening any review link. If a login redirect loses the fragment, open the link again.

    node automation/deal.mjs --photo listing.jpg
    node automation/deal.mjs --text "iPhone 16 Pro Max 256GB asking \$400" --resale 600 --travel 35 --extra 0
    node automation/deal.mjs --manual --text '{"title":"iPhone 16 Pro Max 256GB","ask":400}' --resale 600 --travel 35 --extra 0

The manual example needs no model. The URL contains model and deal amounts, including your private maximum if calculated. Do not share with sellers. Budget and travel use USD. No Supabase credentials are needed by the helper.

## Optional private Telegram relay

Use a self-hosted n8n instance bound to localhost on port 5678. Import private-review.json with the workflow initially disabled. Configure Header Auth with X-DD-Key and a unique high entropy value matching DD_N8N_KEY in the helper's environment. Bind Telegram credentials from n8n's credential store and set only your own private chat ID. Rotate any previously disclosed bot token before connecting and coordinate rotation with existing notification secrets. No bot polling or incoming Telegram webhook is needed. Keep the n8n endpoint private. Enable only after verifying credentials and destination.

Append --telegram to an example and review the output before typing SEND. Only the summary and review URL are forwarded. Never enter customer identifiers. Opening the link never records a purchase. Approval happens inside authenticated DigitalDen. The existing daily notification service is unchanged.

## Verification tracker

- Local mobile and desktop simulated review with $400 paid, $35 travel and $600 resale. Expected $165 margin, $415 ceiling at $150 goal. Watch, reload and verify a private draft and one linked purchase.
- Pending on-device validation of real Ollama image extraction, n8n credentials and Telegram delivery. No live account integrations, new infrastructure or database migrations in this preview.
