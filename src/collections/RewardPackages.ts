import type { Access, CollectionConfig } from 'payload'

const isPayloadAdmin: Access = ({ req }) => req.user?.collection === 'admins'

const nairaComponents = {
  Field: '/components/admin/PackageNairaAmount#PackageNairaField',
  Cell: '/components/admin/PackageNairaAmount#PackageNairaCell',
}

export const createRewardPackages = (): CollectionConfig => ({
  slug: 'reward-packages',
  labels: {
    singular: 'Reward package',
    plural: 'Reward packages',
  },
  admin: {
    group: 'Reward programme',
    useAsTitle: 'name',
    defaultColumns: ['name', 'entryAmount', 'cycleReward', 'active'],
    description: 'Configures the package ladder displayed to prospective members.',
  },
  access: {
    create: isPayloadAdmin,
    delete: isPayloadAdmin,
    read: ({ req }) =>
      req.user?.collection === 'admins' ? true : { active: { equals: true } },
    update: isPayloadAdmin,
  },
  fields: [
    {
      name: '_order',
      type: 'text',
      index: true,
      admin: {
        hidden: true,
      },
    },
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'entryAmount',
      label: 'Entry amount (₦)',
      admin: { components: nairaComponents },
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'cycleSize',
      type: 'number',
      required: true,
      defaultValue: 10,
      min: 1,
      max: 100,
    },
    {
      name: 'cycleReward',
      label: 'Cycle reward (₦)',
      admin: { components: nairaComponents },
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'rejoinAmount',
      label: 'Rejoin allocation (₦)',
      admin: { components: nairaComponents },
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'maintenanceAmount',
      label: 'System maintenance allocation (₦)',
      admin: { components: nairaComponents },
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'cashbackAmount',
      label: 'Cashback allocation (₦)',
      admin: { components: nairaComponents },
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'upgradeAmount',
      label: 'Upgrade allocation (₦)',
      admin: { components: nairaComponents },
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'active',
      type: 'checkbox',
      required: true,
      defaultValue: true,
      admin: {
        position: 'sidebar',
      },
    },
  ],
  timestamps: true,
})
