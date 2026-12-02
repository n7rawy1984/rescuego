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

## Vercel env fix and preview check (needs Medo, he owns the Vercel account)
- After a provider pays on Stripe, the redirect goes to rescuego.vercel.app and the provider is logged out (F3). Cause: the Vercel env value `NEXT_PUBLIC_APP_URL` is not https://www.rescuego.ae. Medo must change it in Vercel (Production) and redeploy.
- Preview check: PRs #2 and #3 pass a local TypeScript check but their Vercel preview builds have not been looked at. Medo should open the PR checks, then merge if green.
- The rescuego Vercel project is under his primary Google account. Medo declined adding our Gmail, so we do not touch Vercel.

## Vercel Hobby plan blocks sub-daily crons (deploys fail)
Error on every preview: "Hobby accounts are limited to daily cron jobs. This cron expression (*/30 * * * *) would run more than once per day."
- `vercel.json` has 4 crons: `expire-requests` every 30 min (sub-daily), `marketplace-cron` every minute (sub-daily), `monthly-allowance-reset` daily, `weekly-sla-reset` weekly. Two of them are sub-daily.
- `main` has the same `vercel.json`. It has not changed since 2026-06-09 (dispatch engine commit). So main deploys fail the same way on Hobby. Medo should check in Vercel whether the last green production deploy is older than June 9, 2026. If so, production may be running code without the marketplace cron (selection expiry, SLA release, PPJ payment timeout), which matches the odd selection-expiry behaviour seen in the live test (F-expiry).
- Options for Medo: (a) upgrade the Vercel team to Pro (crons allowed every minute); (b) change the two crons to daily (marketplace features then run once a day, too slow for a 10 minute selection window); (c) keep Vercel crons for daily jobs and move the per-minute work to Supabase pg_cron or an external scheduler calling the ops routes with the secret. Not changed. Needs his decision before any merge.
