import type { ArrayField } from 'payload'

import { CREDIT_ROLES } from '@/constants/people'

type CreditsOptions = {
  description?: string
  /** Disable where credits are copied from another collection, so deleting a person isn't blocked. */
  isPersonRequired?: boolean
}

export const credits = ({
  description = 'People who worked on this.',
  isPersonRequired = true,
}: CreditsOptions = {}): ArrayField => ({
  name: 'credits',
  type: 'array',
  admin: {
    description,
    position: 'sidebar',
  },
  fields: [
    {
      name: 'person',
      type: 'relationship',
      relationTo: 'people',
      required: isPersonRequired,
    },
    {
      name: 'role',
      type: 'select',
      options: [...CREDIT_ROLES],
      required: true,
    },
  ],
  labels: {
    plural: 'Credits',
    singular: 'Credit',
  },
})
