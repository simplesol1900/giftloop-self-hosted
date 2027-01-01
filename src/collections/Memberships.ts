import type {
  Access,
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  FieldAccess,
} from 'payload'
import { programmeToKobo } from '@/lib/naira'
import { getPackageProgress } from '@/lib/package-ladder'
import { canPayForEnrollment, enrollmentReference } from '@/lib/pending-upgrade'
import { openCycleReview } from '@/lib/open-cycle-review'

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

  if (req.user?.collection === 'users') {
    const [history, packages] = await Promise.all([
      req.payload.find({
        collection: 'memberships',
        overrideAccess: false,
        user: req.user,
        req,
        depth: 0,
        pagination: false,
        where: { member: { equals: req.user.id } },
      }),
      req.payload.find({
        collection: 'reward-packages',
        // Include inactive package records so existing paid tiers still count.
        overrideAccess: true,
        req,
        depth: 0,
        pagination: false,
      }),
    ])
    const progress = getPackageProgress(history.docs, packages.docs)
    if (progress.hasPending) throw new Error('Complete your pending enrollment first.')
    if (!progress.eligibleCodes.some((code) => code === selectedPackage.code.toLowerCase())) {
      throw new Error('Choose an eligible entry level or the next level in your progression.')
    }
    // The automatic and manual paths share the same unique enrollment reference.
    data.reference = enrollmentReference(req.user.id, selectedPackage.id)
  }
  data.amountDue = selectedPackage.entryAmount
  return data
}

const confirmMembershipPayment: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const paidNow = data.paymentStatus === 'paid' && originalDoc?.paymentStatus !== 'paid'
  if (!paidNow) {
    if (data.status === 'active' && (data.paymentStatus ?? originalDoc?.paymentStatus) !== 'paid') {
      throw new Error('Confirm payment before activating this enrollment.')
    }
    if (data.paymentStatus && data.paymentStatus !== 'paid' && (data.status ?? originalDoc?.status) === 'active') {
      throw new Error('An active enrollment must have a confirmed payment.')
    }
    return data
  }

  if (operation !== 'update' || originalDoc?.status !== 'pending' || originalDoc.paymentStatus === 'refunded') {
    throw new Error('Only a pending enrollment can be confirmed.')
  }

  if (req.user?.collection === 'admins' && !req.context.verifiedPaystackPayment) {
    if (originalDoc.paymentStatus === 'submitted' || originalDoc.paymentProvider === 'paystack') {
      throw new Error('Paystack checkouts must be confirmed by Paystack, not manually.')
    }
    if (!await canPayForEnrollment(req.payload, req.user, originalDoc, req)) {
      throw new Error('Staff must approve a qualifying cycle before confirming an upgrade payment.')
    }
    const provider = data.paymentProvider ?? originalDoc.paymentProvider
    const reference = (data.paymentReference ?? originalDoc.paymentReference)?.trim()
    const amount = data.settlementAmountMinor === undefined
      ? originalDoc.settlementAmountMinor
      : data.settlementAmountMinor
    if (provider !== 'manual' || !reference || !/^[A-Za-z0-9._/-]{4,100}$/.test(reference)) {
      throw new Error('Select Manual verification and enter the verified bank transfer reference.')
    }
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount !== programmeToKobo(originalDoc.amountDue)) {
      throw new Error('Enter the verified transfer amount in naira. It must match the full enrollment price.')
    }
    const used = await req.payload.find({
      collection: 'memberships',
      overrideAccess: false,
      user: req.user,
      req,
      depth: 0,
      limit: 1,
      where: { and: [{ paymentReference: { equals: reference } }, { id: { not_equals: originalDoc.id } }] },
    })
    if (used.totalDocs) throw new Error('This payment reference is already assigned to another enrollment.')
    data.paymentReference = reference
  } else if (!req.context.verifiedPaystackPayment || originalDoc.paymentProvider !== 'paystack') {
    throw new Error('Payment must be verified before confirmation.')
  }

  data.status = 'active'
  data.paidAt = new Date().toISOString()
  return data
}

const activatePaidMember: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if (doc.paymentStatus !== 'paid' || previousDoc?.paymentStatus === 'paid') return doc
  await req.payload.update({
    collection: 'users',
    overrideAccess: true,
    req,
    id: typeof doc.member === 'object' ? doc.member.id : doc.member,
    data: { memberStatus: 'active' },
  })
  return doc
}

const openReviewFromEnrollment: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  await openCycleReview(req, doc, previousDoc)
  return doc
}

export const Memberships: CollectionConfig = {
  slug: 'memberships',
  admin: {
    group: 'Network',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'member', 'package', 'status', 'joinedAt'],
    description: 'After independently verifying a bank transfer, edit the pending enrollment: choose Manual verification, enter the bank reference and exact amount in naira, set Payment Status to Paid, and save. Paystack confirmations are automatic.',
  },
  access: {
    create: membersOrAdmins,
    delete: adminsOnly,
    read: ownMemberships,
    update: ownMemberships,
  },
  hooks: {
    beforeValidate: [prepareEnrollment],
    beforeChange: [confirmMembershipPayment],
    afterChange: [activatePaidMember, openReviewFromEnrollment],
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
      name: 'cycleReviewEvidence',
      label: 'Open a cycle for review',
      type: 'group',
      access: { read: adminFieldOnly, create: adminFieldOnly, update: adminFieldOnly },
      admin: {
        description: 'On a paid, active enrollment, select independently verified qualifying positions. Use distinct members with paid enrollments; do not reuse positions from past cycles. Saving a full set with a verification reference creates a pending cycle. Service fulfilment and final approval are reviewed in Cycle Events.',
      },
      fields: [
        { name: 'positions', label: 'Verified position enrollments', type: 'relationship', relationTo: 'memberships', hasMany: true,
          filterOptions: { paymentStatus: { equals: 'paid' }, status: { in: ['active', 'completed'] } } },
        { name: 'verificationReference', label: 'Position verification reference', type: 'text', maxLength: 160 },
      ],
    },
    {
      name: 'amountDue',
      label: 'Amount due (programme units)',
      admin: { description: 'Each programme unit is ₦1,000. The member dashboard displays the Naira amount.' },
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
      label: 'Verified payment amount',
      admin: { components: { Field: '/components/admin/VerifiedPaymentAmount#VerifiedPaymentAmount' } },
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
