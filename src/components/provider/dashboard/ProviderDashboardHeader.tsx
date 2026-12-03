import { getLocale, getTranslations } from 'next-intl/server'
import { getProviderStatusLabel } from '@/lib/utils'
import { ShieldCheck, Star } from 'lucide-react'
import Link from 'next/link'
import type { ProviderStatus } from '@/types'

type Props = {
  name: string
  rating: number
  hasRatings: boolean
  status: ProviderStatus
  planLabel: string
  verified: boolean
}

export default async function ProviderDashboardHeader({
  name,
  rating,
  hasRatings,
  status,
  planLabel,
  verified,
}: Props) {
  const t = await getTranslations('components.providerDashboardHeader')
  const locale = await getLocale()
  const roundedRating = Math.round(rating)

  return (
    <section className="mb-6 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6E56]">
            {t('eyebrow')}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950 text-balance sm:text-4xl">
            {t('welcome', { name })}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
            {t('description')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium capitalize ${
              status === 'active'
                ? 'bg-[#E1F5EE] text-[#0F6E56]'
                : status === 'suspended'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-[#FAEEDA] text-amber-800'
            }`}
          >
            {getProviderStatusLabel(status, locale)}
          </span>
          <Link
            href="/provider/plan"
            className="relative inline-flex items-center after:absolute after:-inset-2 after:content-[''] rounded-full bg-[#E6F1FB] px-3 py-1 text-xs font-medium text-[#185FA5] hover:bg-[#d0e6f9] transition-colors"
          >
            {planLabel}
          </Link>
          {verified && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E1F5EE] px-3 py-1 text-xs font-medium text-[#0F6E56]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t('trustedPartner')}
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0">
        <div className="rounded-xl border border-amber-200 bg-[#FAEEDA] px-5 py-4">
          {hasRatings ? (
            <>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-5 w-5 ${
                      star <= roundedRating ? 'fill-amber-500 text-amber-500' : 'text-amber-200'
                    }`}
                    aria-hidden="true"
                  />
                ))}
                <span className="ms-2 text-2xl font-semibold text-amber-950">
                  {rating.toFixed(1)}
                </span>
              </div>
              <p className="mt-1 text-sm text-amber-800">{t('yourRating')}</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-amber-950">{t('newProvider')}</p>
              <p className="mt-1 text-xs text-amber-700">{t('firstReviewsDescription')}</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
