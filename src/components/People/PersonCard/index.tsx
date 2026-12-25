'use client'

import { cn } from '@/utilities/ui'
import useClickableCard from '@/utilities/useClickableCard'
import Link from 'next/link'
import React from 'react'

import type { Person } from '@/payload-types'

import { Avatar } from '@/components/Avatar'
import { getPersonTitle } from '@/utilities/credits'

export type CardPersonData = Pick<
  Person,
  'slug' | 'name' | 'affiliation' | 'position' | 'organization' | 'bio' | 'avatar'
>

export const PersonCard: React.FC<{
  className?: string
  doc?: CardPersonData
}> = ({ className, doc }) => {
  const { card, link } = useClickableCard({})

  const { slug, name, bio, avatar } = doc || {}
  const personTitle = doc && getPersonTitle(doc)

  const href = `/people/${slug}`

  return (
    <article
      ref={card.ref}
      className={cn(
        'group rounded-lg bg-card p-4 transition-colors duration-300 hover:cursor-pointer hover:bg-accent hover:text-accent-foreground',
        className,
      )}
    >
      {/* Avatar */}
      <div className="mb-4 flex justify-center">
        <Avatar
          resource={avatar}
          className="h-28 w-28"
          size="112px"
          imgClassName="transition-transform duration-300 group-hover:scale-110"
        />
      </div>

      <div className="text-center">
        {/* Name */}
        {name && (
          <div className="prose">
            <h3>
              <Link href={href} ref={link.ref} className="not-prose">
                {name}
              </Link>
            </h3>
          </div>
        )}

        {/* Position or affiliation */}
        {personTitle && (
          <p className="mt-1 text-sm font-medium text-muted-foreground">{personTitle}</p>
        )}

        {/* Bio */}
        {bio && <p className="mt-4 line-clamp-3 text-sm text-muted-foreground">{bio}</p>}
      </div>
    </article>
  )
}
