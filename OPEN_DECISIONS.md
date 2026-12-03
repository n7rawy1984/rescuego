# Open decisions (need Medo, do not decide without him)

Respect existing intents: mandatory GPS (anti-scam), no email verification, customer never pays the platform, credits preserved and not spent while subscribed, price bounds off at pilot start.

1. **Backups.** Supabase Free has no backups and no point-in-time recovery. A manual JSON backup was taken 2026-12-03 and emailed. It excludes auth users and storage documents. Options: (a) upgrade to Supabase Pro (daily backups, cost per month to be confirmed on the Supabase pricing page), (b) scheduled encrypted `pg_dump` to private storage (needs a connection string saved through the vault), (c) flash drive copy now and monthly. Decide which, and where the third copy lives.
2. **Selection expiry behaviour.** When the 10 minutes pass: should the same provider be allowed to re-quote, or be blocked? Should both sides get a message?
3. **Completion price.** Keep "closes at quoted price", or ask the provider for the final price at completion?
4. **Stripe checkout currency.** Force AED, or leave USD/AED choice.
5. **Provider rating display for new providers.** Show "new" instead of 5.0?
6. **Customer wording on cancel.** Approve exact Arabic text for the cancel dialog and the "no fee" lines.

## Starter launch price (F20)
The plan page showed a promo of 149 AED/month, but Stripe charges 249 AED. Branch `fix/plan-price-and-ppj-downgrade` shows 249 (what is really charged). If you want the 149 launch offer, the Stripe Starter price must be changed to 149 first, then the page can show it again. Your decision.

**DECIDED (Medo, Dec 3 2026, 4:03 AM, relayed via chat): Starter launch price is 249 AED/month.** The plan page shows 249 (branch `fix/plan-price-and-ppj-downgrade`, PR #3). No Stripe price change needed.

## Vercel env fix and preview check (needs Medo, he owns the Vercel account)
- After a provider pays on Stripe, the redirect goes to rescuego.vercel.app and the provider is logged out (F3). Cause: the Vercel env value `NEXT_PUBLIC_APP_URL` is not https://www.rescuego.ae. Medo must change it in Vercel (Production) and redeploy.
- Preview check: PRs #2 and #3 pass a local TypeScript check but their Vercel preview builds have not been looked at. Medo should open the PR checks, then merge if green.
- The rescuego Vercel project is under his primary Google account. Medo declined adding our Gmail, so we do not touch Vercel.

## Vercel Hobby plan blocks sub-daily crons (deploys fail)
Error on every preview: "Hobby accounts are limited to daily cron jobs. This cron expression (*/30 * * * *) would run more than once per day."
- `vercel.json` has 4 crons: `expire-requests` every 30 min (sub-daily), `marketplace-cron` every minute (sub-daily), `monthly-allowance-reset` daily, `weekly-sla-reset` weekly. Two of them are sub-daily.
- `main` has the same `vercel.json`. It has not changed since 2026-06-09 (dispatch engine commit). So main deploys fail the same way on Hobby. Medo should check in Vercel whether the last green production deploy is older than June 9, 2026. If so, production may be running code without the marketplace cron (selection expiry, SLA release, PPJ payment timeout), which matches the odd selection-expiry behaviour seen in the live test (F-expiry).
- Options for Medo: (a) upgrade the Vercel team to Pro (crons allowed every minute); (b) change the two crons to daily (marketplace features then run once a day, too slow for a 10 minute selection window); (c) keep Vercel crons for daily jobs and move the per-minute work to Supabase pg_cron or an external scheduler calling the ops routes with the secret. Not changed. Needs his decision before any merge.

### Vercel plan timeline (facts from Medo's phone screenshots and git)
- Jun 5 and Jun 9, 2026: the sub-daily crons were added to `vercel.json`.
- Jun 6, 2026: Vercel invoices show Pro $20 paid (and a $0 paid line).
- Jul 7, 2026: "Infrastructure usage & Vercel platform" $20, status Refunded. No invoice after Jul 7.
- Jul 21 and Jul 24, 2026: production deploys 7e07671 and 0970491 are Ready (same crons in the file).
- Aug 8, 2026: 5 docs-only commits on main. No Ready production deploy visible for them (list may be filtered).
- Dec 2-3, 2026: all 8 preview builds fail with "Hobby accounts are limited to daily cron jobs".
- Not confirmed (guess): Pro ended after the July refund and the team is now Hobby. The Jul 21/24 deploys may have gone through in a grace period. Check team Settings > Billing for the current plan name, and project Settings > Cron Jobs for whether the 4 crons are active and their last run times.
- Why it matters: if crons are not running, selection expiry, SLA release and PPJ payment timeout run only on user actions, not on schedule. Code on prod is current (only docs changed after Jul 24).

## Arrived state: "start job" and "complete job" shown together (F8)
The API allows completing from `arrived` (code allows accepted/en_route/arrived/in_progress), so showing both buttons looks deliberate for quick jobs. Not changed. Decide: keep, or require "start" before "complete". Also F23: admin totals include my TEST data, an `is_test` flag needs a DB change, so it waits for you.

## Preview testing blocked
Vercel preview URLs sit behind Vercel SSO login, so PR #2, #3 and #5 were build-checked only, not clicked through. Testing them live needs either a Vercel login on the owning account or merging and testing on production.

## Jobs-this-month counter counts a cancelled job (F17)
A cancelled job still counts toward the subscriber's monthly job count. This is billing/quota logic, so I did not change it. Decide: should a customer-cancelled job give the slot back (the live test showed the slot restored for a cancel while en route, so check which cases count). Needs a look at the counter query before any change.

## Notifications outside the app (deferred by Medo, 2026-12-03)
Today only in-app live updates exist (Supabase realtime on provider dashboard and customer request page). No email, SMS, WhatsApp or push for new requests, quotes, assignment, arrival, completion or admin approvals. Medo said this is not needed now and can be added later. Nothing was built. When picked up it needs a vendor account, real phone numbers, per-message cost and consent text, so it needs Medo's explicit yes first.

## Quote price bounds are still enforced in the database (open, not approved to change)
submit_quote_atomic checks min/max fair price from fair_price_config. Migration 044 only widened the per-km rates, base_fee still applies. At 0 km distance the maximum quote equals base_fee (tow: 100 AED), so a quote above it fails with "Price exceeds the acceptable range" (English text), and the customer card can show a range like "100 - 100". The pilot rule says bounds are not enforced at pilot start. Decide whether to relax or disable the check. This is a DB function change, so it needs Medo's explicit approval. Nothing was changed.
