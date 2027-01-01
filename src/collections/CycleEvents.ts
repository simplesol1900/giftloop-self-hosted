import type {
  Access,
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
} from 'payload'
import { queueUpgradeForApprovedCycle } from '@/lib/pending-upgrade'
import { queueCycleCashback } from '@/lib/cycle-cashback'
import { positionID, validatePaidPositions } from '@/lib/open-cycle-review'

const adminsOnly: Access = ({ req }) => req.user?.collection === 'admins'
const relatedID = (value: string | number | { id: string | number }) =>
  typeof value === 'object' ? value.id : value

const validateCycle: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const status = data.status ?? originalDoc?.status ?? 'pending'
  const reviewedPositions = originalDoc?.reviewedPositions
  if (reviewedPositions?.length) {
    if (data.membership != null && String(relatedID(data.membership)) !== String(relatedID(originalDoc.membership))) {
      throw new Error('An automatically opened cycle cannot be reassigned.')
    }
    data.reference = originalDoc.reference
    data.cycleNumber = originalDoc.cycleNumber
    data.verifiedPositions = reviewedPositions.length
    data.reviewedPositions = reviewedPositions.map(positionID)
    data.positionVerificationReference = originalDoc.positionVerificationReference
  }
  if (originalDoc?.status === 'approved' && (reviewedPositions?.length || originalDoc.cashbackEvidence?.queuePayout === true)) {
    if (
      status !== 'approved' ||
      (data.membership != null && String(relatedID(data.membership)) !== String(relatedID(originalDoc.membership)))
    ) {
      throw new Error('An approved cycle with recorded position or funding evidence cannot be reopened or reassigned.')
    }
    return {
      ...data,
      reference: originalDoc.reference,
      membership: relatedID(originalDoc.membership),
      member: relatedID(originalDoc.member),
      package: relatedID(originalDoc.package),
      cycleNumber: originalDoc.cycleNumber,
      verifiedPositions: originalDoc.verifiedPositions,
      cashbackEvidence: originalDoc.cashbackEvidence,
    }
  }
  if (operation !== 'create' && status !== 'approved') return data

  const source = data.membership ?? originalDoc?.membership
  const membershipID = typeof source === 'object' ? source?.id : source
  if (membershipID == null) throw new Error('A membership is required.')

  const membership = await req.payload.findByID({
    collection: 'memberships',
    id: membershipID,
    overrideAccess: true,
    req,
    depth: 0,
  })
  if (membership.status !== 'active' || membership.paymentStatus !== 'paid') {
    throw new Error('Only paid, active memberships can complete a reward cycle.')
  }

  const packageID =
    typeof membership.package === 'object' ? membership.package.id : membership.package
  const rewardPackage = await req.payload.findByID({
    collection: 'reward-packages',
    id: packageID,
    overrideAccess: true,
    req,
    depth: 0,
  })
  if (status === 'approved' && (data.verifiedPositions ?? originalDoc?.verifiedPositions) !== rewardPackage.cycleSize) {
    throw new Error(`Approval requires exactly ${rewardPackage.cycleSize} verified positions.`)
  }
  if (status === 'approved' && reviewedPositions?.length) {
    await validatePaidPositions(req, reviewedPositions)
  }

  data.member = typeof membership.member === 'object' ? membership.member.id : membership.member
  data.package = rewardPackage.id
  return data
}

