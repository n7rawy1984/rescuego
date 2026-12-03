import CityRecoveryPage from '@/components/seo/CityRecoveryPage'
import { CITIES, cityMetadata } from '@/lib/cities'

const city = CITIES['fujairah']

export const metadata = cityMetadata(city)

export default function FujairahPage() {
  return <CityRecoveryPage city={city} />
}
