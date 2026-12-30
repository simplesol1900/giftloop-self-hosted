import type {
  Access,
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
} from 'payload'
import { createPaystackRecipient, initiatePaystackTransfer } from '@/lib/paystack'
import { programmeToKobo } from '@/lib/naira'
import { isCyclePayout } from '@/lib/cycle-cashback'

const ownPayouts: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (req.user?.collection !== 'users') return false
  return { member: { equals: req.user.id } }
}

const preparePayout: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || !data || req.user?.collection !== 'users') return data

  const amount = Number(data.amount)
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter a valid payout amount.')
  if (
    data.payoutMethod !== 'bank-transfer' ||
    typeof data.accountReference !== 'string' ||
    !/^\d{10}$/.test(data.accountReference) ||
    typeof data.providerCode !== 'string' ||
    !/^\d{2,10}$/.test(data.providerCode)
  ) {
    throw new Error('Enter a Nigerian bank account number and Paystack bank code.')
  }

  const [credits, payouts] = await Promise.all([
    req.payload.find({
      collection: 'reward-ledger',
      overrideAccess: true,
      req,
      depth: 0,
      pagination: false,
      where: {
        and: [
          { member: { equals: req.user.id } },
          { type: { equals: 'cashback' } },
          { status: { equals: 'approved' } },
        ],
      },
    }),
    req.payload.find({
      collection: 'payout-requests',
      overrideAccess: true,
      req,
      depth: 0,
      pagination: false,
      where: {
        and: [
          { member: { equals: req.user.id } },
          { status: { in: ['pending', 'approved', 'processing', 'paid'] } },
        ],
      },
    }),
  ])

  const earned = credits.docs.reduce((sum, entry) => sum + entry.amount, 0)
  const reserved = payouts.docs.reduce((sum, payout) => sum + payout.amount, 0)
  if (amount > earned - reserved) throw new Error('The requested amount exceeds your available balance.')

  data.member = req.user.id
  data.reference = `ngn-pay-${crypto.randomUUID()}`
  data.status = 'pending'
  return data
}

const protectCyclePayout: CollectionBeforeChangeHook = ({ data, operation, originalDoc }) => {
  const reference = originalDoc?.reference ?? data.reference
  if (typeof reference !== 'string' || !isCyclePayout(reference)) return data
  if (operation === 'create' && data.status !== 'pending') {
    throw new Error('A cycle payout must start pending and be reviewed separately.')
  }
  if (operation === 'update' && originalDoc) {
    for (const field of ['payoutMethod', 'accountName', 'accountReference', 'providerCode'] as const) {
      if (field in data && data[field] !== originalDoc[field]) {
        throw new Error('The verified bank instructions for a cycle payout cannot be edited here.')
      }
    }
  }
  return data
}

const initiateApprovedPayout: CollectionAfterChangeHook = async ({
  doc,
  operation,
  previousDoc,
  req,
}) => {
  if (
    doc.status !== 'approved' ||
    (operation === 'update' && previousDoc?.status === 'approved') ||
    req.context.skipPaystackTransfer
  ) {
    return doc
  }

  const settings = await req.payload.findGlobal({
    slug: 'payment-settings',
    overrideAccess: false,
    req,
  })
  const isNaira = doc.reference.startsWith('ngn-pay-')
  if (!settings.payoutsEnabled || (!isNaira && !settings.usdToGhsRate)) {
    throw new Error('Enable payouts before approval. Legacy GHS requests also need the original settlement rate.')
  }

  const settlementAmountMinor = isNaira
    ? programmeToKobo(doc.amount)
    : Math.round(doc.amount * (settings.usdToGhsRate ?? 0) * 100)
  if (!Number.isSafeInteger(settlementAmountMinor) || settlementAmountMinor <= 0) {
    throw new Error('Invalid transfer amount.')
  }
  const recipient = await createPaystackRecipient({
    accountName: doc.accountName,
    accountNumber: doc.accountReference,
    bankCode: doc.providerCode,
    type: isNaira ? 'nuban' : doc.payoutMethod === 'mobile-money' ? 'mobile_money' : 'ghipss',
  })
  const transfer = await initiatePaystackTransfer({
    amountMinor: settlementAmountMinor,
    reason: `Giftloop payout ${doc.reference}`,
    recipientCode: recipient.recipient_code,
    reference: doc.reference,
  })

  await req.payload.update({
    collection: 'payout-requests',
    id: doc.id,
    overrideAccess: true,
    req,
    context: { skipPaystackTransfer: true },
    data: {
      status: 'processing',
      settlementAmountMinor,
      transferRecipientCode: recipient.recipient_code,
      transferCode: transfer.transfer_code,
    },
  })
  return doc
}

export const PayoutRequests: CollectionConfig = {
  slug: 'payout-requests',
  admin: {
    group: 'Reward programme',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'member', 'amount', 'status', 'createdAt'],
    description: 'Requests come from member submissions or from cycles with documented company funding, member opt-in and verified bank instructions. Cycle requests start pending and require separate payout approval.',
  },
  access: {
    create: ({ req }) => req.user?.collection === 'users',
    delete: () => false,
    read: ownPayouts,
    update: ({ req }) => req.user?.collection === 'admins',
  },
  hooks: {
    beforeValidate: [preparePayout],
    beforeChange: [protectCyclePayout],
    afterChange: [initiateApprovedPayout],
  },
  fields: [
    {
      name: 'cycleEvent',
      type: 'relationship',
      relationTo: 'cycle-events',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'reference',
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
      name: 'member',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'amount',
      label: 'Stored payout amount',
      type: 'number',
      required: true,
      min: 1,
      admin: {
        description: 'For ngn-pay requests, multiply by 1,000 to read this amount in naira (50 = ₦50,000). Legacy payout units are unchanged.',
      },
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
        { label: 'Pending review', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Processing', value: 'processing' },
        { label: 'Paid', value: 'paid' },
        { label: 'Failed', value: 'failed' },
        { label: 'Rejected', value: 'rejected' },
      ],
      access: {
        create: () => false,
      },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'payoutMethod',
      type: 'select',
      required: true,
      options: [
        { label: 'Mobile money', value: 'mobile-money' },
        { label: 'Bank transfer', value: 'bank-transfer' },
      ],
    },
    {
      name: 'accountName',
      type: 'text',
      required: true,
    },
    {
      name: 'accountReference',
      label: 'Phone or account number',
      type: 'text',
      required: true,
    },
    {
      name: 'providerCode',
      label: 'Paystack bank or mobile-money code',
      type: 'text',
      required: true,
      admin: {
        description: 'Paystack bank code or mobile-money provider code selected by the member.',
      },
    },
    {
      name: 'settlementAmountMinor',
      label: 'Settlement amount (kobo; pesewas for legacy GHS payouts)',
      type: 'number',
      access: {
        create: () => false,
      },
    },
    {
      name: 'transferRecipientCode',
      type: 'text',
      access: {
        create: () => false,
      },
    },
    {
      name: 'transferCode',
      type: 'text',
      access: {
        create: () => false,
      },
    },
    {
      name: 'reviewNote',
      type: 'textarea',
      access: {
        create: () => false,
      },
    },
  ],
  timestamps: true,
}
