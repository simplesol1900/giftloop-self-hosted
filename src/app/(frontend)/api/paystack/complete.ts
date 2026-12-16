import { getPayloadClient } from '@/lib/payload'
import { verifyPaystackTransaction } from '@/lib/paystack'

export async function completePaystackPayment(reference: string) {
  const payload = await getPayloadClient()
  const transaction = await verifyPaystackTransaction(reference)
  const expectedCurrency = reference.startsWith('NGN-ENR-') ? 'NGN' : 'GHS'
  if (transaction.reference !== reference || transaction.status !== 'success' || transaction.currency !== expectedCurrency) {
    throw new Error('The Paystack transaction is not successful.')
  }

  const { docs } = await payload.find({
    collection: 'memberships',
    overrideAccess: true,
    depth: 0,
    limit: 1,
    where: { paymentReference: { equals: reference } },
  })
  const membership = docs[0]
  if (!membership) throw new Error('No enrollment matches this payment.')
  if (membership.paymentStatus === 'paid') return membership
  if (membership.settlementAmountMinor !== transaction.amount) {
    throw new Error('The paid amount does not match the enrollment amount.')
  }

  const memberID =
    typeof membership.member === 'object' ? membership.member.id : membership.member
  const member = await payload.findByID({
    collection: 'users',
    id: memberID,
    overrideAccess: true,
    depth: 0,
  })
  if (
    transaction.customer?.email &&
    transaction.customer.email.toLowerCase() !== member.email.toLowerCase()
  ) {
    throw new Error('The Paystack customer does not match the enrollment member.')
  }

  await payload.update({
    collection: 'memberships',
    id: membership.id,
    overrideAccess: true,
    data: {
      paymentStatus: 'paid',
      status: 'active',
      paidAt: new Date().toISOString(),
    },
  })
  await payload.update({
    collection: 'users',
    id: memberID,
    overrideAccess: true,
    data: { memberStatus: 'active' },
  })
  return membership
}
