# Live UX and lifecycle test, 2026-12-02/03

Scope: live site rescuego.ae, TEST accounts only (rescuego24+testcust1 / +testprov1), Stripe TEST mode, fake GPS in a remote desert location so no real provider was reached. All test data is labelled TEST. Evidence is from the live UI; repo docs were treated as claims.

Status legend: MATCHES roadmap, CONFLICT, MISSING. Severity is ranked by how much it confuses a real customer or provider (1 = worst).

## Cases run

| # | Case | Result |
|---|------|--------|
| 1 | Request (tow) with mandatory GPS | MATCHES (design intent: GPS is anti-scam) |
| 2 | Provider goes online, sends quote | MATCHES |
| 3 | Customer selects quote, 10 min pending-payment state | MATCHES |
| 4 | PPJ fee 15 AED (Stripe 4242) then assigned | MATCHES |
| 5 | En route, arrived, in progress, complete | MATCHES with issues F8, F9, F10 |
| 6 | Rating and rating lock (LB-14) | MATCHES; F11 |
| 7 | Customer cancels open request | MATCHES |
| 8 | Selection expiry (10 min, fee unpaid) | CONFLICT F2 |
| 9 | Customer cancels after paid fee (PPJ) | MATCHES (credit appears); F6 |
| 10 | PPJ to Starter upgrade while holding 1 credit | CONFLICT F1 (credit hidden), F3 (redirect) |

## Findings, ranked

1. **F1 Recovery credit invisible after PPJ to subscription upgrade.** Provider held "رصيد استرداد واحد متاح". After buying Starter the credit card vanished. Cause (code): the dashboard card is shown only when `plan === 'pay_per_job'`. Credit is not spent by subscriber selection (select_quote_atomic consumes `job_credit_balance` only), so it is preserved but hidden. Fix prepared on branch `fix/recovery-credit-visible-after-upgrade` (card shown for every plan with explanatory text). DB value still to confirm.
2. **F2 Selection expiry dead end.** After the 10 min expiry the request returned to open with no offers, the provider card disappeared, and the same provider could not see or re-quote the request. In a one-provider area the request is stuck. Neither side is told it expired.
3. **F3 Post-payment redirect to the wrong domain.** Stripe success_url uses `getAppUrl()` (NEXT_PUBLIC_APP_URL). Live value sends the provider to rescuego.vercel.app/auth/login after paying, so the session is missing and the page asks to log in. Needs the Vercel env value set to the canonical domain.
4. **F4 Stripe checkout defaults to USD.** Starter shows $70.50/month for a 249 AED plan with an exchange-rate warning. Default currency should be AED.
5. **F5 Customer screen says RescueGo "لا يفرض رسوماً على السائقين"** (timeline step 4) while the provider pays 15 AED. The "RescueGo لا يفرض رسوماً" wording also stays in the en-route timeline.
6. **F6 Cancel dialog says "RescueGo سيتعامل مع تعويض مقدم الخدمة تلقائياً".** A customer can read this as "I will pay". Should say the customer pays nothing.
7. **F7 Customer timeline and tip do not follow state.** Step 1 and the tip "ستتصل بك بعد القبول" stay the same through open, quotes, awaiting-payment and en route. The cancel button reads "إلغاء الطلب المعيّن" before anything is assigned.
8. **F8 Arrived state shows "بدء المهمة" and "إتمام المهمة" together.** The provider can complete without starting.
9. **F9 Provider dashboard shows 5.0 stars with no rating yet.**
10. **F10 No final-price step on completion.** The job closes at the quoted price.
11. **F11 No confirmation after rating.** The customer lands on an empty request form.
12. **F12 Time display shows UTC.** "آخر مشاركة في 19:34" at 23:34 local on first render; correct after refresh.
13. **F13 Quote card "النطاق العادل: 100 - 100 د.إ"** zero-width range; provider shown only as a code (CF71).
14. **F14 After re-login the provider is offline;** the pay button then shows an English error "Go online before accepting requests." while the 10 min timer runs.
15. **F15 Mixed English in Arabic UI:** ppj-pay page, "Active", "Pay Per Job" badges.
16. **F16 Subscribe page grammar:** "أنت حالياً على لا يوجد اشتراك نشط".
17. **F17 Jobs-this-month counts a cancelled job.** History shows "—" for a cancelled job amount and uses the location note as the title.
18. **F18 Admin dashboard:** the pending counter never counts under_review providers; docs show "مكتملة" when license/vehicle photo are missing; document links vanish after approval.
19. **F19 False "تحقق من بريدك" banner** (email verification is off by design; only the banner is wrong).

