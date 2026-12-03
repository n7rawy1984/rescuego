'use client'
import WhatsAppButton from '@/components/layout/WhatsAppButton'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import Navbar from '@/components/layout/Navbar'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { createClient } from '@/lib/supabase/client'
import { normalizeUaeMobile } from '@/lib/uae-phone'

// Public Turnstile site key (safe to ship). Override with NEXT_PUBLIC_TURNSTILE_SITE_KEY.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '0x4AAAAAAGeMlx0wjtK2GwtM'

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id?: string) => void
}
declare global {
  interface Window { turnstile?: TurnstileApi }
}

export default function GuestStartPage() {
  const t = useTranslations('guestStart')
  const locale = useLocale()
  const router = useRouter()
  const [phone, setPhone] = useState('')
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [lastRequestId, setLastRequestId] = useState<string | null>(null)
  const widgetRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | undefined>(undefined)

  // Already signed in (guest or registered customer): go straight to the request page.
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      if (data.user) router.replace('/customer/request')
    })
    try { setLastRequestId(window.localStorage.getItem('rescuego:lastRequestId')) } catch {}
  }, [router])

  useEffect(() => {
    function mount() {
      if (!window.turnstile || !widgetRef.current || widgetId.current) return
      widgetId.current = window.turnstile.render(widgetRef.current, {
        sitekey: SITE_KEY,
        callback: (value: string) => setToken(value),
        'expired-callback': () => setToken(''),
        'error-callback': () => setToken(''),
        language: locale === 'en' ? 'en' : 'ar',
        size: 'flexible',
      })
    }
    if (window.turnstile) { mount(); return }
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = mount
    document.head.appendChild(script)
  }, [locale])

  async function handleStart(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!normalizeUaeMobile(phone)) { setError(t('badPhone')); return }
    if (!token) { setError(t('captchaNeeded')); return }
    setLoading(true)
    try {
      const res = await fetch('/api/customers/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, turnstile_token: token }),
      })
      const body = await res.json().catch(() => null) as { code?: string } | null
      if (!res.ok) {
        const map: Record<string, string> = {
          bad_phone: 'badPhone', captcha: 'captchaFailed', rate_limited: 'tooMany',
          phone_limited: 'phoneLimited', phone_taken: 'phoneTaken',
        }
        setError(t(map[body?.code ?? ''] ?? 'generic'))
        window.turnstile?.reset(widgetId.current)
        setToken('')
        setLoading(false)
        return
      }
      router.push('/customer/request')
    } catch {
      setError(t('generic'))
      setLoading(false)
    }
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-md px-4 pb-16 pt-10">
        <h1 className="text-2xl font-bold text-slate-950">{t('title')}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{t('subtitle')}</p>
        <form onSubmit={handleStart} className="mt-6 space-y-4">
          <Input
            id="guest-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            label={t('phoneLabel')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="05XXXXXXXX"
            required
          />
          <p className="text-xs text-slate-500">{t('phoneHint')}</p>
          <div ref={widgetRef} />
          {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
          <Button type="submit" className="min-h-11 w-full" loading={loading} disabled={!phone.trim() || !token}>
            {t('start')}
          </Button>
        </form>
        <WhatsAppButton className="mt-6" />
        {lastRequestId ? (
          <p className="mt-6 text-xs text-slate-500">{t('lastRequest', { id: lastRequestId.slice(0, 8).toUpperCase() })}</p>
        ) : null}
      </main>
    </>
  )
}
