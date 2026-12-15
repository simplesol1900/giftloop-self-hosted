import { redirect } from 'next/navigation'
import { completePaystackPayment } from '../complete'

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get('reference')
  if (!reference) redirect('/dashboard?error=Missing%20payment%20reference.')

  let errorMessage = ''
  try {
    await completePaystackPayment(reference)
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Payment verification failed.'
  }
  if (errorMessage) redirect(`/dashboard?error=${encodeURIComponent(errorMessage)}`)
  redirect('/dashboard?success=payment')
}
