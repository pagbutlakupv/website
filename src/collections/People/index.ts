import type { CollectionConfig, SelectFieldSingleValidation } from 'payload'
import { slugField } from 'payload'
import { select } from 'payload/shared'

import { isAdminOrEditor } from '@/access/isAdminOrEditor'
import { AFFILIATIONS, SPECIALIZATIONS, STAFF_POSITIONS } from '@/constants/people'
import { preventDeletingSoleWriter } from './hooks/preventDeletingSoleWriter'
import { removeCredits } from './hooks/removeCredits'
import { revalidateDelete, revalidatePerson } from './hooks/revalidatePerson'
import { trackDeletedPeople } from './hooks/trackDeletedPeople'

export const People: CollectionConfig<'people'> = {
  slug: 'people',

  labels: {
    plural: 'People',
    singular: 'Person',
  },

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'affiliation', 'position', 'isActive', 'updatedAt'],
  },

  access: {
    create: isAdminOrEditor,
    delete: isAdminOrEditor,
    read: () => true,
    update: isAdminOrEditor,
  },

  defaultPopulate: {
    name: true,
    slug: true,
    affiliation: true,
    position: true,
    organization: true,
    bio: true,
    avatar: true,
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'affiliation',
      type: 'select',
      admin: {
        description: 'Contributors are people from outside the publication.',
      },
      defaultValue: 'staff',
      options: [...AFFILIATIONS],
      required: true,
    },
    {
      name: 'position',
      type: 'select',
      admin: {
        condition: (_data, siblingData) => siblingData?.affiliation === 'staff',
        description: 'Required for staff. Determines their group on the staff page.',
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) => (siblingData.affiliation === 'staff' ? value : null),
        ],
      },
      options: [...STAFF_POSITIONS],
      validate: ((value, options) => {
        const { affiliation } = options.siblingData as { affiliation?: string }

        return select(value, { ...options, required: affiliation === 'staff' })
      }) as SelectFieldSingleValidation,
    },
    {
      name: 'organization',
      type: 'text',
      admin: {
        condition: (_data, siblingData) => siblingData?.affiliation === 'contributor',
        description: 'The outside organization they belong to, if any.',
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) => (siblingData.affiliation === 'contributor' ? value : null),
        ],
      },
    },
    {
      name: 'specializations',
      type: 'select',
      hasMany: true,
      options: [...SPECIALIZATIONS],
    },
    {
      name: 'isActive',
      label: 'Active',
      type: 'checkbox',
      admin: {
        description: 'Inactive staff are hidden from the staff page but keep their profile.',
        position: 'sidebar',
      },
      defaultValue: true,
    },
    {
      name: 'bio',
      type: 'textarea',
    },
    {
      name: 'avatar',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'socialLinks',
      type: 'group',
      fields: [
        {
          name: 'website',
          type: 'text',
        },
        {
          name: 'facebook',
          type: 'text',
        },
        {
          name: 'x',
          label: 'X (Twitter)',
          type: 'text',
        },
        {
          name: 'instagram',
          type: 'text',
        },
        {
          name: 'linkedin',
          type: 'text',
        },
      ],
    },
    slugField(),
  ],

  hooks: {
    afterChange: [revalidatePerson],
    afterDelete: [revalidateDelete],
    beforeDelete: [preventDeletingSoleWriter, removeCredits],
    beforeOperation: [trackDeletedPeople],
  },
}
