import type { Metadata } from 'next'
import { RelatedArticles } from '@/blocks/RelatedArticles/Component'
import { JsonLd } from '@/components/JsonLd'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import React, { cache } from 'react'
import RichText from '@/components/RichText'
import { ArticleHero } from '@/heros/ArticleHero'
import { generateMeta } from '@/utilities/generateMeta'
import { getArticleSchema } from '@/utilities/structuredData'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { Credits } from '@/components/Credits'
import { PersonPreviewCard } from '@/components/People/PersonPreviewCard'
import { getPeopleByRole, groupCreditsByRole } from '@/utilities/credits'

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const articles = await payload.find({
    collection: 'articles',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })
  const params = articles.docs.map(({ slug }) => {
    return { slug }
  })
  return params
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function ArticlePage({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const url = '/articles/' + decodedSlug
  const article = await queryArticleBySlug({ slug: decodedSlug })

  if (!article) {
    const match = await queryArticleBySlugPrefix({ slugPrefix: decodedSlug })
    if (match) redirect(`/articles/${match.slug}`)

    return <PayloadRedirects url={url} />
  }

  const writers = getPeopleByRole({ credits: article.credits, role: 'writer' })
  const hasCredits = groupCreditsByRole(article.credits).length > 0

  return (
    <article className="pt-12 pb-16">
      <PageClient />

      <JsonLd data={getArticleSchema(article)} />

      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      {/* Main content */}
      <div className="max-w-[48rem] mx-auto px-4 md:px-6">
        <ArticleHero article={article} />

        <RichText data={article.content} enableGutter={false} />

        {hasCredits && <hr className="my-12 border-border" />}

        {/* Writers */}
        {writers.length > 0 && (
          <div className="space-y-4">
            {writers.map((person) => (
              <PersonPreviewCard key={person.id} doc={person} />
            ))}
          </div>
        )}

        {/* Everyone else who worked on the article */}
        <Credits
          className="mt-6"
          credits={article.credits?.filter(({ role }) => role !== 'writer')}
        />
      </div>

      {/* Related articles */}
      {article.relatedArticles && article.relatedArticles.length > 0 && (
        <div className="mx-4 md:mx-8 lg:mx-12 my-16 py-8 border-t border-border">
          <h2 className="text-lg font-semibold mb-4">Related Articles</h2>
          <RelatedArticles
            docs={article.relatedArticles.filter(
              (relatedArticle) => typeof relatedArticle === 'object',
            )}
          />
        </div>
      )}
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const article = await queryArticleBySlug({ slug: decodedSlug })
  return generateMeta({ doc: article })
}

const queryArticleBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'articles',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    select: {
      title: true,
      slug: true,
      section: true,
      heroImage: true,
      content: true,
      relatedArticles: true,
      categories: true,
      meta: true,
      publishedAt: true,
      credits: true,
      readingTimeMinutes: true,
      updatedAt: true,
      createdAt: true,
    },
    where: {
      slug: {
        equals: slug,
      },
    },
  })
  return result.docs?.[0] || null
})

// Auto-completes partial slugs (e.g. "global-" -> "global-gaze") when exactly one article matches.
const MIN_SLUG_PREFIX_LENGTH = 4

const queryArticleBySlugPrefix = cache(async ({ slugPrefix }: { slugPrefix: string }) => {
  if (slugPrefix.length < MIN_SLUG_PREFIX_LENGTH) return null

  const { isEnabled: draft } = await draftMode()
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'articles',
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
