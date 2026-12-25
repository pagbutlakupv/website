import type { CollectionBeforeDeleteHook } from 'payload'

import { APIError } from 'payload'

// Deleting a person empties their credits, which would leave these articles without a byline
export const preventDeletingSoleWriter: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { docs: creditedArticles } = await req.payload.find({
    collection: 'articles',
    depth: 0,
    pagination: false,
    req,
    select: { credits: true, title: true },
    where: {
      _status: { equals: 'published' },
      'credits.person': { equals: id },
    },
  })

  const soleWriterArticles = creditedArticles.filter(({ credits }) => {
    const writerIds = credits
      .filter(({ person, role }) => role === 'writer' && person)
      .map(({ person }) => person)

    return writerIds.length > 0 && writerIds.every((writerId) => String(writerId) === String(id))
  })

  if (soleWriterArticles.length > 0) {
    const titles = soleWriterArticles.map(({ title }) => `"${title}"`).join(', ')

    throw new APIError(
      `This person is the only writer of published articles: ${titles}. Credit another writer first, or mark this person as inactive instead.`,
      400,
      undefined,
      true,
    )
  }
}
