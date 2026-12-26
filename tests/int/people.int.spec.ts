import { getPayload } from 'payload'
import type { Payload } from 'payload'
import config from '@/payload.config'
import type { Article } from '@/payload-types'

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
  it('publishes articles without a writer', async () => {
    const createArticle = (slug: string, credits?: Article['credits']) =>
      payload.create({
        collection: 'articles',
        context,
        data: { title: slug, slug, section: 'news', content, credits, _status: 'published' },
      })

    const articles = await Promise.all([
      createArticle('no-credits'),
      createArticle('no-writer', [{ person: personId, role: 'photographer' }]),
    ])

    expect(articles.map(({ _status }) => _status)).toEqual(['published', 'published'])

    // An article without a writer must not block deleting the other people it credits
    const photographer = await createTestPerson(payload, { name: 'Other', slug: 'other-photog' })
    await payload.update({
      collection: 'articles',
      id: articles[1].id,
      context,
      data: { credits: [{ person: photographer.id, role: 'photographer' }] },
    })
    await expect(
      payload.delete({ collection: 'people', id: photographer.id, context }),
    ).resolves.toMatchObject({ id: photographer.id })

    for (const { id } of articles) await payload.delete({ collection: 'articles', id, context })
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

    // The leftover credits must stay valid, so unrelated edits still save
    const edited = await payload.update({
      collection: 'articles',
      id: article.id,
      context,
      data: { title: 'Corrected', _status: 'published' },
      depth: 0,
    })
    expect(edited.title).toBe('Corrected')
    expect(edited.credits?.map(({ person, role }) => [person, role])).toEqual([
      [personId, 'writer'],
    ])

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

  it('blocks bulk deleting every writer of a published article', async () => {
    const [writerA, writerB, photographer] = await Promise.all(
      ['bulk-writer-a', 'bulk-writer-b', 'bulk-photographer'].map((slug) =>
        createTestPerson(payload, { name: slug, slug }),
      ),
    )
    const article = await payload.create({
      collection: 'articles',
      context,
      data: {
        title: 'Bulk Article',
        slug: 'bulk-article',
        section: 'news',
        content,
        credits: [
          { person: writerA.id, role: 'writer' },
          { person: writerB.id, role: 'writer' },
          { person: photographer.id, role: 'photographer' },
        ],
        _status: 'published',
      },
    })
    const bulkDelete = (ids: number[]) =>
      payload.delete({ collection: 'people', context, where: { id: { in: ids } } })
    const getCredits = async () => {
      const { credits } = await payload.findByID({
        collection: 'articles',
        id: article.id,
        depth: 0,
      })

      return credits?.map(({ person, role }) => [person, role])
    }

    const blocked = await bulkDelete([writerA.id, writerB.id, photographer.id])

    expect(blocked.docs.map(({ id }) => id)).toEqual([photographer.id])
    expect(blocked.errors.map(({ id }) => id).sort()).toEqual([writerA.id, writerB.id].sort())
    expect(await getCredits()).toEqual([
      [writerA.id, 'writer'],
      [writerB.id, 'writer'],
    ])

    const allowed = await bulkDelete([writerA.id])

    expect(allowed.errors).toEqual([])
    expect(await getCredits()).toEqual([[writerB.id, 'writer']])

    await payload.delete({ collection: 'articles', id: article.id, context })
    await payload.delete({ collection: 'people', id: writerB.id, context })
  })

  it('keeps draft changes unpublished when a credited person is deleted', async () => {
    const photographer = await createTestPerson(payload, { name: 'Draft', slug: 'draft-photog' })
    const article = await payload.create({
      collection: 'articles',
      context,
      data: {
        title: 'Published Title',
        slug: 'pending-draft',
        section: 'news',
        content,
        credits: [
          { person: personId, role: 'writer' },
          { person: photographer.id, role: 'photographer' },
        ],
        _status: 'published',
      },
    })
    const findArticle = (draft: boolean) =>
      payload.findByID({ collection: 'articles', id: article.id, depth: 0, draft })

    await payload.update({
      collection: 'articles',
      id: article.id,
      context,
      data: { title: 'Draft Title' },
      draft: true,
    })
    await payload.delete({ collection: 'people', id: photographer.id, context })

    const [published, draft] = await Promise.all([findArticle(false), findArticle(true)])

    expect(published.title).toBe('Published Title')
    expect(draft.title).toBe('Draft Title')
    expect(published.credits).toHaveLength(1)
    expect(draft.credits).toHaveLength(1)

    await payload.delete({ collection: 'articles', id: article.id, context })
  })
})
