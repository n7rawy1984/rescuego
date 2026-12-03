import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

export const metadata: Metadata = {
  title: 'Recovery Service Umm Al Quwain',
  description: 'Car breakdown in Umm Al Quwain? Find a roadside recovery provider near you fast. Tow truck, battery, flat tire service in Umm Al Quwain. Free for drivers.',
  alternates: { canonical: 'https://rescuego.ae/recovery/umm-al-quwain' },
}

const schema = { '@context': 'https://schema.org', '@type': ['Service', 'EmergencyService'], name: 'RescueGo Umm Al Quwain', description: 'Roadside recovery service in Umm Al Quwain', url: 'https://rescuego.ae/recovery/umm-al-quwain', areaServed: 'Umm Al Quwain', serviceType: 'Roadside Assistance', provider: { '@id': 'https://rescuego.ae/#organization' }, address: { '@type': 'PostalAddress', addressLocality: 'Umm Al Quwain', addressCountry: 'AE' } }

export default function UmmAlQuwainPage() {
  return (
    <>
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <main className="pt-16" dir="ltr" lang="en">
        <section className="bg-slate-950 text-white px-4 py-20">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl md:text-5xl font-bold mb-4">Recovery Service Umm Al Quwain</h1>
            <p className="text-slate-300 text-lg mb-8 max-w-2xl">Stuck in Umm Al Quwain? RescueGo connects you to nearby verified recovery providers — fast, reliable, and free for drivers.</p>
            <Link href="/customer/request" className="inline-block bg-[#1D9E75] hover:bg-[#0F6E56] text-white px-8 py-4 rounded-xl font-bold text-lg transition-colors">Request Recovery in Umm Al Quwain</Link>
          </div>
        </section>
        <section className="py-12 px-4 bg-white">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Roadside Recovery Services in Umm Al Quwain</h2>
            <p className="text-slate-600 leading-relaxed mb-8">Whether you are in the old town, on the E11, or near the mangroves, RescueGo providers cover breakdowns across Umm Al Quwain.</p>
            <div className="bg-[#E1F5EE] border border-[#DDE7EE] rounded-xl p-6">
              <h3 className="font-bold text-slate-900 mb-2">Coverage Areas in Umm Al Quwain</h3>
              <p className="text-slate-600 text-sm">Umm Al Quwain City · Old Town · Al Salamah · Al Raas · Falaj Al Mualla · Al Dar Al Baida · Al Haditha</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
