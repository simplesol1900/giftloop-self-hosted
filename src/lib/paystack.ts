import crypto from 'node:crypto'

const PAYSTACK_API = 'https://api.paystack.co'

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key) throw new Error('Paystack is not configured.')
  return key
}

async function paystackRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${PAYSTACK_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  })
  const payload = (await response.json()) as {
    status: boolean
    message: string
    data: T
  }
  if (!response.ok || !payload.status) {
    throw new Error(payload.message || 'Paystack request failed.')
  }
  return payload.data
}

export type VerifiedTransaction = {
  amount: number
  currency: string
  reference: string
  status: string
  customer?: { email?: string }
}

export async function initializePaystackTransaction(input: {
  amountMinor: number
  callbackURL: string
  email: string
  reference: string
}) {
  return paystackRequest<{ access_code: string; authorization_url: string; reference: string }>(
    '/transaction/initialize',
    {
      method: 'POST',
      body: JSON.stringify({
        amount: input.amountMinor,
        callback_url: input.callbackURL,
        currency: 'NGN',
        email: input.email,
        reference: input.reference,
      }),
    },
  )
}

export async function verifyPaystackTransaction(reference: string) {
  return paystackRequest<VerifiedTransaction>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  )
}

export async function createPaystackRecipient(input: {
  accountName: string
  accountNumber: string
  bankCode: string
  type: 'ghipss' | 'mobile_money' | 'nuban'
}) {
  return paystackRequest<{ recipient_code: string }>('/transferrecipient', {
    method: 'POST',
    body: JSON.stringify({
      type: input.type,
      name: input.accountName,
      account_number: input.accountNumber,
      bank_code: input.bankCode,
      currency: input.type === 'nuban' ? 'NGN' : 'GHS',
    }),
  })
}

export async function initiatePaystackTransfer(input: {
  amountMinor: number
  reason: string
  recipientCode: string
  reference: string
}) {
  return paystackRequest<{ reference: string; status: string; transfer_code: string }>(
    '/transfer',
    {
      method: 'POST',
      body: JSON.stringify({
        source: 'balance',
        amount: input.amountMinor,
        recipient: input.recipientCode,
        reason: input.reason,
        reference: input.reference,
      }),
    },
  )
}

export function verifyPaystackWebhook(rawBody: string, signature: string | null) {
  if (!signature) return false
  const expected = crypto.createHmac('sha512', secretKey()).update(rawBody).digest('hex')
  const received = Buffer.from(signature)
  const calculated = Buffer.from(expected)
  return received.length === calculated.length && crypto.timingSafeEqual(received, calculated)
}
