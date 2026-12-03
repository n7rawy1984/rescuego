import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { checkRateLimitAsync } from '@/lib/rate-limit'
import { logger } from '@/lib/logger'

const dateOrNull = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()

const reviewSchema = z.object({
  provider_id: z.string().uuid(),
  emirates_id_approved: z.boolean(),
  license_approved: z.boolean(),
  vehicle_approved: z.boolean(),
  emirates_id_expires_on: dateOrNull,
  license_expires_on: dateOrNull,
  checklist: z.record(z.string().max(40), z.boolean()).refine((c) => Object.keys(c).length <= 10),
  rejection_reason: z.string().max(1000).nullable(),
  admin_notes: z.string().max(2000).nullable(),
})

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = reviewSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid review' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: userData } = await supabase.from('users').select('role').eq('id', user.id).single()
  if (userData?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const rateLimit = await checkRateLimitAsync(`admin-provider-review:${user.id}`, 60, 60_000, 'admin_provider_review')
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } }
    )
  }

  const admin = createAdminClient()
  const { data: target } = await admin
    .from('providers')
    .select('id, users(role)')
    .eq('id', parsed.data.provider_id)
    .maybeSingle<{ id: string; users: { role: string | null } | null }>()

  if (!target) return NextResponse.json({ error: 'Provider not found' }, { status: 404 })
  if (target.users?.role !== 'provider') {
    return NextResponse.json({ error: 'Provider account role mismatch' }, { status: 409 })
  }

  const now = new Date().toISOString()
  const { error } = await admin.from('provider_document_reviews').upsert(
    {
      provider_id: parsed.data.provider_id,
      emirates_id_approved: parsed.data.emirates_id_approved,
      license_approved: parsed.data.license_approved,
      vehicle_approved: parsed.data.vehicle_approved,
      emirates_id_expires_on: parsed.data.emirates_id_expires_on,
      license_expires_on: parsed.data.license_expires_on,
      checklist: parsed.data.checklist,
      rejection_reason: parsed.data.rejection_reason,
      admin_notes: parsed.data.admin_notes,
      reviewed_by: user.id,
      reviewed_at: now,
      updated_at: now,
    },
    { onConflict: 'provider_id' }
  )

  if (error) {
    logger.error({ event: 'admin_provider_review_save_failed', admin_id: user.id, provider_id: parsed.data.provider_id, error: error.message })
    return NextResponse.json({ error: 'Failed to save review' }, { status: 500 })
  }

  logger.info({ event: 'admin_provider_review_saved', admin_id: user.id, provider_id: parsed.data.provider_id })
  return NextResponse.json({ ok: true })
}
