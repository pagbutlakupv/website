import type { ArrayField } from 'payload'

import { CREDIT_ROLES } from '@/constants/people'

type CreditsOptions = {
  /** Disable where credits are copied from another collection, so deleting a person isn't blocked. */
  isPersonRequired?: boolean
  isWriterRequired?: boolean
}

export const credits = ({
  isPersonRequired = true,
  isWriterRequired = false,
}: CreditsOptions = {}): ArrayField => ({
  name: 'credits',
  type: 'array',
  admin: {
    description: isWriterRequired
      ? 'People who worked on this. At least one writer is required.'
      : 'People who worked on this.',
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
  ...(isWriterRequired
    ? {
        required: true,
        validate: (value: unknown) => {
          const hasWriter =
            Array.isArray(value) &&
            value.some((credit: { role?: string } | null) => credit?.role === 'writer')

          return hasWriter || 'Credit at least one writer.'
        },
      }
    : {}),
})
