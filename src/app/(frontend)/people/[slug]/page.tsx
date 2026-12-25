import type { Metadata } from 'next'
import Link from 'next/link'
import { JsonLd } from '@/components/JsonLd'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import React, { cache } from 'react'

import { Globe, LinkIcon } from 'lucide-react'
import { SiFacebook, SiInstagram, SiX } from '@icons-pack/react-simple-icons'

import { Avatar } from '@/components/Avatar'
import { ArticleCard } from '@/components/Articles/ArticleCard'
import { IssueCard } from '@/components/Issues/IssueCard'
import { MultimediaCard } from '@/components/Multimedia/MultimediaCard'
import { getPersonTitle } from '@/utilities/credits'
import { getServerSideURL } from '@/utilities/getURL'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { mergeTwitter } from '@/utilities/mergeTwitter'
import { getPersonSchema } from '@/utilities/structuredData'

export const revalidate = 600

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })

  const people = await payload.find({
    collection: 'people',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  return people.docs.map(({ slug }) => ({ slug }))
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function PersonPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const url = `/people/${decodedSlug}`

  const person = await queryPersonBySlug({ slug: decodedSlug })

  if (!person) {
    const match = await queryPersonBySlugPrefix({ slugPrefix: decodedSlug })
    if (match) redirect(`/people/${match.slug}`)

    return <PayloadRedirects url={url} />
  }

  const payload = await getPayload({ config: configPromise })

  const creditedWorkQuery = {
    draft: false,
    overrideAccess: false,
    pagination: false,
    sort: '-publishedAt',
    where: { 'credits.person': { equals: person.id } },
  } as const

  const [articles, multimedia, issues] = await Promise.all([
    payload.find({ collection: 'articles', ...creditedWorkQuery }),
    payload.find({ collection: 'multimedia', ...creditedWorkQuery }),
    payload.find({ collection: 'issues', ...creditedWorkQuery }),
  ])

  const normalizeUrl = (url?: string | null) => {
    if (!url) return null

    return url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`
  }

  const links = [
    {
      href: normalizeUrl(person.socialLinks?.website),
      label: 'Website',
      icon: Globe,
    },
    {
      href: normalizeUrl(person.socialLinks?.facebook),
      label: 'Facebook',
      icon: SiFacebook,
    },
    {
      href: normalizeUrl(person.socialLinks?.x),
      label: 'X',
      icon: SiX,
    },
    {
      href: normalizeUrl(person.socialLinks?.instagram),
      label: 'Instagram',
      icon: SiInstagram,
    },
    {
      href: normalizeUrl(person.socialLinks?.linkedin),
      label: 'LinkedIn',
      icon: LinkIcon,
    },
  ].filter((link) => link.href)

  return (
    <div className="pt-12 pb-16">
      <JsonLd data={getPersonSchema(person)} />
      <PayloadRedirects disableNotFound url={url} />

      {/* Person profile */}
      <div className="mx-auto max-w-3xl px-4 md:px-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-6">
            <Avatar resource={person.avatar} className="h-32 w-32" size="128px" />
          </div>

          <h1 className="text-4xl font-bold">{person.name}</h1>

          <p className="mt-2 text-muted-foreground">{getPersonTitle(person)}</p>

          {person.bio && <p className="mt-6 max-w-2xl">{person.bio}</p>}

          {links.length > 0 && (
            <div className="mt-6 flex items-center justify-center gap-4">
              {links.map(({ href, label, icon: Icon }) => (
                <Link
                  key={label}
                  href={href!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Icon className="h-5 w-5" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {articles.docs.length > 0 && (
        <CreditedWork title="Articles">
          {articles.docs.map((article) => (
            <ArticleCard key={article.id} doc={article} relationTo="articles" />
          ))}
        </CreditedWork>
      )}

      {multimedia.docs.length > 0 && (
        <CreditedWork title="Multimedia">
          {multimedia.docs.map((item) => (
            <MultimediaCard key={item.id} doc={item} />
          ))}
        </CreditedWork>
      )}

      {issues.docs.length > 0 && (
        <CreditedWork title="Issues">
          {issues.docs.map((issue) => (
            <IssueCard key={issue.id} doc={issue} />
          ))}
        </CreditedWork>
      )}
    </div>
  )
}

const CreditedWork: React.FC<{ children: React.ReactNode; title: string }> = ({
  children,
  title,
}) => (
  <section className="mx-auto mt-16 max-w-7xl px-4 md:px-6">
    <div className="border-t pt-8">
      <h2 className="mb-6 text-xl font-semibold">{title}</h2>

      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 md:grid-cols-3 md:gap-8">
        {children}
      </div>
    </div>
  </section>
)

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)

  const person = await queryPersonBySlug({ slug: decodedSlug })

  if (!person) {
    return { title: 'Pagbutlak' }
  }

  const title = `${person.name} | Pagbutlak`
  const description = person.bio ?? undefined
  const avatarUrl =
    person.avatar && typeof person.avatar === 'object' && person.avatar.url
      ? `${getServerSideURL()}${person.avatar.url}`
      : undefined

  return {
    description,
    openGraph: mergeOpenGraph({
      description: description || '',
      images: avatarUrl ? [{ url: avatarUrl }] : undefined,
      title,
      url: `/people/${person.slug}`,
    }),
    title,
    twitter: mergeTwitter({
      description: description || '',
      images: avatarUrl ? [avatarUrl] : undefined,
      title,
    }),
  }
}

const queryPersonBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'people',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})

// Auto-completes partial slugs (e.g. "jane-" -> "jane-doe") when exactly one person matches.
const MIN_SLUG_PREFIX_LENGTH = 4

const queryPersonBySlugPrefix = cache(async ({ slugPrefix }: { slugPrefix: string }) => {
  if (slugPrefix.length < MIN_SLUG_PREFIX_LENGTH) return null

  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'people',
    draft,
    limit: 10,
    overrideAccess: draft,
    pagination: false,
    select: {
      slug: true,
    },
    where: {
      slug: {
        like: slugPrefix,
      },
    },
  })

  const matches = result.docs.filter((doc) => doc.slug?.startsWith(slugPrefix))
  return matches.length === 1 ? matches[0] : null
})
