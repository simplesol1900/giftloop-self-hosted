import type { Access, CollectionConfig } from 'payload'

const ownMemberships: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (req.user?.collection !== 'users') return false
  return { member: { equals: req.user.id } }
}

const adminsOnly: Access = ({ req }) => req.user?.collection === 'admins'

export const Memberships: CollectionConfig = {
  slug: 'memberships',
  admin: {
    group: 'Network',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'member', 'package', 'status', 'joinedAt'],
  },
  access: {
    create: adminsOnly,
    delete: adminsOnly,
    read: ownMemberships,
    update: adminsOnly,
  },
  fields: [
    {
      name: 'reference',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'member',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'package',
      type: 'relationship',
      relationTo: 'reward-packages',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Completed', value: 'completed' },
        { label: 'Paused', value: 'paused' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'joinedAt',
      type: 'date',
      required: true,
    },
    {
      name: 'completedCycles',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
    },
  ],
  timestamps: true,
}