const allocateApprovedCycle: CollectionAfterChangeHook = async ({
  doc,
  operation,
  previousDoc,
  req,
}) => {
  if (doc.status !== 'approved' || (operation === 'update' && previousDoc?.status === 'approved')) {
    return doc
  }

  const packageID = typeof doc.package === 'object' ? doc.package.id : doc.package
  const rewardPackage = await req.payload.findByID({
    collection: 'reward-packages',
    id: packageID,
    overrideAccess: true,
    req,
    depth: 0,
  })

  await queueCycleCashback(req, doc, rewardPackage)

  const allocations = [
    ['rejoin', rewardPackage.rejoinAmount],
    ['maintenance', rewardPackage.maintenanceAmount],
    ['upgrade', rewardPackage.upgradeAmount],
  ] as const

  for (const [type, amount] of allocations) {
    if (amount <= 0) continue
    await req.payload.create({
      collection: 'reward-ledger',
      overrideAccess: true,
      req,
      data: {
        reference: `${doc.reference}-${type.toUpperCase()}`,
        member: typeof doc.member === 'object' ? doc.member.id : doc.member,
        membership:
          typeof doc.membership === 'object' ? doc.membership.id : doc.membership,
        cycleEvent: doc.id,
        type,
        amount,
        status: 'approved',
        note: `Automatic ${type} allocation for approved cycle ${doc.reference}.`,
      },
    })
  }

  const membershipID =
    typeof doc.membership === 'object' ? doc.membership.id : doc.membership
  const membership = await req.payload.findByID({
    collection: 'memberships',
    id: membershipID,
    overrideAccess: true,
    req,
    depth: 0,
  })
  await req.payload.update({
    collection: 'memberships',
    id: membershipID,
    overrideAccess: true,
    req,
    data: {
      completedCycles: (membership.completedCycles ?? 0) + 1,
    },
  })
  await queueUpgradeForApprovedCycle(req, membership, rewardPackage)

  return doc
}

export const CycleEvents: CollectionConfig = {
  slug: 'cycle-events',
  admin: {
    group: 'Reward programme',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'member', 'membership', 'verifiedPositions', 'status'],
    description: 'A full set of verified positions saved on an enrollment opens a pending cycle here. Approve only after verifying distinct eligible positions and service fulfilment. Approval can queue the next unpaid enrollment and a separate cashback payout request when its safeguards are met. Neither action sends money.',
  },
  access: {
    create: adminsOnly,
    delete: () => false,
    read: ({ req }) => {
      if (req.user?.collection === 'admins') return true
      if (req.user?.collection !== 'users') return false
      return { member: { equals: req.user.id } }
    },
    update: adminsOnly,
  },
  hooks: {
    beforeChange: [validateCycle],
    afterChange: [allocateApprovedCycle],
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
      index: true,
    },
    {
      name: 'package',
      type: 'relationship',
      relationTo: 'reward-packages',
      required: true,
    },
    {
      name: 'cycleNumber',
      type: 'number',
      required: true,
      min: 1,
    },
    {
      name: 'verifiedPositions',
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending review', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'reviewNote',
      type: 'textarea',
    },
    {
      name: 'reviewedPositions',
      label: 'Position enrollments recorded at opening',
      type: 'relationship',
      relationTo: 'memberships',
      hasMany: true,
      access: { read: ({ req }) => req.user?.collection === 'admins', create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'positionVerificationReference',
      type: 'text',
      access: { read: ({ req }) => req.user?.collection === 'admins', create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'cashbackEvidence',
      label: 'Company-funded cashback payout',
      type: 'group',
      access: {
        read: ({ req }) => req.user?.collection === 'admins',
        create: ({ req }) => req.user?.collection === 'admins',
        update: ({ req, doc }) => req.user?.collection === 'admins' && doc?.status !== 'approved',
      },
      admin: {
        description: 'Optional. Use only with a separate company budget reservation, documented member opt-in for this cycle and account, and independent bank verification. Enter evidence references, not copies of the evidence.',
      },
      fields: [
        { name: 'queuePayout', label: 'Queue a pending payout on approval', type: 'checkbox' },
        { name: 'fundingReference', label: 'Unique company budget reservation reference', type: 'text', maxLength: 160 },
        { name: 'reservedNaira', label: 'Company budget amount reserved (₦)', type: 'number', min: 0 },
        { name: 'consentReference', label: 'Member opt-in evidence reference', type: 'text', maxLength: 160 },
        { name: 'verificationReference', label: 'Bank verification evidence reference', type: 'text', maxLength: 160 },
        { name: 'accountName', label: 'Verified account name', type: 'text', maxLength: 160 },
        { name: 'accountReference', label: 'Verified Nigerian account number', type: 'text', maxLength: 10 },
        { name: 'providerCode', label: 'Verified Paystack bank code', type: 'text', maxLength: 10 },
      ],
    },
  ],
  timestamps: true,
}
