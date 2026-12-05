# Vendora Whop migration and release checks

The backend uses the Whop Current API at `/api/v1`. Its checkout request is pinned to
`Api-Version-Date: 2026-10-27-2`, the release that names plans "variants". IDs
still have the `plan_` prefix. The membership webhook parser accepts both
`variant_id`/`user_id` and the earlier `plan_id`/`user` shapes.

## Before release

1. In Railway, confirm `WHOP_API_KEY`, `WHOP_WEBHOOK_SECRET`,
   `WHOP_ACCOUNT_ID`, `WHOP_PRODUCT_ID`, and each `WHOP_PLAN_*` point to
   the **Vendora** business. The default account and product IDs are Vendora's
   existing IDs; set explicit values for sandbox and any new business.
2. Confirm the API key has `checkout_configuration:create` and the other
   permissions used by the existing integration. A new API key can carry a
   different stored version pin; the checkout request's explicit version wins.
3. Check the Whop webhook's event subscriptions and payload version in the
   Whop dashboard. Keep its existing payload pin during the code rollout; the
   parser accepts both shapes. If changing the webhook pin, use a tested dated
   version and verify an actual membership delivery afterwards.
4. In Whop sandbox, use sandbox keys, products, variants, webhook and callback
   URL. Test Basic, Pro, Elite, cancellation at period end, expiry, an external
   marketplace purchase with OAuth linking, and an unmapped plan. Sandbox and
   production accounts cannot be mixed.
5. Check the site checkout on a signed-in Vendora account. A failed checkout
   configuration must show an error, never redirect to an unmatched plan link.
6. Confirm an activated or updated membership creates/updates the
   `whop_memberships` row, sets the intended profile tier, and triggers the
   Discord role update. A failed database write must return 503 so Whop retries.
7. Compare Whop's recent membership deliveries against `whop_memberships`
   and profile entitlements. Resolve unmapped plans and unclaimed purchases.
   Use Whop's delivery replay for missed events after fixing their cause.

The webhook only accepts memberships belonging to `WHOP_PRODUCT_ID`. It
ignores other event types. It uses the membership status for access decisions,
so a scheduled cancellation retains access until the paid period ends.
Out-of-order deliveries carrying an older `updated_at` are ignored.
Membership ID is the database upsert key; profile updates are repeatable, but
this is not a complete webhook-event deduplication journal.

Whop expects a response within five seconds. Vendora currently waits for its
database writes and entitlement update before returning 200; monitor delivery
latency and retries after launch. An external queue would be the next change
if this exceeds the deadline under load.

## Code verification

`node --test tests/whop-compat.test.js`

`node --check bot/index.js`

The synthetic script `scripts/whop-test-event.js` posts to the configured
webhook and writes an unmatched test membership. It does not buy a plan. Run
only against the intended environment, then remove its test row as instructed
by the script.