## Additional cases (Dec 3, 00:20)

| # | Case | Result |
|---|------|--------|
| 11 | Subscriber (Starter) selection | MATCHES: customer goes straight to accepted, no fee, no 10 min wait; dashboard shows 14 of 15 remaining |
| 12 | Customer cancels while en route (subscriber) | MATCHES: slot restored (15 remaining), no new credit, preserved PPJ credit untouched |
| 13 | Recovery credit state after upgrade (read-only DB check) | Credit value still 1 in `providers.ppj_recovery_credits`; F1 is display-only |

Hosting note: the Vercel account reachable from the saved browser (n7rawy1984-8059, Hobby) has no rescuego project. The Vercel project for rescuego.ae is under another account.

## Not yet tested (continue)
Cancel at en route, arrived and in progress; provider release; quote expiry; subscriber overage gate; subscription cancel, renew, expiry, Business; second customer/provider; English-UI audit; out-of-range and zero-provider requests; admin requests/revenue pages.

## Additional findings (12:35 AM, Dec 3)

- **F20 (price inconsistency):** `/provider/plan` shows Starter at "149 AED/month (launch offer)" while `/provider/subscribe`, the pricing page and Stripe checkout all show 249 AED. A provider sees two different prices for the same plan. Needs one source of truth. Status: not fixed, needs a look at where the plan page reads its price.
- **F21 (billing portal, observed OK):** "إدارة الفواتير" opens the Stripe billing portal (sandbox). It shows Starter 249.00 AED/month, "Charged in USD", next billing Jan 2, 2027, Update and Cancel subscription buttons, invoice $70.50 = AED 249.00. Plan switching buttons (Pro, Business) exist on the subscribe page. Cancel not clicked yet.
- **F22 (wording):** the subscribe page says "plan switching must be enabled in Stripe billing portal settings". This is an internal/admin sentence shown to providers. Should be removed or reworded.
- Observation: plan page says "15% commission on premium jobs", subscribe page says "15% above 400 AED". Same rule, two wordings.

## Code security audit pass 1 (12:50 AM)

Checked and OK:
- Ops/cron routes all go through `authorizeOpsRequest`: fail-closed on a missing secret, constant-time compare, Vercel CRON_SECRET must be 32+ chars.
- Stripe webhook verifies the signature and is idempotent per event id (processing / processed / failed states).
- Checkout route: needs a logged-in user, user id must equal provider_id, role must be provider, rate limited 10/hour, rejected and suspended providers blocked.
- RLS: the provider self-UPDATE policy was dropped in migration 003, so providers cannot edit their own plan, status or credits from the browser.
- `dangerouslySetInnerHTML` is used only for static JSON-LD built with JSON.stringify of fixed objects. No user input reaches it.

Findings:
- **S1 (low to medium):** `POST /api/providers/plan` sets `providers.plan = 'pay_per_job'` for any provider with no check for an active Stripe subscription. A subscriber can flip to PPJ locally while Stripe keeps charging, leaving billing and app state out of sync (and the credit card/limits would show the PPJ view). Proposed fix: reject (409) when `stripe_subscription_id` is active, and send the provider to the billing portal to cancel. Not fixed yet. This changes behaviour, so it goes to Medo only if he wants a different rule.
- Note: migration 057 contains the text "approved design, do not reopen". That is a claim written in a repo file, not Medo's approval. Treat the accounting semantics as still open to his review.

## English UI and admin pass (1:10 AM)

