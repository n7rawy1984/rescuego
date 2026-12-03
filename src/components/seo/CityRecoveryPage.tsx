import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { SITE_URL } from '@/lib/site'
import type { City } from '@/lib/cities'

const SERVICES: [string, string][] = [
  ['🔧', 'إطار مثقوب'],
  ['⚡', 'شحن بطارية'],
  ['🚛', 'سحب وسطحة'],
  ['🔍', 'مشكلة أخرى'],
]

export default function CityRecoveryPage({ city }: { city: City }) {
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
      <main className="pt-16" dir="rtl" lang="ar">
        <section className="bg-slate-950 px-4 py-20 text-white">
          <div className="mx-auto max-w-4xl">
            <h1 className="mb-4 text-3xl font-bold md:text-5xl">سحب وإنقاذ سيارات في {city.nameAr}</h1>
            <p className="mb-8 max-w-2xl text-lg text-slate-300">
              تعطلت سيارتك في {city.nameAr}؟ أرسل موقعك ونتابع طلبك، ويتصل بك مشغّل الونش مباشرة.
            </p>
            <Link href="/customer/request" className="inline-block rounded-xl bg-[#1D9E75] px-8 py-4 text-lg font-bold text-white transition-colors hover:bg-[#0F6E56]">
              ابدأ الخدمة
            </Link>
          </div>
        </section>
        <section className="bg-white px-4 py-12">
          <div className="mx-auto max-w-4xl">
            <h2 className="mb-6 text-2xl font-bold text-slate-900">خدمات الطريق في {city.nameAr}</h2>
            <p className="mb-8 leading-relaxed text-slate-600">{city.note} الخدمات: سحب وسطحة، شحن بطارية، تبديل إطار، ودعم عاجل على مدار الساعة.</p>
            <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {SERVICES.map(([icon, label]) => (
                <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                  <div className="mb-2 text-3xl">{icon}</div>
                  <div className="font-semibold text-slate-800">{label}</div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-[#DDE7EE] bg-[#E1F5EE] p-6">
              <h3 className="mb-2 font-bold text-slate-900">مناطق التغطية في {city.nameAr}</h3>
              <p className="text-sm text-slate-600">{city.areas.join(' · ')}</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
