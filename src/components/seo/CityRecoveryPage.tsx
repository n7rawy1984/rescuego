import Link from 'next/link'
import { getLocale } from 'next-intl/server'
import { BatteryCharging, CircleHelp, Truck, Wrench } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { SITE_URL } from '@/lib/site'
import type { City } from '@/lib/cities'

const SERVICES = [
  { Icon: Wrench, ar: 'إطار مثقوب', en: 'Flat tyre' },
  { Icon: BatteryCharging, ar: 'شحن بطارية', en: 'Battery jump-start' },
  { Icon: Truck, ar: 'سحب وسطحة', en: 'Towing and flatbed' },
  { Icon: CircleHelp, ar: 'مشكلة أخرى', en: 'Other problem' },
] as const

export default async function CityRecoveryPage({ city }: { city: City }) {
  const en = (await getLocale()) === 'en'
  const dir = en ? 'ltr' : 'rtl'
  const schema = {
    '@context': 'https://schema.org',
    '@type': ['Service', 'EmergencyService'],
    name: `RescueGo ${city.nameEn}`,
    description: `خدمة سحب وإنقاذ سيارات في ${city.nameAr}`,
    url: `${SITE_URL}/recovery/${city.slug}`,
    areaServed: { '@type': 'AdministrativeArea', name: city.nameEn },
    serviceType: 'Roadside Assistance',
    provider: { '@id': `${SITE_URL}/#organization` },
  }
  return (
    <>
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <main dir={dir} lang={en ? 'en' : 'ar'}>
        <section className="bg-slate-950 px-4 py-16 text-white sm:py-20">
          <div className="mx-auto max-w-4xl">
            <h1 className="mb-4 text-balance text-3xl font-bold leading-snug md:text-5xl">
              {en ? `Towing and car recovery in ${city.nameEn}` : `سحب وإنقاذ سيارات في ${city.nameAr}`}
            </h1>
            <p className="mb-8 max-w-2xl text-lg text-slate-300">
              {en
                ? `Broke down in ${city.nameEn}? Send your location and we follow your request. The tow operator calls you directly.`
                : `تعطلت سيارتك في ${city.nameAr}؟ أرسل موقعك ونتابع طلبك، ويتصل بك مشغّل الونش مباشرة.`}
            </p>
            <Link href="/start" className="inline-block rounded-xl bg-[#1D9E75] px-8 py-4 text-lg font-bold text-white transition-colors hover:bg-[#0F6E56]">
              {en ? 'Start the service' : 'ابدأ الخدمة'}
            </Link>
          </div>
        </section>
        <section className="bg-white px-4 py-12">
          <div className="mx-auto max-w-4xl">
            <h2 className="mb-6 text-balance text-2xl font-bold text-slate-900">
              {en ? `Roadside services in ${city.nameEn}` : `خدمات الطريق في ${city.nameAr}`}
            </h2>
            <p className="mb-8 leading-relaxed text-slate-600">
              {en
                ? `${city.noteEn} Services: towing and flatbed, battery jump-start, tyre change and urgent support, 24/7.`
                : `${city.note} الخدمات: سحب وسطحة، شحن بطارية، تبديل إطار، ودعم عاجل على مدار الساعة.`}
            </p>
            <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {SERVICES.map(({ Icon, ar, en: enLabel }) => (
                <div key={ar} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                  <Icon className="mx-auto mb-2 h-8 w-8 text-[#1D9E75]" aria-hidden="true" />
                  <div className="font-semibold text-slate-800">{en ? enLabel : ar}</div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-[#DDE7EE] bg-[#E1F5EE] p-6">
              <h3 className="mb-2 font-bold text-slate-900">
                {en ? `Coverage areas in ${city.nameEn}` : `مناطق التغطية في ${city.nameAr}`}
              </h3>
              <p className="text-sm leading-7 text-slate-600">{(en ? city.areasEn : city.areas).join(' · ')}</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
