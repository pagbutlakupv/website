import Link from 'next/link'
import React from 'react'

import { groupCreditsByRole } from '@/utilities/credits'
import type { Credits as CreditsData } from '@/utilities/credits'
import { cn } from '@/utilities/ui'

export const Credits: React.FC<{
  className?: string
  credits?: CreditsData
}> = ({ className, credits }) => {
  const creditGroups = groupCreditsByRole(credits)

  if (creditGroups.length === 0) return null

  return (
    <dl className={cn('space-y-1 text-sm', className)}>
      {creditGroups.map(({ label, people, role }) => (
        <div key={role} className="flex flex-wrap gap-x-2">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium">
            {people.map((person, index) => (
              <React.Fragment key={person.id}>
                {index > 0 && ', '}
                <Link href={`/people/${person.slug}`} className="hover:underline">
                  {person.name}
                </Link>
              </React.Fragment>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
