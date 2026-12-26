import type { ArticleSection } from '@/constants/articleSections'

import { CollectionArchive } from '@/components/CollectionArchive'
import { Pagination } from '@/components/Pagination'
import configPromise from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

export const SECTION_ARTICLE_LIMIT = 12

type Props = {
  section: ArticleSection
  sectionLabel: string
  basePath: string
  page?: number
}

export async function SectionArchive({ section, sectionLabel, basePath, page = 1 }: Props) {
  const payload = await getPayload({ config: configPromise })

  const articles = await payload.find({
    collection: 'articles',
    depth: 1,
    limit: SECTION_ARTICLE_LIMIT,
    page,
    overrideAccess: false,
    sort: '-publishedAt',
    where: {
      section: { equals: section },
      _status: { equals: 'published' },
    },
    select: {
      title: true,
      slug: true,
      categories: true,
      readingTimeMinutes: true,
      meta: true,
      heroImage: true,
      publishedAt: true,
      credits: true,
    },
  })

  if (page > 1 && page > articles.totalPages) notFound()

  return (
    <div className="pt-24 pb-24">
      <div className="container mb-16">
        <div className="prose dark:prose-invert max-w-none">
          <h1>{sectionLabel}</h1>
        </div>
      </div>

      <CollectionArchive articles={articles.docs} />

      <div className="container">
        {articles.totalPages > 1 && articles.page && (
          <Pagination page={articles.page} totalPages={articles.totalPages} basePath={basePath} />
        )}
      </div>
    </div>
  )
}
