import type { Metadata } from 'next/types'

import type { ArticleSection } from '@/constants/articleSections'

import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { mergeTwitter } from '@/utilities/mergeTwitter'
import configPromise from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { SECTION_ARTICLE_LIMIT, SectionArchive } from '.'

type Options = {
  section: ArticleSection
  sectionLabel: string
  basePath: string
}

type Args = {
  params: Promise<{
    pageNumber: string
  }>
}

/** Builds the exports of a section's `page/[pageNumber]` route. */
export const createPaginatedSectionPage = ({ section, sectionLabel, basePath }: Options) => {
  const Page = async ({ params }: Args) => {
    const page = Number((await params).pageNumber)

    if (!Number.isInteger(page) || page < 1) notFound()

    return (
      <SectionArchive
        section={section}
        sectionLabel={sectionLabel}
        basePath={basePath}
        page={page}
      />
    )
  }

  const generateMetadata = async ({ params }: Args): Promise<Metadata> => {
    const { pageNumber } = await params
    const title = `${sectionLabel} Page ${pageNumber} | Pagbutlak`
    const description = `Browse ${sectionLabel} articles from Pagbutlak, UPV CAS.`

    return {
      description,
      openGraph: mergeOpenGraph({ description, title, url: `${basePath}/page/${pageNumber}` }),
      title,
      twitter: mergeTwitter({ description, title }),
    }
  }

  const generateStaticParams = async () => {
    const payload = await getPayload({ config: configPromise })
    const { totalDocs } = await payload.count({
      collection: 'articles',
      overrideAccess: false,
      where: { section: { equals: section }, _status: { equals: 'published' } },
    })
    const totalPages = Math.ceil(totalDocs / SECTION_ARTICLE_LIMIT)

    return Array.from({ length: totalPages }, (_, index) => ({ pageNumber: String(index + 1) }))
  }

  return { Page, generateMetadata, generateStaticParams }
}
