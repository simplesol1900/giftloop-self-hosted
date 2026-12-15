import { completePaystackPayment } from '../complete'
import { getPayloadClient } from '@/lib/payload'
import { verifyPaystackWebhook } from '@/lib/paystack'

type PaystackEvent = {
  event?: string
  data?: {
    reference?: string
    transfer_code?: string
  }
}

export async function POST(request: Request) {
  const rawBody = await request.text()
  if (!verifyPaystackWebhook(rawBody, request.headers.get('x-paystack-signature'))) {
    return Response.json({ error: 'Invalid signature' }, { status: 401 })
  }

  const event = JSON.parse(rawBody) as PaystackEvent
  if (event.event === 'charge.success' && event.data?.reference) {
    await completePaystackPayment(event.data.reference)
  }

  if (
    ['transfer.success', 'transfer.failed', 'transfer.reversed'].includes(event.event ?? '') &&
    event.data?.transfer_code
  ) {
    const payload = await getPayloadClient()
    const status = event.event === 'transfer.success' ? 'paid' : 'failed'
    await payload.update({
      collection: 'payout-requests',
      overrideAccess: true,
      where: { transferCode: { equals: event.data.transfer_code } },
      data: { status },
    })
  }

  return Response.json({ received: true })
}
