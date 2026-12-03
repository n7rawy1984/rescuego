import { WhatsAppFloat } from '@/components/layout/WhatsAppButton'
import { SITE_URL } from '@/lib/site'
import type { Metadata, Viewport } from 'next'
import { Cairo } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'
import './globals.css'
import { validateEnv } from '@/lib/env'
import ClientProviders from '@/components/layout/ClientProviders'

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  display: 'swap',
  variable: '--font-cairo',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'ريسكيو جو | سحب وإنقاذ سيارات في الإمارات',
    template: '%s | ريسكيو جو',
  },
  description: 'تعطلت سيارتك في الإمارات؟ اضغط ابدأ الخدمة وأرسل موقعك ويتصل بك مشغّل الونش مباشرة. سحب سيارات، سطحة، بطارية وإطارات في دبي وأبوظبي والشارقة وعجمان وكل الإمارات.',
  keywords: [
    'سطحة دبي',
    'سحب سيارات الإمارات',
    'ونش سيارات أبوظبي',
    'سطحة الشارقة',
    'مساعدة على الطريق الإمارات',
    'خدمة ريكفري',
    'شحن بطارية سيارة',
    'تبديل إطار السيارة',
    'roadside recovery UAE',
    'tow truck UAE',
  ],
  authors: [{ name: 'Mohamed Elnahrawy', url: 'https://elnahrawy.com' }],
  creator: 'Mohamed Elnahrawy',
  openGraph: {
    type: 'website',
    locale: 'ar_AE',
    url: SITE_URL,
    siteName: 'ريسكيو جو',
    title: 'ريسكيو جو | سحب وإنقاذ سيارات في الإمارات',
    description: 'تعطلت سيارتك؟ أرسل موقعك ويتصل بك مشغّل الونش مباشرة.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ريسكيو جو | سحب وإنقاذ سيارات في الإمارات',
    description: 'تعطلت سيارتك؟ أرسل موقعك ويتصل بك مشغّل الونش مباشرة.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  alternates: {
    canonical: SITE_URL,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
}

// Public contact numbers confirmed by the owner (Dec 3, 2026).
const structuredData = {
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'EmergencyService'],
  '@id': `${SITE_URL}/#organization`,
  name: 'RescueGo',
  alternateName: 'ريسكيو جو',
  description: 'خدمة سحب وإنقاذ سيارات في الإمارات: أرسل موقعك ويتصل بك مشغّل الونش مباشرة.',
  url: SITE_URL,
  logo: `${SITE_URL}/logo.svg`,
  telephone: '+971564765766',
  contactPoint: [
    { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+971564765766', availableLanguage: ['ar', 'en'], areaServed: 'AE' },
    { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+971588079593', description: 'WhatsApp', availableLanguage: ['ar', 'en'], areaServed: 'AE' },
  ],
  areaServed: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain'].map((name) => ({ '@type': 'AdministrativeArea', name })),
  serviceType: 'Roadside Assistance',
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '00:00',
    closes: '23:59',
  },
  // TODO(owner): add a street address / GBP URL once the Google Business Profile is verified.
  sameAs: [
    'https://www.instagram.com/rescuego24',
    'https://www.tiktok.com/@rescuego24',
    'https://www.youtube.com/@rescuego24',
  ],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV !== 'test') {
    validateEnv()
  }

  const messages = await getMessages()
  const locale = await getLocale()

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={cairo.variable} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />
        )}
      </head>
      <body className={cairo.className} suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <ClientProviders>
            {children}
            <WhatsAppFloat />
          </ClientProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
