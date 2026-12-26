import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Person } from '@/payload-types'

const BYLINE_LISTING_PATHS = ['/', '/articles', '/news', '/features', '/opinion', '/kultura']

// Dynamic routes only match by their file path, so they need the route group
const revalidatePeoplePages = () => {
  revalidatePath('/people')
  revalidatePath('/(frontend)/people/[slug]', 'page')
  revalidatePath('/staff')
  revalidateTag('people-sitemap', { expire: 0 })

  // Detail pages show the names of credited people
  revalidatePath('/(frontend)/articles/[slug]', 'page')
  revalidatePath('/(frontend)/multimedia/[slug]', 'page')
  revalidatePath('/(frontend)/issues/[volume]/[issueNumber]', 'page')

  // Listings show bylines on article cards
  BYLINE_LISTING_PATHS.forEach((path) => revalidatePath(path))
  revalidatePath('/(frontend)/articles/page/[pageNumber]', 'page')
  revalidatePath('/(frontend)/categories/[slug]', 'page')
  revalidatePath('/(frontend)/categories/[slug]/page/[pageNumber]', 'page')
  revalidatePath('/(frontend)/[slug]', 'page')
}

export const revalidatePerson: CollectionAfterChangeHook<Person> = ({
  doc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    payload.logger.info(`Revalidating person: ${doc.slug}`)
    revalidatePeoplePages()
  }

  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Person> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    revalidatePeoplePages()
  }

  return doc
}
