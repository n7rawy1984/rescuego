'use client'
import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { CheckCircle2, ShieldCheck, Link2Off, Loader2 } from 'lucide-react'

export default function ResetPasswordPage() {
  const t = useTranslations('auth.resetPassword')
  const tCommon = useTranslations('common')
  const tErrors = useTranslations('errors')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  // The recovery email link only establishes a session in the SAME browser that
  // requested it (Supabase PKCE: the code verifier never leaves that browser).
  // Wait briefly for the client to exchange the ?code= / hash tokens, then show
  // a friendly recovery path instead of a raw "Auth session missing" error.
  const [sessionState, setSessionState] = useState<'checking' | 'ready' | 'missing'>('checking')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const markReady = () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      setSessionState('ready')
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        markReady()
      }
    })
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) markReady()
    })
    timerRef.current = setTimeout(() => {
      setSessionState(prev => (prev === 'checking' ? 'missing' : prev))
    }, 8000)

    return () => {
      subscription.unsubscribe()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError(tErrors('validation'))
      return
    }

    if (password !== confirmPassword) {
      setError(tErrors('validation'))
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: updateError } = await supabase.auth.updateUser({ password })

    if (updateError) {
      setLoading(false)
      const code = (updateError as { code?: string }).code || ''
      const msg = updateError.message || ''
      if (code === 'same_password' || /different from the old password/i.test(msg)) {
        setError(t('samePassword'))
      } else if (code === 'weak_password' || /weak|easy to guess/i.test(msg)) {
        setError(t('weakPassword'))
      } else if (code === 'over_request_rate_limit' || /rate limit/i.test(msg)) {
        setError(tErrors('rateLimit'))
      } else if (/session/i.test(msg) || code === 'session_not_found' || code === 'bad_jwt') {
        // Recovery session expired between page load and submit: send the user
        // to the friendly recovery state instead of an inline error.
        setSessionState('missing')
      } else {
        setError(tErrors('generic'))
      }
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8 pt-24">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="mb-6 inline-flex items-center gap-2" aria-label={tCommon('ariaHome')}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D9E75]" aria-hidden="true">
              <span className="text-white font-bold text-lg">R</span>
            </div>
            <span className="text-2xl font-bold text-slate-900">RescueGo</span>
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{t('title')}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{t('subtitle')}</p>
        </div>

        <div className="rounded-3xl border border-[#DDE7EE] bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
          {success ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E1F5EE] text-[#0F6E56]">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="mb-2 text-lg font-semibold text-slate-950">{t('successTitle')}</h2>
              <p className="mb-6 text-sm leading-6 text-slate-500">
                {t('successDesc')}
              </p>
              <Link href="/auth/login" className="text-sm font-semibold text-[#1D9E75] hover:underline">
                {tCommon('login')}
              </Link>
            </div>
          ) : sessionState === 'checking' ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#1D9E75]" aria-hidden="true" />
              <p className="text-sm text-slate-500">{t('checking')}</p>
            </div>
          ) : sessionState === 'missing' ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                <Link2Off className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="mb-2 text-lg font-semibold text-slate-950">{t('linkInvalidTitle')}</h2>
              <p className="mb-6 text-sm leading-6 text-slate-500">
                {t('linkInvalidDesc')}
              </p>
              <Link
                href="/auth/forgot-password"
                className="inline-block rounded-xl bg-[#1D9E75] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0F6E56]"
              >
                {t('requestNewLink')}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="rounded-2xl border border-[#9FE1CB] bg-[#E1F5EE] p-4 text-sm text-[#0F6E56]">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p>{t('infoBox')}</p>
                </div>
              </div>
              <Input
                id="password"
                type="password"
                label={t('newPassword')}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder={t('newPassword')}
              />
              <Input
                id="confirm-password"
                type="password"
                label={t('confirmPassword')}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                placeholder={t('confirmPassword')}
              />
              {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-500">{error}</p>}
              <Button type="submit" loading={loading} size="lg" className="mt-2 min-h-12 w-full">
                {t('submit')}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
