import CityRecoveryPage from '@/components/seo/CityRecoveryPage'
import { CITIES, cityMetadata } from '@/lib/cities'

const city = CITIES['ras-al-khaimah']

export const metadata = cityMetadata(city)

export default function RasAlKhaimahPage() {
  return <CityRecoveryPage city={city} />
}
