'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import AdminProviderActions from '@/components/forms/AdminProviderActions'
import type { ProviderStatus } from '@/types'

interface Props {
  providerId: string
  currentStatus: ProviderStatus
  verifiedBadge: boolean
}

const ITEM_KEYS = ['nameMatches', 'idNotExpired', 'licenseValid', 'vehicleOk', 'phoneOk'] as const

export default function ProviderReviewChecklist({ providerId, currentStatus, verifiedBadge }: Props) {
  const t = useTranslations('admin.providers.review')
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const allChecked = ITEM_KEYS.every((key) => checked[key])
  const needsApproval = currentStatus === 'pending' || currentStatus === 'under_review'

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{t('checklistTitle')}</h2>
        <p className="mt-1 text-sm text-slate-500">{needsApproval ? t('checklistHint') : t('checklistOptional')}</p>
        <ul className="mt-3 space-y-2">
          {ITEM_KEYS.map((key) => (
            <li key={key}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 transition-colors hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={Boolean(checked[key])}
                  onChange={(e) => setChecked((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1D9E75]"
                />
                <span>{t(`items.${key}`)}</span>
              </label>
            </li>
          ))}
        </ul>
        {needsApproval && !allChecked && (
          <p className="mt-2 text-xs font-medium text-amber-700">{t('approveLocked')}</p>
        )}
      </div>
      <AdminProviderActions
        providerId={providerId}
        currentStatus={currentStatus}
        verifiedBadge={verifiedBadge}
        approveDisabled={needsApproval && !allChecked}
      />
    </div>
  )
}
