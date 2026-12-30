import type { Access, CollectionBeforeValidateHook, CollectionConfig, Where } from 'payload'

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

const canReadMember: Access = ({ req }): boolean | Where => {
  if (req.user?.collection === 'admins') return true
  if (!isAppUser(req.user)) return false
  const scope = req.context.memberGenealogy
  if (scope && typeof scope === 'object' && 'viewer' in scope && scope.viewer === req.user.id) {
    if ('parents' in scope && Array.isArray(scope.parents)) return { sponsor: { in: scope.parents } }
    if ('sponsor' in scope && (typeof scope.sponsor === 'string' || typeof scope.sponsor === 'number')) {
      return { id: { equals: scope.sponsor } }
    }
  }
  return { id: { equals: req.user.id } }
}

const prepareMember: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation === 'create' && data && !data.referralCode) {
    data.referralCode = crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()
  }

  const signupReferralCode = req.context.signupReferralCode
  if (operation === 'create' && data && typeof signupReferralCode === 'string') {
    const { docs } = await req.payload.find({
      collection: 'users',
      overrideAccess: true,
      req,
      depth: 0,
      limit: 1,
      where: {
        and: [
          { referralCode: { equals: signupReferralCode.trim().toUpperCase() } },
          { memberStatus: { equals: 'active' } },
        ],
      },
    })

    if (!docs[0]) {
      throw new Error('The referral code is invalid or the sponsor is not active.')
    }
    data.sponsor = docs[0].id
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
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'memberStatus', 'referralCode', 'sponsor', 'createdAt'],
    listSearchableFields: ['name', 'email', 'referralCode'],
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 2 * 60 * 60,
  },
  access: {
    create: () => true,
    delete: () => false,
    read: canReadMember,
    update: isSelf,
  },
  hooks: {
    beforeValidate: [prepareMember],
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
      access: {
        create: () => false,
        update: () => false,
      },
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
    {
      name: 'memberProfile',
      type: 'ui',
      admin: {
        components: { Field: '/components/admin/MemberProfile#AdminMemberProfile' },
      },
    },
  ],
  timestamps: true,
}
