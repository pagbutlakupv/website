import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

const getPeopleSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const SITE_URL =
      process.env.NEXT_PUBLIC_SERVER_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      'https://example.com'

    const results = await payload.find({
      collection: 'people',
      overrideAccess: false,
      depth: 0,
      limit: 1000,
      pagination: false,
      select: {
        slug: true,
        updatedAt: true,
      },
    })

    const dateFallback = new Date().toISOString()

    const sitemap = results.docs
      ? results.docs
          .filter((person) => Boolean(person?.slug))
          .map((person) => ({
            loc: `${SITE_URL}/people/${person?.slug}`,
            lastmod: person.updatedAt || dateFallback,
          }))
      : []

    return sitemap
  },
  ['people-sitemap'],
  {
    tags: ['people-sitemap'],
    revalidate: 600,
  },
)

export async function GET() {
  const sitemap = await getPeopleSitemap()

  return getServerSideSitemap(sitemap)
}
