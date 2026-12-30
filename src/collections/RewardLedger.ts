import type { Access, CollectionConfig } from 'payload'

const ownLedger: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (req.user?.collection !== 'users') return false
  return { member: { equals: req.user.id } }
}

const adminsOnly: Access = ({ req }) => req.user?.collection === 'admins'

export const RewardLedger: CollectionConfig = {
  slug: 'reward-ledger',
  labels: {
    singular: 'Ledger entry',
    plural: 'Reward ledger',
  },
  admin: {
    group: 'Reward programme',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'member', 'type', 'amount', 'status', 'createdAt'],
    description: 'This list shows recorded allocations only. For approved cycles, cashback is credited only when staff document a separate company budget reservation and queue a pending payout.',
  },
  access: {
    create: adminsOnly,
    delete: () => false,
    read: ownLedger,
    update: () => false,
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
      name: 'membership',
      type: 'relationship',
      relationTo: 'memberships',
      required: true,
    },
    {
      name: 'sourceMember',
      type: 'relationship',
      relationTo: 'users',
    },
    {
      name: 'cycleEvent',
      type: 'relationship',
      relationTo: 'cycle-events',
      index: true,
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Cycle reward', value: 'cycle-reward' },
        { label: 'Cashback allocation', value: 'cashback' },
        { label: 'Rejoin allocation', value: 'rejoin' },
        { label: 'Maintenance allocation', value: 'maintenance' },
        { label: 'Upgrade allocation', value: 'upgrade' },
        { label: 'Adjustment', value: 'adjustment' },
      ],
    },
    {
      name: 'amount',
      label: 'Stored ledger amount',
      type: 'number',
      required: true,
      admin: {
        description: 'For company-funded cycle cashback, 1 programme unit represents ₦1,000. Historical entries are unchanged.',
      },
    },
    {
      name: 'level',
      type: 'number',
      min: 1,
      max: 10,
      admin: {
        description: 'Referral depth that generated this entry, when applicable.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending review', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Reversed', value: 'reversed' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'note',
      type: 'textarea',
    },
  ],
  timestamps: true,
}
