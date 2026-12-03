import { notFound, redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import NavbarServer from '@/components/layout/NavbarServer'
import Badge from '@/components/ui/Badge'
import ProviderReviewChecklist from '@/components/forms/ProviderReviewChecklist'
import { getPlanLabel, dateLocale } from '@/lib/utils'
import { worstExpiryState, type ProviderDocumentReview } from '@/lib/provider-review'
import type { Metadata } from 'next'
import type { ProviderPlan, ProviderStatus } from '@/types'

export const metadata: Metadata = {
  title: 'Review Provider - Admin',
  robots: { index: false, follow: false },
}

type ProviderRow = {
  id: string
  plan: ProviderPlan
  status: ProviderStatus
  verified_badge: boolean | null
  created_at: string | null
  documents: {
    emirates_id_url?: string
    license_url?: string
    vehicle_photo_url?: string
  } | null
  users: { name: string | null; email: string | null; phone: string | null; role: string | null } | null
}

const SLOTS = [
  { key: 'emirates_id_url' as const, labelKey: 'documents.emiratesId' },
  { key: 'license_url' as const, labelKey: 'documents.uaeDrivingLicense' },
  { key: 'vehicle_photo_url' as const, labelKey: 'documents.vehiclePhoto' },
]

function isPdf(path: string): boolean {
  return path.toLowerCase().endsWith('.pdf')
}

function statusVariant(status: ProviderStatus): 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success'
  if (status === 'suspended' || status === 'rejected') return 'danger'
  if (status === 'under_review') return 'info'
  return 'warning'
}

export default async function AdminProviderReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const t = await getTranslations('admin.providers')
  const locale = await getLocale()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: userData } = await supabase.from('users').select('role').eq('id', user.id).single()
  if (userData?.role !== 'admin') redirect('/')

  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()

  const { data: provider } = await supabase
    .from('providers')
    .select('id, plan, status, verified_badge, created_at, documents, users(name, email, phone, role)')
    .eq('id', id)
    .maybeSingle<ProviderRow>()

  if (!provider || provider.users?.role !== 'provider') notFound()

  const admin = createAdminClient()
  const docs = await Promise.all(SLOTS.map(async ({ key, labelKey }) => {
    const path = provider.documents?.[key]
    if (!path) return { key, label: t(labelKey), path: null, url: null }
    const { data } = await admin.storage.from('provider-documents').createSignedUrl(path, 60 * 30)
    return { key, label: t(labelKey), path, url: data?.signedUrl ?? null }
  }))
  const uploaded = docs.filter((d) => d.path).length
  const { data: review } = await supabase
    .from('provider_document_reviews')
    .select('emirates_id_approved, license_approved, vehicle_approved, emirates_id_expires_on, license_expires_on, checklist, rejection_reason, admin_notes, reviewed_at')
    .eq('provider_id', provider.id)
    .maybeSingle<ProviderDocumentReview>()
  const expiry = worstExpiryState(review)

  return (
    <>
      <NavbarServer />
      <main className="min-h-screen bg-slate-50 px-4 pb-10 pt-24">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <Link href="/admin/providers" className="text-sm font-medium text-[#0F6E56] hover:underline">
              {t('review.back')}
            </Link>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{provider.users?.name ?? t('unnamedProvider')}</h1>
                <p className="mt-1 text-sm text-slate-600 break-words">{provider.users?.email ?? t('dash')}</p>
                <p className="text-sm text-slate-600" dir="ltr">{provider.users?.phone ?? t('noPhone')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusVariant(provider.status)}>{t(`statusLabel.${provider.status}`)}</Badge>
                <Badge variant="info">{getPlanLabel(provider.plan, locale)}</Badge>
                <Badge variant={uploaded === 3 ? 'success' : 'warning'}>{t('review.uploadedCount', { count: uploaded })}</Badge>
                {expiry === 'expired' && <Badge variant="danger">{t('review.expiryExpired')}</Badge>}
                {expiry === 'soon' && <Badge variant="warning">{t('review.expirySoon')}</Badge>}
                {provider.verified_badge ? <Badge variant="success">{t('verifiedProvider')}</Badge> : <Badge>{t('notVerified')}</Badge>}
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              {t('review.registered', { date: provider.created_at ? new Date(provider.created_at).toLocaleDateString(dateLocale(locale)) : t('dash') })}
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {docs.map((doc) => (
              <section key={doc.key} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                  <h2 className="text-sm font-semibold text-slate-900">{doc.label}</h2>
                  {doc.url ? (
                    <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#0F6E56] hover:underline">
                      {t('review.openFull')}
                    </a>
                  ) : null}
                </div>
                <div className="flex min-h-72 items-center justify-center bg-slate-50 p-2">
                  {!doc.path ? (
                    <p className="px-4 text-center text-sm font-medium text-amber-700">{t('review.notUploadedWarning')}</p>
                  ) : !doc.url ? (
                    <p className="px-4 text-center text-sm text-red-700">{t('review.linkFailed')}</p>
                  ) : isPdf(doc.path) ? (
                    <iframe src={doc.url} title={doc.label} className="h-96 w-full rounded-lg bg-white" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={doc.url} alt={doc.label} className="max-h-96 w-full rounded-lg object-contain" />
                  )}
                </div>
              </section>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <ProviderReviewChecklist providerId={provider.id} currentStatus={provider.status} verifiedBadge={Boolean(provider.verified_badge)} initial={review ?? null} />
          </div>
          <p className="text-xs text-slate-400">{t('review.notStoredNote')}</p>
        </div>
      </main>
    </>
  )
}
