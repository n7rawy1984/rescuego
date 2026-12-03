import CityRecoveryPage from '@/components/seo/CityRecoveryPage'
import { CITIES, cityMetadata } from '@/lib/cities'

const city = CITIES['dubai']

export const metadata = cityMetadata(city)

export default function DubaiPage() {
  return <CityRecoveryPage city={city} />
}
