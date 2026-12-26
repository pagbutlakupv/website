import type { Article, Footer, Issue, Media, Multimedia, Page, Person } from '@/payload-types'

import { getPersonTitle, getPeopleByRole, groupCreditsByRole } from './credits'
import type { Credits } from './credits'
import { getMediaUrl } from './getMediaUrl'
import { getServerSideURL } from './getURL'

const SITE_NAME = 'Pagbutlak'

const absoluteUrl = (path: string) => new URL(path, getServerSideURL()).toString()

const absoluteMediaUrl = (media?: Media | number | null): string | undefined => {
  if (!media || typeof media !== 'object' || !media.url) return undefined
  return absoluteUrl(getMediaUrl(media.url))
}

const getPersonNode = ({ name, slug }: Person) => ({
  '@type': 'Person',
  name,
  url: absoluteUrl(`/people/${slug}`),
})

const getContributorNodes = (credits?: Credits) => {
  const people = groupCreditsByRole(credits).flatMap((group) => group.people)
  const uniquePeople = [...new Map(people.map((person) => [person.id, person])).values()]

  return uniquePeople.length > 0 ? { contributor: uniquePeople.map(getPersonNode) } : {}
}

export const getOrganizationSchema = (footer?: Footer | null) => {
  const sameAs = [
    footer?.socialLinks?.facebook,
    footer?.socialLinks?.x,
    footer?.socialLinks?.instagram,
    footer?.socialLinks?.youtube,
  ].filter((url): url is string => Boolean(url))

  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: getServerSideURL(),
    logo: absoluteUrl('/og.webp'),
    ...(footer?.description ? { description: footer.description } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }
}

export const getWebSiteSchema = () => {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: getServerSideURL(),
    potentialAction: {
      '@type': 'SearchAction',
      target: `${absoluteUrl('/search')}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export const getArticleSchema = (article: Partial<Article>) => {
  const imageUrl = absoluteMediaUrl(article.heroImage)
  const writers = getPeopleByRole({ credits: article.credits, role: 'writer' })

  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    ...(imageUrl ? { image: [imageUrl] } : {}),
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    dateModified: article.updatedAt || article.publishedAt,
    ...(article.meta?.description ? { description: article.meta.description } : {}),
    author:
      writers.length > 0
        ? writers.map(getPersonNode)
        : { '@type': 'Organization', name: SITE_NAME, url: getServerSideURL() },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/og.webp'),
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': absoluteUrl(`/articles/${article.slug}`),
    },
  }
}

export const getPageSchema = (page: Partial<Page>) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    url: absoluteUrl(`/${Array.isArray(page.slug) ? page.slug.join('/') : (page.slug ?? '')}`),
    ...(page.meta?.description ? { description: page.meta.description } : {}),
  }
}

export const getPersonSchema = (person: Partial<Person>) => {
  const imageUrl = absoluteMediaUrl(person.avatar)
  const jobTitle = person.affiliation === 'staff' ? getPersonTitle(person) : undefined

  const sameAs = [
    person.socialLinks?.website,
    person.socialLinks?.facebook,
    person.socialLinks?.x,
    person.socialLinks?.instagram,
    person.socialLinks?.linkedin,
  ].filter((url): url is string => Boolean(url))

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    ...(jobTitle ? { jobTitle } : {}),
    ...(person.bio ? { description: person.bio } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
    url: absoluteUrl(`/people/${person.slug}`),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }
}

export const getIssueSchema = (issue: Partial<Issue>) => {
  const coverImageUrl = absoluteMediaUrl(issue.coverImage)
  const pdfUrl = absoluteMediaUrl(issue.pdf)

  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: issue.title,
    ...(issue.description ? { description: issue.description } : {}),
    ...(coverImageUrl ? { image: coverImageUrl } : {}),
    ...(issue.publishedAt ? { datePublished: issue.publishedAt } : {}),
    ...getContributorNodes(issue.credits),
    isPartOf: {
      '@type': 'Periodical',
      name: SITE_NAME,
    },
    ...(pdfUrl
      ? {
          associatedMedia: {
            '@type': 'MediaObject',
            contentUrl: pdfUrl,
            encodingFormat: 'application/pdf',
          },
        }
      : {}),
    url: absoluteUrl(`/issues/${issue.volume}/${issue.issueNumber}`),
  }
}

export const getVideoObjectSchema = (item: Partial<Multimedia>) => {
  const thumbnailUrl =
    absoluteMediaUrl(item.thumbnail) ||
    (item.autoThumbnailUrl ? absoluteUrl(item.autoThumbnailUrl) : undefined)
  const videoUrl = item.links?.[0]?.url

  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: item.title,
    ...(item.caption ? { description: item.caption } : { description: item.title }),
    ...(thumbnailUrl ? { thumbnailUrl: [thumbnailUrl] } : {}),
    ...(item.publishedAt ? { uploadDate: item.publishedAt } : {}),
    ...getContributorNodes(item.credits),
    ...(videoUrl ? { contentUrl: videoUrl, embedUrl: videoUrl } : {}),
  }
}
