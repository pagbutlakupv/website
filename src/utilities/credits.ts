import type { Person } from '@/payload-types'

import { AFFILIATIONS, CREDIT_ROLES, STAFF_POSITIONS } from '@/constants/people'
import type { CreditRole } from '@/constants/people'

export type Credits =
  | {
      person?: number | Person | null
      role?: CreditRole | null
    }[]
  | null

/**
 * Lists the populated people credited with a role, without duplicates.
 * Skips people that are unpopulated or have since been deleted.
 */
export const getPeopleByRole = ({
  credits,
  role,
}: {
  credits?: Credits
  role: CreditRole
}): Person[] => {
  const peopleById = new Map<number, Person>()

  credits?.forEach((credit) => {
    if (credit.role === role && credit.person && typeof credit.person === 'object') {
      peopleById.set(credit.person.id, credit.person)
    }
  })

  return [...peopleById.values()]
}

/** Groups credited people by role, in the order of `CREDIT_ROLES`. */
export const groupCreditsByRole = (credits?: Credits) =>
  CREDIT_ROLES.map(({ label, value }) => ({
    label,
    role: value,
    people: getPeopleByRole({ credits, role: value }),
  })).filter(({ people }) => people.length > 0)

/**
 * Formats the credited writers into a byline.
 * @example 'Alice', 'Alice and Bob', 'Alice, Bob and Carol'
 */
export const formatByline = (credits?: Credits): string => {
  const names = getPeopleByRole({ credits, role: 'writer' })
    .map(({ name }) => name)
    .filter(Boolean)

  if (names.length <= 1) return names[0] ?? ''

  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** Describes a person by their staff position, or as a contributor and their organization. */
export const getPersonTitle = ({
  affiliation,
  organization,
  position,
}: Partial<Pick<Person, 'affiliation' | 'organization' | 'position'>>): string | undefined => {
  if (affiliation === 'contributor') {
    return organization ? `Contributor, ${organization}` : 'Contributor'
  }

  return (
    STAFF_POSITIONS.find(({ value }) => value === position)?.label ??
    AFFILIATIONS.find(({ value }) => value === affiliation)?.label
  )
}
