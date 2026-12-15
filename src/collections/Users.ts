import type { Access, CollectionBeforeValidateHook, CollectionConfig } from 'payload'

const isAppUser = (user: unknown): user is { collection: 'users'; id: string | number } =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'collection' in user &&
      user.collection === 'users' &&
      'id' in user,
  )

const isSelf: Access = ({ req }) => {
  if (!isAppUser(req.user)) return false
  return { id: { equals: req.user.id } }
}

const assignReferralCode: CollectionBeforeValidateHook = ({ data, operation }) => {
  if (operation === 'create' && data && !data.referralCode) {
    data.referralCode = crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()
  }
  return data
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Member',
    plural: 'Members',
  },
  admin: {
    group: 'Network',
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'referralCode', 'memberStatus', 'createdAt'],
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 2 * 60 * 60,
  },
  access: {
    create: () => true,
    delete: () => false,
    read: isSelf,
    update: isSelf,
  },
  hooks: {
    beforeValidate: [assignReferralCode],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'referralCode',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'sponsor',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      admin: {
        description: 'The member who introduced this account.',
      },
    },
    {
      name: 'memberStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending review', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Suspended', value: 'suspended' },
      ],
      saveToJWT: true,
      access: {
        create: () => false,
        update: () => false,
      },
      admin: {
        position: 'sidebar',
      },
    },
  ],
  timestamps: true,
}
