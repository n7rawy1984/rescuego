'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import AdminProviderActions from '@/components/forms/AdminProviderActions'
import Button from '@/components/ui/Button'
import type { ProviderStatus } from '@/types'
import type { ProviderDocumentReview } from '@/lib/provider-review'

interface Props {
  providerId: string
  currentStatus: ProviderStatus
  verifiedBadge: boolean
  initial: ProviderDocumentReview | null
}

const ITEM_KEYS = ['nameMatches', 'idNotExpired', 'licenseValid', 'vehicleOk', 'phoneOk'] as const
const inputClass = 'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#1D9E75] focus:outline-none focus:ring-1 focus:ring-[#1D9E75]'

export default function ProviderReviewChecklist({ providerId, currentStatus, verifiedBadge, initial }: Props) {
  const t = useTranslations('admin.providers.review')
  const router = useRouter()
  const [checked, setChecked] = useState<Record<string, boolean>>(initial?.checklist ?? {})
  const [docApproved, setDocApproved] = useState({
    emirates_id_approved: initial?.emirates_id_approved ?? false,
    license_approved: initial?.license_approved ?? false,
    vehicle_approved: initial?.vehicle_approved ?? false,
  })
  const [idExpiry, setIdExpiry] = useState(initial?.emirates_id_expires_on ?? '')
  const [licenseExpiry, setLicenseExpiry] = useState(initial?.license_expires_on ?? '')
  const [rejectionReason, setRejectionReason] = useState(initial?.rejection_reason ?? '')
  const [adminNotes, setAdminNotes] = useState(initial?.admin_notes ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const allChecked = ITEM_KEYS.every((key) => checked[key])
  const needsApproval = currentStatus === 'pending' || currentStatus === 'under_review'

  async function save(): Promise<boolean> {
    try {
      const res = await fetch('/api/admin/providers/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider_id: providerId,
          ...docApproved,
          emirates_id_expires_on: idExpiry || null,
          license_expires_on: licenseExpiry || null,
          checklist: Object.fromEntries(ITEM_KEYS.map((key) => [key, Boolean(checked[key])])),
          rejection_reason: rejectionReason.trim() || null,
          admin_notes: adminNotes.trim() || null,
        }),
      })
      return res.ok
    } catch {
      return false
    }
  }

  async function onSaveClick() {
    setSaving(true)
    setMessage(null)
    const ok = await save()
    setSaving(false)
    setMessage({ ok, text: ok ? t('saved') : t('saveFailed') })
    if (ok) router.refresh()
  }

  const docKeys = [
    { key: 'emirates_id_approved' as const, label: t('docApproved.emiratesId') },
    { key: 'license_approved' as const, label: t('docApproved.license') },
    { key: 'vehicle_approved' as const, label: t('docApproved.vehicle') },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{t('docApprovalTitle')}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {docKeys.map(({ key, label }) => (
            <li key={key}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={docApproved[key]}
                  onChange={(e) => setDocApproved((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1D9E75]"
                />
                <span>{label}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="id-expiry" className="block text-sm font-medium text-slate-700">{t('idExpiry')}</label>
            <input id="id-expiry" type="date" value={idExpiry} onChange={(e) => setIdExpiry(e.target.value)} className={inputClass} dir="ltr" />
          </div>
          <div>
            <label htmlFor="license-expiry" className="block text-sm font-medium text-slate-700">{t('licenseExpiry')}</label>
            <input id="license-expiry" type="date" value={licenseExpiry} onChange={(e) => setLicenseExpiry(e.target.value)} className={inputClass} dir="ltr" />
          </div>
        </div>
      </div>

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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rejection-reason" className="block text-sm font-medium text-slate-700">{t('rejectionReason')}</label>
          <textarea id="rejection-reason" rows={3} maxLength={1000} value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="admin-notes" className="block text-sm font-medium text-slate-700">{t('adminNotes')}</label>
          <textarea id="admin-notes" rows={3} maxLength={2000} value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="outline" loading={saving} disabled={saving} onClick={onSaveClick}>{t('saveReview')}</Button>
        {message && <span className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-600'}`}>{message.text}</span>}
        {initial?.reviewed_at && <span className="text-xs text-slate-400">{t('lastSaved', { date: new Date(initial.reviewed_at).toLocaleString() })}</span>}
      </div>

      <div className="border-t border-slate-100 pt-5">
        <AdminProviderActions
          providerId={providerId}
          currentStatus={currentStatus}
          verifiedBadge={verifiedBadge}
          approveDisabled={needsApproval && !allChecked}
          beforeAction={save}
        />
      </div>
    </div>
  )
}
