import CityRecoveryPage from '@/components/seo/CityRecoveryPage'
import { CITIES, cityMetadata } from '@/lib/cities'

const city = CITIES['ajman']

export const metadata = cityMetadata(city)

export default function AjmanPage() {
  return <CityRecoveryPage city={city} />
}