- English UI on provider dashboard, plan, subscribe and pricing pages: fully translated, LTR, no leftover Arabic. The English wording is fine. F20 (149 vs 249) and F22 (admin sentence) show in English too.
- Pricing page, English, for a subscribed provider: "Launch Offer: Pay Per Job at just 15 AED flat. Limited time only." still shows at the top for a provider who already subscribed. Minor confusion.
- Access control: a provider opening /admin/requests, /admin/revenue or /admin/providers is sent to the home page (no data shown). /admin itself returns a 404 page. Good.
- Admin dashboard (as admin): 15 providers (9 active, 6 suspended), 2 customers, 108 total requests, 58 completed, 9 expired, 1 active subscription, 0 failed Stripe events. Admin requests page lists 100 requests with lifecycle and compensation notes ("subscription usage restore", "ppj recovery credit"). Revenue page: PPJ revenue 555 AED from 37 payments, 0 commissions, no Stripe transfers yet.
- **F23:** my TEST requests and the TEST provider's 15 AED fees are counted in the admin totals (completed jobs, PPJ revenue 555 AED). There is no flag to separate test data from real. Medo should know the numbers include my tests (about 3 paid test fees, 1 test subscription). Suggest an `is_test` marker or a filter. Not changed.

## Subscriber overage gate (code read, not live-tested)
`select_quote_atomic` (latest migration): a subscriber at the monthly limit either spends one `job_credit_balance` (floor at 0, migration 059) or gets `overage_required` (the 12 AED overage payment is then needed before accepting). It never touches `ppj_recovery_credits`, so preserved recovery credits stay safe while subscribed, as designed. Live test skipped: it needs 15 completed jobs on the test subscriber.

## Password reset link - "Auth session missing" incident (10:30 AM)

- Symptom: after the Supabase URL config fix (Site URL -> https://www.rescuego.ae), a reset was triggered for the TEST provider from the review browser. Medo opened the email link on his phone; the reset page loaded but saving a new password failed with the raw English error "Auth session missing!".
- Root cause (code read, src/app/auth/forgot-password/page.tsx + reset-password/page.tsx + lib/supabase/client.ts): the flow is Supabase PKCE. resetPasswordForEmail stores the code verifier in the browser that REQUESTS the reset. The email link can only be exchanged in that same browser. I requested the reset in my review browser; Medo opened the link on his phone, so the exchange could not happen and updateUser failed with "Auth session missing!". Expected PKCE behaviour, triggered by my cross-device test. A user who requests the reset on the same phone/browser that opens the email is not affected.
- Real-user impact: anyone who requests a reset on one device/browser and opens the email on another hits the same wall, with an untranslated English error and no way to recover. Also the old page had no code-exchange handling of its own and no missing-session state.
- Fix (draft PR, not merged): reset-password page now waits for the recovery session (PASSWORD_RECOVERY / SIGNED_IN / INITIAL_SESSION events, plus getSession fallback), shows a spinner while checking, and if no session appears within 8s shows a translated EN/AR explanation (link expired, used, or opened in a different browser) with a "Request a new link" button to /auth/forgot-password. Raw updateUser error message replaced with the translated generic error.
- Note: the address bar showed "rescuego.ae" without "www" - mobile Chrome hides the www. prefix. The link host is the new Site URL (https://www.rescuego.ae), confirmed by config re-read; not a redirect problem.

## Reset submit failure - same password (10:39 AM)

- Symptom: Medo requested a reset ON his phone, opened the link on the same phone (session established, form shown - same-device flow confirmed working end to end), typed a new password and got the generic translated error.
- Root cause (Supabase auth logs, read-only): 10:39:19 PUT /user returned 422, error_code `same_password` ("New password should be different from the old password"). He entered the account's current password as the new one. Supabase rejected it correctly; not a code bug. A 403 "Email link is invalid or has expired" at 10:38:59 was a second tap on the already-used link, harmless.
- Fix (PR, merged with Medo's approval): reset-password page now maps the common user-fixable updateUser errors to specific translated messages: same password, weak/leaked password, rate limit; a lost/expired session now routes to the friendly "request a new link" state instead of an inline error. Shared Input component gained a show/hide eye toggle for password fields (login, register, reset, provider register all use it), with translated aria-labels.
