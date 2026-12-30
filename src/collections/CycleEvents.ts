import type {
  Access,
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
} from 'payload'
import { queueUpgradeForApprovedCycle } from '@/lib/pending-upgrade'

const adminsOnly: Access = ({ req }) => req.user?.collection === 'admins'

const validateCycle: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const status = data.status ?? originalDoc?.status ?? 'pending'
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

  const allocations = [
    ['cashback', rewardPackage.cashbackAmount],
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
    description: 'This list starts empty. Create a pending cycle record against the member’s paid, active enrollment when there is a cycle to review. Approve only after verifying distinct eligible positions and service fulfilment. Approval queues the next eligible enrollment; it does not pay or activate it.',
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
  ],
  timestamps: true,
}
