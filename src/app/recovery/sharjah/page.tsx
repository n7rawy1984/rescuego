import CityRecoveryPage from '@/components/seo/CityRecoveryPage'
import { CITIES, cityMetadata } from '@/lib/cities'

const city = CITIES['sharjah']

export const metadata = cityMetadata(city)

export default function SharjahPage() {
  return <CityRecoveryPage city={city} />
}
