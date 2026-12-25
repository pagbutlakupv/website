import type { Metadata } from 'next'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { PersonCard } from '@/components/People/PersonCard'
import { STAFF_POSITIONS } from '@/constants/people'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { mergeTwitter } from '@/utilities/mergeTwitter'

export const dynamic = 'force-static'
export const revalidate = 600

export default async function Page() {
  const payload = await getPayload({ config: configPromise })

  const staff = await payload.find({
    collection: 'people',
    depth: 1,
    overrideAccess: false,
    pagination: false,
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
    where: {
      affiliation: { equals: 'staff' },
      isActive: { equals: true },
    },
  })

  const staffByPosition = STAFF_POSITIONS.map(({ label, value }) => ({
    label,
    position: value,
    people: staff.docs.filter(({ position }) => position === value),
  })).filter(({ people }) => people.length > 0)

  return (
    <div className="pt-24 pb-24">
      <div className="container">
        <div className="prose dark:prose-invert max-w-none mb-12">
          <h1>Staff</h1>
        </div>

        {staffByPosition.length === 0 && <p>No staff to show yet.</p>}

        <div className="space-y-12">
          {staffByPosition.map(({ label, people, position }) => (
            <section key={position} aria-labelledby={position}>
              <h2 id={position} className="mb-6 text-xl font-semibold">
                {label}
              </h2>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {people.map((person) => (
                  <PersonCard key={person.id} doc={person} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

export function generateMetadata(): Metadata {
  const title = 'Staff | Pagbutlak'
  const description = 'Meet the current staff of Pagbutlak, UPV CAS.'

  return {
    description,
    openGraph: mergeOpenGraph({ description, title, url: '/staff' }),
    title,
    twitter: mergeTwitter({ description, title }),
  }
}
