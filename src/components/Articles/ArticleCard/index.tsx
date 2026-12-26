'use client'
import { cn } from '@/utilities/ui'
import useClickableCard from '@/utilities/useClickableCard'
import Link from 'next/link'
import React from 'react'

import { Media } from '@/components/Media'
import { Badge } from '../../ui/badge'
import { CardMeta } from '@/components/CardMeta'
import { formatByline } from '@/utilities/credits'
import { formatReadableDate } from '@/utilities/formatReadableDate'
import { formatReadingTime } from '@/utilities/readingTime'
import type { Article, Search } from '@/payload-types'

export type CardCategoryData = {
  id: string | number
  title: string
}

export type ArticleCardDoc = Pick<
  Article,
  | 'slug'
  | 'categories'
  | 'meta'
  | 'heroImage'
  | 'title'
  | 'credits'
  | 'publishedAt'
  | 'readingTimeMinutes'
>

export type SearchCardDoc = Pick<Search, 'slug' | 'categories' | 'meta' | 'title' | 'credits'> & {
  publishedAt?: string | null
  readingTimeMinutes?: number | null
}

export type CardDoc = ArticleCardDoc | SearchCardDoc

export const getCardImage = (doc?: CardDoc) => {
  if (!doc) return null

  return doc.meta?.image || ('heroImage' in doc ? doc.heroImage : null)
}

const normalizeCategories = (
  categories: Article['categories'] | Search['categories'],
): CardCategoryData[] => {
  const normalizedCategories: CardCategoryData[] = []

  categories?.forEach((category) => {
    if (!category || typeof category !== 'object' || !category.title) {
      return
    }

    if ('categoryID' in category) {
      normalizedCategories.push({
        id: category.categoryID || category.id || category.title,
        title: category.title,
      })
      return
    }

    normalizedCategories.push({
      id: category.id ?? category.title,
      title: category.title,
    })
  })

  return normalizedCategories
}

export const ArticleCard: React.FC<{
  alignItems?: 'center'
  className?: string
  doc?: CardDoc
  relationTo?: 'articles'
  showCategories?: boolean
  title?: string
}> = (props) => {
  const { card, link } = useClickableCard({})
  const { className, doc, relationTo, showCategories, title: titleFromProps } = props

  const { slug, meta, title, credits, publishedAt, readingTimeMinutes } = doc || {}

  const categories = doc ? normalizeCategories(doc.categories) : []
  const { description } = meta || {}
  const cardImage = getCardImage(doc)

  const titleToUse = titleFromProps || title
  const sanitizedDescription = description?.replace(/\s/g, ' ') // replace non-breaking space with white space
  const byline = formatByline(credits)
  const readingTimeLabel = formatReadingTime(readingTimeMinutes)
  const href = `/${relationTo}/${slug}`

  return (
    <article
      className={cn(
        'group p-4 rounded-lg overflow-hidden bg-card transition-colors duration-300 hover:bg-accent hover:text-accent-foreground hover:cursor-pointer',
        className,
      )}
      ref={card.ref}
    >
      {/* Card image */}
      {cardImage && typeof cardImage === 'object' && (
        <div className="mb-4 rounded-lg w-full aspect-[16/9] overflow-hidden">
          <Media
            resource={cardImage}
            size="33vw"
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
          />
        </div>
      )}
      <div>
        {/* Title */}
        {titleToUse && (
          <div className="prose">
            <h3 className="line-clamp-2">
              <Link className="not-prose" href={href} ref={link.ref}>
                {titleToUse}
              </Link>
            </h3>
          </div>
        )}

        {/* Categories */}
        {showCategories && categories && categories.length > 0 && (
          <div className="flex flex-wrap gap-1 text-sm my-2">
            {categories.map((category) => (
              <Badge key={category.id} variant="outline">
                {category.title}
              </Badge>
            ))}
          </div>
        )}

        <CardMeta
          className="text-xs text-muted-foreground my-2"
          items={[
            byline && <span className="font-medium">{byline}</span>,
            publishedAt && formatReadableDate(publishedAt),
            readingTimeLabel,
          ]}
        />

        {/* Description */}
        {sanitizedDescription && (
          <div className="line-clamp-3 mt-2">
            <p>{sanitizedDescription}</p>
          </div>
        )}
      </div>
    </article>
  )
}
