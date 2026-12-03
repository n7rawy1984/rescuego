'use client'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'

const WHATSAPP_NUMBER = '971588079593'

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.95L2 22l5.2-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.08.89.9-3-.2-.31a8.2 8.2 0 1 1 6.88 3.75Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06a6.7 6.7 0 0 1-3.3-2.88c-.25-.43.25-.4.72-1.34.08-.16.04-.3-.02-.43-.06-.12-.56-1.35-.76-1.85-.2-.48-.4-.42-.56-.42h-.47c-.16 0-.43.06-.65.3-.23.25-.86.84-.86 2.05s.88 2.38 1 2.55c.12.16 1.73 2.64 4.2 3.7 1.56.67 2.17.73 2.95.62.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.16-.47-.28Z" />
    </svg>
  )
}

export function buildWhatsAppUrl(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

type Props = { variant?: 'inline' | 'float'; className?: string }

export default function WhatsAppButton({ variant = 'inline', className = '' }: Props) {
  const t = useTranslations('whatsapp')
  useLocale()
  const href = buildWhatsAppUrl(t('message'))

  if (variant === 'float') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('label')}
        className={`fixed bottom-4 end-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-slate-900/20 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D9E75] focus-visible:ring-offset-2 ${className}`}
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>
    )
  }

  return (
    <div className={className}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1EBE5A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D9E75] focus-visible:ring-offset-2"
      >
        <WhatsAppIcon className="h-5 w-5" />
        {t('label')}
      </a>
      <p className="mt-1.5 text-center text-xs text-slate-500">{t('hint')}</p>
    </div>
  )
}

const FLOAT_PATHS = [/^\/$/, /^\/pricing/, /^\/about/, /^\/recovery/]

export function WhatsAppFloat() {
  const pathname = usePathname()
  if (!pathname || !FLOAT_PATHS.some((re) => re.test(pathname))) return null
  return <WhatsAppButton variant="float" />
}
