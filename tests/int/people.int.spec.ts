import { getPayload } from 'payload'
import type { Payload } from 'payload'
import config from '@/payload.config'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createTestPerson } from './helpers'

const context = { disableRevalidate: true }

const content = {
  root: {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [{ type: 'text', text: 'Body', version: 1 }],
        version: 1,
      },
    ],
    direction: null,
    format: '' as const,
    indent: 0,
    version: 1,
  },
}

let payload: Payload
let personId: number

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  personId = (await createTestPerson(payload, { name: 'Credited Person', slug: 'credited-person' }))
    .id
})

afterAll(async () => {
  await payload.delete({ collection: 'people', id: personId, context })
})

describe('People', () => {
  it('requires a position for staff', async () => {
    await expect(
      payload.create({
        collection: 'people',
        context,
        data: { name: 'No Position', affiliation: 'staff', slug: 'no-position' },
      }),
    ).rejects.toThrow(/Position/)
  })

  it('clears the position when staff become contributors', async () => {
    const person = await createTestPerson(payload, { name: 'Leaving', slug: 'leaving' })

    const contributor = await payload.update({
      collection: 'people',
      id: person.id,
      context,
      data: { affiliation: 'contributor', organization: 'Outside Org' },
    })

    expect(contributor.position).toBeNull()
    expect(contributor.organization).toBe('Outside Org')

    await payload.delete({ collection: 'people', id: person.id, context })
  })
})

describe('Credits', () => {
  it('requires at least one writer to publish an article', async () => {
    await expect(
      payload.create({
        collection: 'articles',
        context,
        data: {
          title: 'No Writer',
          slug: 'no-writer',
          section: 'news',
          content,
          credits: [{ person: personId, role: 'photographer' }],
          _status: 'published',
        },
      }),
    ).rejects.toThrow(/Credits/)
  })

  it('finds articles by any credited person and syncs credits to search', async () => {
    const photographer = await createTestPerson(payload, { name: 'Photog', slug: 'photog' })
    const article = await payload.create({
      collection: 'articles',
      context,
      data: {
        title: 'Credited Article',
        slug: 'credited-article',
        section: 'news',
        content,
        credits: [
          { person: personId, role: 'writer' },
          { person: photographer.id, role: 'photographer' },
        ],
        _status: 'published',
      },
    })

    const where = { 'credits.person': { equals: photographer.id } }
    const articles = await payload.find({ collection: 'articles', where })
    const searchDocs = await payload.find({ collection: 'search', depth: 0, where })

    expect(articles.docs.map(({ id }) => id)).toEqual([article.id])
    expect(searchDocs.docs[0]?.credits?.map(({ person, role }) => [person, role])).toEqual([
      [personId, 'writer'],
      [photographer.id, 'photographer'],
    ])

    // Deleting a credited person must not be blocked by the credits that point to them
    await payload.delete({ collection: 'people', id: photographer.id, context })
    expect((await payload.find({ collection: 'articles', where })).docs).toEqual([])
    expect((await payload.find({ collection: 'search', where })).docs).toEqual([])

    await payload.delete({ collection: 'articles', id: article.id, context })
  })

  it('blocks deleting the only writer of a published article', async () => {
    const soleWriter = await createTestPerson(payload, { name: 'Sole', slug: 'sole-writer' })
    const article = await payload.create({
      collection: 'articles',
      context,
      data: {
        title: 'Sole Writer Article',
        slug: 'sole-writer-article',
        section: 'news',
        content,
        credits: [{ person: soleWriter.id, role: 'writer' }],
        _status: 'published',
      },
    })
    const deleteSoleWriter = () =>
      payload.delete({ collection: 'people', id: soleWriter.id, context })

    await expect(deleteSoleWriter()).rejects.toThrow(/Sole Writer Article/)

    await payload.update({
      collection: 'articles',
      id: article.id,
      context,
      data: {
        credits: [
          { person: soleWriter.id, role: 'writer' },
          { person: personId, role: 'writer' },
        ],
      },
    })

    await expect(deleteSoleWriter()).resolves.toMatchObject({ id: soleWriter.id })

    await payload.delete({ collection: 'articles', id: article.id, context })
  })
})
