# Prices shared by the site and Stripe checkout

Authoritative file: `supabase/functions/_shared/product-prices.json`.

- Prices are euro cents: `100` = €1.00, `1499` = €14.99, `1999` = €19.99.
- `shipping_cents` is the shipping charge per order (currently `300`, i.e. €3.00 for every supported destination).
- The catalogue now has 115 real products: 43 coloured editions, 71 uncoloured coins and the Ireland 2002 eight-coin set. The December 14 screenshots activate 18 photo entries as IDs 105–122; existing IDs are preserved. IDs already assigned to products are preserved. IDs 76–104 activate 29 former Greek photo-only entries, together with the four existing Greek IDs 44, 65, 73 and 74.
- Owner price table, 2026-12-03: all 33 Greek uncoloured commemorative €2 issues have explicit prices and are InStock. Thirty coloured products cost €10 and two cost €14 (IDs 9 and 31); coloured IDs 12, 17, 23, 27 and 35 are unavailable with no price. The Ireland set (ID 75) remains €12. After the December 14 update: 91 available products, 24 unavailable/unpriced products, plus 94 unavailable/unpriced photo-only entries. Cards/Proof remain display-only templates.
- Duplicate rows in the supplied table are matched to the same edition. A non-blank explicit price is used when an earlier occurrence is blank. RNOT IN STOCK is interpreted as NOT IN STOCK. Country/edition distinguishes common designs; the existing two coloured Erasmus country entries both retain the supplied €10 price.
- Stripe receives the price from the server catalogue and the quantity from the authenticated user's database cart. Request-body prices are ignored.

After changing a price, run from the repository root:

```powershell
node scripts/build-prices.mjs
node scripts/build-prices.mjs --check
```

This generates `product-prices.js` for the website and `supabase/dashboard/create-checkout-function.ts` for Dashboard deployment. Never edit these generated copies manually. It also updates every local JavaScript/CSS cache tag in the HTML from the file contents, including template edits and frontend fixes. Run the generator after changing those files as well; `--check` detects stale tags. Product page, search, wishlist and cart all obtain prices from the generated browser catalogue. Cart shipping and total match the same configured shipping amount.

## Deployment required in two places

The price generator also rebuilds each `product-N.html`, its initial Product JSON-LD, canonical link, visible price, availability and shipping charge, as well as the sitemap and store policies. This keeps Google's data tied to the same authoritative price source. Run `node scripts/test-product-seo.mjs` and `node scripts/test-generated-seo.mjs` before publication. If a product is removed, the generator removes only its explicitly marked generated page; it does not remove a hand-written HTML page.

Optional `availability` accepts a Schema.org availability name or HTTPS URL. Availability now follows the supplied price workbook: a blank price or a NOT IN STOCK entry means OutOfStock. No price is shown or published as a zero-price offer for these products. The server rejects unavailable products, including items remaining in old carts, before contacting Stripe. Real manufacturer identifiers can be supplied as strings in `brand`, `mpn`, `gtin`, or the specific `gtin8`, `gtin12`, `gtin13`, `gtin14`. Do not invent identifiers; checksum validation does not establish that the manufacturer assigned one. Changing product availability must also be enforced in the backend before publication, so unavailable stock cannot be paid for through an existing cart.

A Git push publishes the website, not the Supabase function. Updating the source does not automatically update either live deployment.

1. In Supabase → Edge Functions → create-checkout-session → Code, replace the current entrypoint code with the entire generated `supabase/dashboard/create-checkout-function.ts` file and deploy it. That file is standalone, so no extra Dashboard files are needed. Keep existing JWT verification settings and existing secrets. No secret values are in the generated file. Preserve `STRIPE_SECRET_KEY` in Supabase secrets; do not copy it into the repository or chat.
2. Publish the GitHub Pages source containing the matching generated `product-prices.js`. The generator updates the `?v=` in HTML automatically to invalidate older price caches. Refresh the website and confirm the cart agrees with Stripe. Existing open checkout sessions may retain the older price; verify a newly created session.

Both live deployments must be updated before announcing a price change. The corrected success/cancel URLs use `arkianscollectibles.com` and do not change DNS or CNAME.

If using the Supabase CLI instead of the Dashboard, the normal function entrypoint is `supabase/functions/create-checkout-function/index.ts`; it imports the shared JSON directly. Use an authorized project account and preserve the existing gateway JWT configuration. This task did not obtain a Supabase management credential or deploy the remote function.

## Local verification

With Deno installed:

```powershell
deno check --lock=supabase/deno.lock --frozen supabase/functions/create-checkout-function/index.ts supabase/dashboard/create-checkout-function.ts
deno test --lock=supabase/deno.lock --frozen supabase/functions/create-checkout-function/checkout_test.ts
```

Tests use fake Supabase/Stripe clients and create no real payment sessions. Check the real integration using Stripe test mode and a separate test customer account after deployment; do not treat unit checks as proof of live Stripe payment completion. The order-verification/webhook functions were not provided and are unchanged.

## Greek photo entries activated for checkout

`coin-gallery.json` keeps the 29 source records under `converted_products`; they no longer appear in its display-only `images` list. Their originals and retouched image paths are preserved in the product catalogue, with `source_gallery_id` and the same framing. Old `coins.html#photo-*` links still resolve to the activated product cards. Do not copy converted records back into the gallery; this would duplicate the same coin.

Before enabling the new products live, deploy the generated standalone function in Supabase → Edge Functions → create-checkout-session → Code. Then publish the matching website changes. No manual Stripe Product/Price creation is needed: the function supplies each server-authoritative amount in `price_data` when it creates a checkout session.

## Owner screenshots, December 14, 2026

`owner-price-update-2026-12-14.json` records 33 confirmed edition prices (EUR252.50 for one of each), including 18 new checkout IDs and seven previously unavailable existing products. Eight existing coloured prices remain EUR10. The new coloured Miki Muster is EUR10; its uncoloured edition is EUR4. The crossed-out EUR14 Miki set is excluded. Coloured Slovenia Independence 2016 and Jože Plečnik 2022 remain unpriced/unavailable at the owner's explicit request. The Slovak Republic 2018 coin is correctly assigned to Slovakia at EUR4; the coloured Slovakia football 2026 coin is EUR10. Slovenia Treaty of Rome 2007 is EUR32, exactly as supplied.

The live Dashboard function is named `create-checkout-session`; repository source folder and standalone filename retain `create-checkout-function`. Replace the entire live function code with `supabase/dashboard/create-checkout-function.ts`, deploy, then publish the matching frontend. No manual Stripe Product/Price creation is required. Other checkout verification and withdrawal functions are unchanged.
