import { describe, expect, it } from 'vitest'

import type { Person } from '@/payload-types'

import { formatByline, getPersonTitle, groupCreditsByRole } from './credits'
import type { Credits } from './credits'

const alice = { id: 1, name: 'Alice' } as Person
const bob = { id: 2, name: 'Bob' } as Person
const carol = { id: 3, name: 'Carol' } as Person

const writers = (...people: (Person | number | null)[]) =>
  people.map((person) => ({ person, role: 'writer' })) as Credits

describe('formatByline', () => {
  it('returns an empty string without credits', () => {
    expect(formatByline(undefined)).toBe('')
    expect(formatByline([])).toBe('')
  })

  it('joins writer names', () => {
    expect(formatByline(writers(alice))).toBe('Alice')
    expect(formatByline(writers(alice, bob))).toBe('Alice and Bob')
    expect(formatByline(writers(alice, bob, carol))).toBe('Alice, Bob and Carol')
  })

  it('leaves out other roles, unpopulated people, and deleted people', () => {
    const credits = [...writers(alice, 2, null)!, { person: carol, role: 'photographer' as const }]

    expect(formatByline(credits)).toBe('Alice')
  })
})

describe('groupCreditsByRole', () => {
  it('orders groups by role and removes duplicate people within a role', () => {
    const groups = groupCreditsByRole([
      { person: bob, role: 'photographer' },
      { person: alice, role: 'writer' },
      { person: alice, role: 'photographer' },
      { person: bob, role: 'photographer' },
    ])

    expect(groups.map(({ label, people }) => [label, people.map(({ name }) => name)])).toEqual([
      ['Writer', ['Alice']],
      ['Photographer', ['Bob', 'Alice']],
    ])
  })
})

describe('getPersonTitle', () => {
  it('uses the position label for staff', () => {
    expect(getPersonTitle({ affiliation: 'staff', position: 'editor-in-chief' })).toBe(
      'Editor-in-Chief',
    )
  })

  it('includes the organization for contributors when there is one', () => {
    expect(getPersonTitle({ affiliation: 'contributor' })).toBe('Contributor')
    expect(getPersonTitle({ affiliation: 'contributor', organization: 'Org' })).toBe(
      'Contributor, Org',
    )
  })
})
