export type ProviderDocumentReview = {
  emirates_id_approved: boolean
  license_approved: boolean
  vehicle_approved: boolean
  emirates_id_expires_on: string | null
  license_expires_on: string | null
  checklist: Record<string, boolean>
  rejection_reason: string | null
  admin_notes: string | null
  reviewed_at: string | null
}

export type ExpiryState = 'none' | 'ok' | 'soon' | 'expired'

const DAY_MS = 24 * 60 * 60 * 1000

export function expiryState(date: string | null | undefined, now: Date = new Date()): ExpiryState {
  if (!date) return 'none'
  const end = new Date(`${date}T23:59:59Z`).getTime()
  if (Number.isNaN(end)) return 'none'
  const diff = end - now.getTime()
  if (diff < 0) return 'expired'
  if (diff <= 30 * DAY_MS) return 'soon'
  return 'ok'
}

// Worst state of the two documents. Used for the in-app flag only.
export function worstExpiryState(review: Pick<ProviderDocumentReview, 'emirates_id_expires_on' | 'license_expires_on'> | null | undefined): ExpiryState {
  if (!review) return 'none'
  const states = [expiryState(review.emirates_id_expires_on), expiryState(review.license_expires_on)]
  if (states.includes('expired')) return 'expired'
  if (states.includes('soon')) return 'soon'
  if (states.includes('ok')) return 'ok'
  return 'none'
}
