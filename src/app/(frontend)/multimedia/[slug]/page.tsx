import type { Metadata } from 'next'

import { Link as LinkIcon } from 'lucide-react'
import { CategoryBadge } from '@/components/Categories/CategoryBadge'
import { Credits } from '@/components/Credits'
import { JsonLd } from '@/components/JsonLd'
import { MultimediaEmbedTabs } from '@/components/Multimedia/MultimediaEmbedTabs'
import { RelatedMultimedia } from '@/components/Multimedia/RelatedMultimedia'
import { MULTIMEDIA_PLATFORM_ICONS } from '@/components/Multimedia/platformIcons'
import { formatHumanDate } from '@/utilities/formatHumanDate'
import { getMediaUrl } from '@/utilities/getMediaUrl'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { mergeTwitter } from '@/utilities/mergeTwitter'
import { getVideoObjectSchema } from '@/utilities/structuredData'
import { getPlatformFromUrl } from '@/utilities/multimediaEmbed'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import React, { cache } from 'react'

export const revalidate = 600

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const multimedia = await payload.find({
    collection: 'multimedia',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })
  return multimedia.docs.map(({ slug }) => ({ slug }))
}

export default async function MultimediaPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const item = await queryMultimediaBySlug({ slug: decodedSlug })

  if (!item) {
    notFound()
  }

  return (
    <article className="pt-12 pb-16">
      <JsonLd data={getVideoObjectSchema(item)} />
      <div className="max-w-[56rem] mx-auto px-4 md:px-6 lg:grid lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-8 lg:items-start">
        <MultimediaEmbedTabs
          className="mx-auto lg:sticky"
          links={item.links ?? []}
          title={item.title}
        />

        <div className="mt-6 lg:mt-0">
          {item.categories && item.categories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {item.categories.map((category) => {
                if (typeof category !== 'object' || category === null) return null

                return <CategoryBadge key={category.id} category={category} />
              })}
            </div>
          )}

          <div className="prose dark:prose-invert max-w-none mb-4">
            <h1>{item.title}</h1>
          </div>

          {item.links && item.links.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 mb-6">
              {item.links.map((linkItem, index) => {
                const platform = getPlatformFromUrl(linkItem.url)
                const Icon = platform ? MULTIMEDIA_PLATFORM_ICONS[platform] : LinkIcon
                return (
                  <a
                    className="text-muted-foreground transition-colors hover:text-foreground"
                    href={linkItem.url}
                    key={index}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <Icon className="size-5" title={platform ?? 'Link'} />
                  </a>
                )
              })}
            </div>
          )}

          {item.publishedAt && (
            <div className="text-sm text-muted-foreground mb-6">
              {formatHumanDate(item.publishedAt)}
            </div>
          )}

          {item.caption && (
            <div className="prose dark:prose-invert max-w-none">
              <p>{item.caption}</p>
            </div>
          )}

          <Credits className="mt-6" credits={item.credits} />
        </div>
      </div>

      {item.relatedMultimedia && item.relatedMultimedia.length > 0 && (
        <div className="mx-4 md:mx-8 lg:mx-12 my-16 py-8 border-t border-border">
          <h2 className="text-lg font-semibold mb-4">Related Multimedia</h2>
          <RelatedMultimedia
            docs={item.relatedMultimedia.filter((doc) => typeof doc === 'object')}
          />
        </div>
      )}
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const item = await queryMultimediaBySlug({ slug: decodedSlug })

  if (!item) {
    return { title: 'Multimedia | Pagbutlak' }
  }

  const title = `${item.title} | Pagbutlak`
  const description = item.caption ?? undefined
  const thumbnailUrl =
    item.thumbnail && typeof item.thumbnail === 'object' && item.thumbnail.url
      ? getMediaUrl(item.thumbnail.url)
      : item.autoThumbnailUrl
        ? getMediaUrl(item.autoThumbnailUrl)
        : undefined

  return {
    description,
    openGraph: mergeOpenGraph({
      description: description || '',
      images: thumbnailUrl ? [{ url: thumbnailUrl }] : undefined,
      title,
      url: `/multimedia/${item.slug}`,
    }),
    title,
    twitter: mergeTwitter({
      description: description || '',
      images: thumbnailUrl ? [thumbnailUrl] : undefined,
      title,
    }),
  }
}

const queryMultimediaBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'multimedia',
    depth: 2,
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    select: {
      title: true,
      slug: true,
      links: true,
      caption: true,
      publishedAt: true,
      relatedMultimedia: true,
      thumbnail: true,
      autoThumbnailUrl: true,
      categories: true,
      credits: true,
    },
    where: {
      slug: {
        equals: slug,
      },
    },
  })
  return result.docs?.[0] || null
})
