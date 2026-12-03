import { NextRequest, NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { getRequestUser } from '@/lib/supabase/request-user'
import { getAppUrl } from '@/lib/env'
import { logger } from '@/lib/logger'
import { checkRateLimitAsync } from '@/lib/rate-limit'
import { SUBSCRIPTION_PLANS } from '@/types'
import type { ProviderPlan } from '@/types'

type SubscriptionPlan = Exclude<ProviderPlan, 'pay_per_job'>

const SUBSCRIPTION_PLAN_IDS = SUBSCRIPTION_PLANS
  .filter((p) => p.id !== 'pay_per_job')
  .map((p) => p.id) as SubscriptionPlan[]

type CheckoutRequestBody = {
  plan?: unknown
  provider_id?: unknown
}

type ProviderBillingRow = {
  status: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  users: {
    email: string | null
    name: string | null
  } | null
}

function isSubscriptionPlan(plan: unknown): plan is SubscriptionPlan {
  return typeof plan === 'string' && SUBSCRIPTION_PLAN_IDS.includes(plan as SubscriptionPlan)
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as CheckoutRequestBody | null
  if (!body) {
    return NextResponse.json({ error: 'Invalid checkout request' }, { status: 400 })
  }

  const { plan, provider_id } = body

  if (!isSubscriptionPlan(plan) || typeof provider_id !== 'string') {
    return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
  }

  // F4: bill in AED with an inline price instead of the env price IDs,
  // whose Stripe Price objects were created in USD and made checkout show
  // dollars. Amounts come from SUBSCRIPTION_PLANS (249/449/849 AED monthly).
  const planConfig = SUBSCRIPTION_PLANS.find((p) => p.id === plan)
  if (!planConfig) {
    logger.error({
      event: 'subscription_checkout_price_missing',
      provider_id,
      plan,
    })
    return NextResponse.json({ error: 'Stripe price is not configured for this plan' }, { status: 500 })
  }

  const { user, authError } = await getRequestUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (user.id !== provider_id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const rateLimit = await checkRateLimitAsync(`subscription-checkout:${user.id}`, 10, 60 * 60 * 1000, 'subscription_checkout')
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many checkout attempts. Please wait.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rateLimit.retryAfter) },
      }
    )
  }

  const supabase = createAdminClient()
  const { data: userRole } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (userRole?.role !== 'provider') {
    return NextResponse.json({ error: 'Only providers can create checkout sessions' }, { status: 403 })
  }

  const { data: provider, error: providerError } = await supabase
    .from('providers')
    .select('status, stripe_customer_id, stripe_subscription_id, users(email, name)')
    .eq('id', provider_id)
    .single<ProviderBillingRow>()

  if (providerError || !provider) {
    return NextResponse.json({ error: 'Provider profile not found' }, { status: 404 })
  }

  // M3 / F3-M3 (D1): KYC status gate. Rejected/suspended providers may not pay
  // at all. Pending and under_review MAY subscribe — D1 permits payment, but
  // activation waits for admin approval (enforced in the Stripe webhook, which
  // preserves their non-active status). Applies to both the checkout and the
  // billing-portal branches below since both run after this point.
  if (provider.status === 'rejected' || provider.status === 'suspended') {
    logger.warn({
      event: 'subscription_checkout_blocked_kyc_status',
      provider_id,
      plan,
      provider_status: provider.status,
    })
    return NextResponse.json(
      { error: 'Your provider account is not eligible to subscribe. Please contact support.' },
      { status: 403 }
    )
  }

  const stripe = getStripe()

  let customerId = provider?.stripe_customer_id
  if (!customerId) {
    try {
      const customer = await stripe.customers.create({
        email: provider.users?.email ?? user.email ?? undefined,
        name: provider.users?.name ?? undefined,
        metadata: { provider_id },
      })
      customerId = customer.id
      const { error: customerUpdateError } = await supabase
        .from('providers')
        .update({ stripe_customer_id: customerId })
        .eq('id', provider_id)

      if (customerUpdateError) {
        logger.error({
          event: 'subscription_checkout_customer_save_failed',
          provider_id,
          stripe_customer_id: customerId,
          error: customerUpdateError.message,
        })
        return NextResponse.json({ error: 'Unable to prepare billing session' }, { status: 500 })
      }
    } catch (error) {
      logger.error({
        event: 'subscription_checkout_customer_create_failed',
        provider_id,
        plan,
        error: error instanceof Error ? error.message : 'Stripe customer creation failed',
      })
      return NextResponse.json({ error: 'Unable to prepare billing session' }, { status: 500 })
    }
  }

  if (provider.stripe_subscription_id) {
    try {
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${getAppUrl()}/provider/subscribe?plan=${plan}&portal_return=1`,
      })

      logger.info({
        event: 'subscription_billing_portal_created',
        provider_id,
        plan,
        stripe_customer_id: customerId,
      })

      return NextResponse.json({ url: portalSession.url })
    } catch (error) {
      logger.error({
        event: 'subscription_billing_portal_create_failed',
        provider_id,
        plan,
        stripe_customer_id: customerId,
        error: error instanceof Error ? error.message : 'Stripe billing portal creation failed',
      })
      return NextResponse.json({ error: 'Unable to start billing session right now.' }, { status: 500 })
    }
  }

  try {
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'aed',
            unit_amount: planConfig.price_aed * 100,
            recurring: { interval: 'month' },
            product_data: { name: `RescueGo ${planConfig.name} plan (monthly)` },
          },
          quantity: 1,
        },
      ],
      subscription_data: { metadata: { plan, provider_id } },
      success_url: `${getAppUrl()}/provider/dashboard?success=1`,
      cancel_url: `${getAppUrl()}/provider/register`,
      metadata: { plan, provider_id },
    })

    logger.info({
      event: 'subscription_checkout_session_created',
      provider_id,
      plan,
      checkout_session_id: session.id,
      stripe_customer_id: customerId,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    logger.error({
      event: 'subscription_checkout_session_create_failed',
      provider_id,
      plan,
      stripe_customer_id: customerId,
      error: error instanceof Error ? error.message : 'Stripe checkout session creation failed',
    })
    return NextResponse.json({ error: 'Unable to start billing session right now.' }, { status: 500 })
  }
}
