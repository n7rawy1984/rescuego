import CityRecoveryPage from '@/components/seo/CityRecoveryPage'
import { CITIES, cityMetadata } from '@/lib/cities'

const city = CITIES['abu-dhabi']

export const metadata = cityMetadata(city)

export default function AbuDhabiPage() {
  return <CityRecoveryPage city={city} />
}
