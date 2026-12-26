import type { Metadata } from 'next'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { PersonCard } from '@/components/People/PersonCard'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { mergeTwitter } from '@/utilities/mergeTwitter'

export const dynamic = 'force-static'
export const revalidate = 600

export default async function Page() {
  const payload = await getPayload({ config: configPromise })

  const people = await payload.find({
    collection: 'people',
    depth: 1,
    pagination: false,
    overrideAccess: false,
    sort: 'name',
    select: {
      name: true,
      slug: true,
      affiliation: true,
      position: true,
      organization: true,
      bio: true,
      avatar: true,
    },
  })

  return (
    <div className="pt-24 pb-24">
      <div className="container">
        <div className="prose dark:prose-invert max-w-none mb-12">
          <h1>People</h1>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {people.docs.map((person) => (
            <PersonCard key={person.id} doc={person} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function generateMetadata(): Metadata {
  const title = 'People | Pagbutlak'
  const description = 'Meet the staff and contributors behind Pagbutlak, UPV CAS.'

  return {
    description,
    openGraph: mergeOpenGraph({ description, title, url: '/people' }),
    title,
    twitter: mergeTwitter({ description, title }),
  }
}
