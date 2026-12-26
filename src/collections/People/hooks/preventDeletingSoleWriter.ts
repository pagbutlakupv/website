import type { CollectionBeforeDeleteHook } from 'payload'

import { APIError } from 'payload'

// Deleting a person removes their credits, which could leave these articles without a byline
export const preventDeletingSoleWriter: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const deletedIds = new Set([String(id), ...((req.context.deletedPersonIds as string[]) ?? [])])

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
    const writerIds = (credits ?? [])
      .filter(({ person, role }) => role === 'writer' && person)
      .map(({ person }) => String(person))

    return writerIds.includes(String(id)) && writerIds.every((writerId) => deletedIds.has(writerId))
  })

  if (soleWriterArticles.length > 0) {
    const titles = soleWriterArticles.map(({ title }) => `"${title}"`).join(', ')

    throw new APIError(
      `Deleting this person would leave published articles without a writer: ${titles}. Credit another writer first, or mark this person as inactive instead.`,
      400,
      undefined,
      true,
    )
  }
}
