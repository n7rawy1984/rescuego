import CityRecoveryPage from '@/components/seo/CityRecoveryPage'
import { CITIES, cityMetadata } from '@/lib/cities'

const city = CITIES['umm-al-quwain']

export const metadata = cityMetadata(city)

export default function UmmAlQuwainPage() {
  return <CityRecoveryPage city={city} />
}
