import type {
  Access,
  CollectionBeforeValidateHook,
  CollectionConfig,
  FieldAccess,
} from 'payload'

const ownMemberships: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (req.user?.collection !== 'users') return false
  return { member: { equals: req.user.id } }
}

const adminsOnly: Access = ({ req }) => req.user?.collection === 'admins'
const adminFieldOnly: FieldAccess = ({ req }) => req.user?.collection === 'admins'
const paymentFieldUpdate: FieldAccess = ({ req }) =>
  req.user?.collection === 'admins' ||
  (req.user?.collection === 'users' && Boolean(req.context.paystackPayment))
const membersOrAdmins: Access = ({ req }) =>
  req.user?.collection === 'users' || req.user?.collection === 'admins'

const prepareEnrollment: CollectionBeforeValidateHook = async ({ data, operation, originalDoc, req }) => {
  if (operation === 'update' && data && req.user?.collection === 'users') {
    const payment = req.context.paystackPayment
    if (
      payment &&
      typeof payment === 'object' &&
      'reference' in payment &&
      typeof payment.reference === 'string' &&
      'amountMinor' in payment &&
      typeof payment.amountMinor === 'number'
    ) {
      if (originalDoc?.paymentStatus === 'submitted' || originalDoc?.paymentStatus === 'paid') {
        throw new Error('This enrollment already has a checkout.')
      }
      data.paymentProvider = 'paystack'
      data.paymentReference = payment.reference
      data.paymentStatus = 'submitted'
      data.settlementAmountMinor = payment.amountMinor
    }
    return data
  }

  if (operation !== 'create' || !data) return data

  if (req.user?.collection === 'users') {
    data.member = req.user.id
    data.reference = `ENR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    data.status = 'pending'
    data.paymentStatus = 'pending'
    data.joinedAt = new Date().toISOString()
    data.completedCycles = 0
  }

  const packageID = typeof data.package === 'object' ? data.package?.id : data.package
  if (!packageID) throw new Error('Choose a valid reward package.')

  const selectedPackage = await req.payload.findByID({
    collection: 'reward-packages',
    id: packageID,
    overrideAccess: true,
    req,
    depth: 0,
  })
  if (!selectedPackage.active) throw new Error('This reward package is not currently available.')

  data.amountDue = selectedPackage.entryAmount
  return data
}

export const Memberships: CollectionConfig = {
  slug: 'memberships',
  admin: {
    group: 'Network',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'member', 'package', 'status', 'joinedAt'],
  },
  access: {
    create: membersOrAdmins,
    delete: adminsOnly,
    read: ownMemberships,
    update: ownMemberships,
  },
  hooks: {
    beforeValidate: [prepareEnrollment],
  },
  fields: [
    {
      name: 'reference',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: () => false,
      },
    },
    {
      name: 'member',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: () => false,
      },
    },
    {
      name: 'package',
      type: 'relationship',
      relationTo: 'reward-packages',
      required: true,
      access: {
        update: () => false,
      },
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
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: adminFieldOnly,
      },
    },
    {
      name: 'joinedAt',
      type: 'date',
      required: true,
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: () => false,
      },
    },
    {
      name: 'completedCycles',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: () => false,
      },
    },
    {
      name: 'amountDue',
      label: 'Amount due (USD)',
      type: 'number',
      required: true,
      min: 0,
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: () => false,
      },
    },
    {
      name: 'paymentStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending payment', value: 'pending' },
        { label: 'Payment submitted', value: 'submitted' },
        { label: 'Paid', value: 'paid' },
        { label: 'Failed', value: 'failed' },
        { label: 'Refunded', value: 'refunded' },
      ],
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: paymentFieldUpdate,
      },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'paymentProvider',
      type: 'select',
      options: [
        { label: 'Manual verification', value: 'manual' },
        { label: 'Paystack', value: 'paystack' },
        { label: 'Flutterwave', value: 'flutterwave' },
        { label: 'Stripe', value: 'stripe' },
      ],
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: paymentFieldUpdate,
      },
    },
    {
      name: 'paymentReference',
      type: 'text',
      index: true,
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: paymentFieldUpdate,
      },
    },
    {
      name: 'settlementAmountMinor',
      label: 'Paystack amount (kobo; pesewas for legacy GHS payments)',
      type: 'number',
      min: 0,
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: paymentFieldUpdate,
      },
    },
    {
      name: 'paidAt',
      type: 'date',
      access: {
        create: ({ req }) => req.user?.collection === 'admins',
        update: adminFieldOnly,
      },
      admin: {
        position: 'sidebar',
      },
    },
  ],
  timestamps: true,
}
