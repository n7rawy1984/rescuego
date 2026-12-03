import { logger } from '@/lib/logger'

// Silent operator alert: one email per new request. Never throws, never blocks
// the customer. Skipped when RESEND_API_KEY is not configured. No phone number
// or exact location is included (approximate area only).
const ALERT_TO = 'n7rawy1984@gmail.com'
const ALERT_FROM = 'RescueGo Alerts <onboarding@resend.dev>'

export async function sendNewRequestAlert(input: {
  requestId: string
  problemType: string
  area: string | null
  fuzzyLat: number
  fuzzyLng: number
  createdAt: string
  ipCountry?: string | null
}): Promise<void> {
  const key = process.env.RESEND_API_KEY
  if (!key) return
  try {
    const area = (input.area ?? '').split(',').slice(0, 2).join(',').trim() || 'UAE'
    const ipMismatch = !!input.ipCountry && input.ipCountry !== 'AE'
    const ipFlag = ipMismatch
      ? `FLAG: connection country is ${input.ipCountry}, location is in the UAE (tourist, roaming or VPN). Check before dispatch.`
      : `Connection country: ${input.ipCountry ?? 'unknown'}`
    const subject = `New request: ${input.problemType} - ${area}${ipMismatch ? ' [IP flag]' : ''}`
    const text = [
      `Service: ${input.problemType}`,
      `Area: ${area}`,
      `Approx. map: https://www.google.com/maps?q=${input.fuzzyLat},${input.fuzzyLng}`,
      `Time: ${input.createdAt}`,
      ipFlag,
      `Request ID: ${input.requestId}`,
    ].join('\n')
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: ALERT_FROM, to: [ALERT_TO], subject, text }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) logger.warn({ event: 'request_alert_failed', status: res.status })
  } catch (err) {
    logger.warn({ event: 'request_alert_failed', error: err instanceof Error ? err.message : 'unknown' })
  }
}
