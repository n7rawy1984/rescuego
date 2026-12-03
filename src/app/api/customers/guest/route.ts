import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { checkRateLimitAsync } from '@/lib/rate-limit'
import { normalizeUaeMobile } from '@/lib/uae-phone'
import { logger } from '@/lib/logger'

// Guest start: no email, no password. Creates a Supabase anonymous session plus a
// users row (role customer) so every existing request/RLS path keeps working.
// Guards, in order: per-IP limit, UAE mobile format, one start per phone per 24h, then the
// anonymous sign-in itself, where Supabase Auth verifies the Turnstile token (Auth > Attack
// Protection > CAPTCHA, provider Turnstile). A Turnstile token is single use, so it must not be
// verified here as well. This also blocks direct calls to the Supabase anonymous sign-in endpoint.
// Requires "Allow anonymous sign-ins" in Supabase Auth settings.

const schema = z.object({
  phone: z.string().trim().min(8).max(30),
  turnstile_token: z.string().min(10).max(4096),
})

const ACTIVE_STATUSES = ['open', 'quoted', 'selected_pending_payment', 'accepted', 'en_route', 'arrived', 'in_progress']

function clientIp(req: NextRequest): string | null {
  const fwd = req.headers.get('x-forwarded-for')
  return fwd ? fwd.split(',')[0].trim() : req.headers.get('x-real-ip')
}

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid details', code: 'invalid' }, { status: 400 })
  }

  const ip = clientIp(req)

  const ipLimit = await checkRateLimitAsync(`guest-start-ip:${ip ?? 'unknown'}`, 5, 60 * 60 * 1000, 'guest_start_ip', 'soft')
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: 'Too many attempts', code: 'rate_limited' }, { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfter) } })
  }

  const phone = normalizeUaeMobile(parsed.data.phone)
  if (!phone) {
    return NextResponse.json({ error: 'Enter a valid UAE mobile number', code: 'bad_phone' }, { status: 400 })
  }

  const admin = createAdminClient()

  // users.phone is UNIQUE. Free it only from an old anonymous guest with no active request.
  // One start per phone per 24h is enforced from the database (no Redis dependency).
  const { data: holder } = await admin.from('users').select('id, role, created_at').eq('phone', phone).maybeSingle<{ id: string; role: string | null; created_at: string | null }>()
  if (holder) {
    const ageMs = holder.created_at ? Date.now() - new Date(holder.created_at).getTime() : Infinity
    if (ageMs < 24 * 60 * 60 * 1000) {
      return NextResponse.json({ error: 'This number already started a request today', code: 'phone_limited' }, { status: 429 })
    }
    const { data: authUser } = await admin.auth.admin.getUserById(holder.id)
    const isGuest = authUser?.user?.is_anonymous === true
    const { data: active } = await admin.from('requests').select('id').eq('customer_id', holder.id).in('status', ACTIVE_STATUSES).limit(1)
    if (!isGuest || holder.role !== 'customer' || (active && active.length > 0)) {
      return NextResponse.json({ error: 'This number is already registered', code: 'phone_taken' }, { status: 409 })
    }
    const { error: freeError } = await admin.from('users').update({ phone: null }).eq('id', holder.id)
    if (freeError) {
      return NextResponse.json({ error: 'Could not start', code: 'server' }, { status: 500 })
    }
  }

  const supabase = await createClient()
  const { data: signIn, error: signInError } = await supabase.auth.signInAnonymously({
    options: { captchaToken: parsed.data.turnstile_token },
  })
  if (signInError && /captcha/i.test(`${signInError.code ?? ''} ${signInError.message}`)) {
    return NextResponse.json({ error: 'Verification failed', code: 'captcha' }, { status: 403 })
  }
  if (signInError || !signIn.user) {
    logger.error({ event: 'guest_signin_failed', error: signInError?.message ?? 'no user' })
    return NextResponse.json({ error: 'Could not start', code: 'signin_failed' }, { status: 503 })
  }

  const { error: upsertError } = await admin.from('users').upsert({
    id: signIn.user.id,
    name: 'Guest',
    phone,
    email: null,
    role: 'customer',
  })
  if (upsertError) {
    logger.error({ event: 'guest_profile_failed', customer_id: signIn.user.id, error: upsertError.message })
    return NextResponse.json({ error: 'Could not start', code: 'server' }, { status: 500 })
  }

  logger.info({ event: 'guest_started', customer_id: signIn.user.id })
  return NextResponse.json({ id: signIn.user.id })
}
