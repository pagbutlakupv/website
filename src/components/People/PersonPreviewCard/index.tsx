'use client'

import { cn } from '@/utilities/ui'
import useClickableCard from '@/utilities/useClickableCard'
import Link from 'next/link'
import React from 'react'

import type { Person } from '@/payload-types'

import { Avatar } from '@/components/Avatar'
import { getPersonTitle } from '@/utilities/credits'

export type PersonPreviewData = Pick<
  Person,
  'slug' | 'name' | 'affiliation' | 'position' | 'organization' | 'bio' | 'avatar'
>

export const PersonPreviewCard: React.FC<{
  className?: string
  doc?: PersonPreviewData
}> = ({ className, doc }) => {
  const { card, link } = useClickableCard({})

  const { slug, name, bio, avatar } = doc || {}
  const personTitle = doc && getPersonTitle(doc)

  const href = `/people/${slug}`

  if (!doc) return null

  return (
    <article
      ref={card.ref}
      className={cn(
        'group flex w-full items-center gap-5 rounded-lg bg-card p-5 transition-colors duration-300 hover:cursor-pointer hover:bg-accent hover:text-accent-foreground',
        className,
      )}
    >
      {/* Avatar */}
      <Avatar resource={avatar} className="h-20 w-20 shrink-0" size="80px" />

      {/* Details */}
      <div className="min-w-0 flex-1">
        {name && (
          <h3 className="text-lg font-semibold">
            <Link href={href} ref={link.ref} className="hover:underline">
              {name}
            </Link>
          </h3>
        )}

        {personTitle && (
          <p className="text-sm font-medium text-muted-foreground transition-colors group-hover:text-accent-foreground/80">
            {personTitle}
          </p>
        )}

        {bio && (
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground transition-colors group-hover:text-accent-foreground/80">
            {bio}
          </p>
        )}
      </div>
    </article>
  )
}
