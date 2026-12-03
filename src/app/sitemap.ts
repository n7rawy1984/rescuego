import { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL

  return [
    { url: baseUrl, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/pricing`, lastModified: '2026-12-03', changeFrequency: 'monthly', priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: '2026-12-03', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/provider/register`, lastModified: '2026-12-03', changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/recovery/dubai`, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/recovery/abu-dhabi`, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/recovery/sharjah`, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/recovery/ajman`, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/recovery/ras-al-khaimah`, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/recovery/fujairah`, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/recovery/umm-al-quwain`, lastModified: '2026-12-03', changeFrequency: 'weekly', priority: 0.7 },
  ]
}
