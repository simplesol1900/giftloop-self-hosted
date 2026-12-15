'use server'

import { redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { initializePaystackTransaction } from '@/lib/paystack'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function text(formData: FormData, field: string) {
  const value = formData.get(field)
  return typeof value === 'string' ? value.trim() : ''
}

function redirectWithError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`)
}

export async function signupAction(formData: FormData) {
  const name = text(formData, 'name')
  const email = text(formData, 'email').toLowerCase()
  const password = text(formData, 'password')
  const confirmPassword = text(formData, 'confirmPassword')
  const referralCode = text(formData, 'referralCode').toUpperCase()

  if (name.length < 2) redirectWithError('/join', 'Enter your full name.')
  if (!emailPattern.test(email)) redirectWithError('/join', 'Enter a valid email address.')
  if (password.length < 8) redirectWithError('/join', 'Use at least 8 characters for your password.')
  if (password !== confirmPassword) redirectWithError('/join', 'The passwords do not match.')

  const payload = await getPayloadClient()
  let checkoutURL = ''
  try {
    await payload.create({
      collection: 'users',
      overrideAccess: false,
      context: referralCode ? { signupReferralCode: referralCode } : {},
      data: {
        name,
        email,
        password,
        memberStatus: 'pending',
        referralCode: 'generated-by-server',
      },
    })
    await appAuth.login(email, password)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Account creation failed.'
    redirectWithError('/join', message.includes('unique') ? 'An account already uses this email.' : message)
  }

  redirect('/dashboard')
}

export async function loginAction(formData: FormData) {
  const email = text(formData, 'email').toLowerCase()
  const password = text(formData, 'password')

  if (!emailPattern.test(email) || !password) {
    redirectWithError('/login', 'Enter your email and password.')
  }

  try {
    await appAuth.login(email, password)
  } catch {
    redirectWithError('/login', 'Invalid email or password.')
  }

  redirect('/dashboard')
}

export async function logoutAction() {
  await appAuth.logout()
  redirect('/')
}

export async function enrollAction(formData: FormData) {
  const user = await appAuth.currentUser()
  if (!user) redirect('/login')

  const packageID = text(formData, 'package')
  if (!packageID) redirectWithError('/dashboard', 'Choose a package.')

  const payload = await getPayloadClient()
  const existing = await payload.find({
    collection: 'memberships',
    overrideAccess: false,
    user,
    depth: 0,
    limit: 1,
    where: {
      status: { in: ['pending', 'active'] },
    },
  })
  if (existing.totalDocs > 0) {
    redirectWithError('/dashboard', 'You already have a pending or active enrollment.')
  }

  try {
    await payload.create({
      collection: 'memberships',
      overrideAccess: false,
      user,
      data: {
        reference: 'generated-by-server',
        member: user.id,
        package: packageID,
        status: 'pending',
        joinedAt: new Date().toISOString(),
        completedCycles: 0,
        amountDue: 0,
        paymentStatus: 'pending',
      },
    })
  } catch (error) {
    redirectWithError(
      '/dashboard',
      error instanceof Error ? error.message : 'Enrollment could not be created.',
    )
  }

  redirect('/dashboard?success=enrollment')
}

export async function startPaystackPaymentAction(formData: FormData) {
  const user = await appAuth.currentUser()
  if (!user) redirect('/login')

  const membershipID = text(formData, 'membership')
  if (!membershipID) redirectWithError('/dashboard', 'Choose a valid enrollment.')

  const payload = await getPayloadClient()
  const membership = await payload.findByID({
    collection: 'memberships',
    id: membershipID,
    overrideAccess: false,
    user,
    depth: 0,
  })
  if (membership.paymentStatus === 'paid') {
    redirectWithError('/dashboard', 'This enrollment is already paid.')
  }

  const settings = await payload.findGlobal({
    slug: 'payment-settings',
    overrideAccess: false,
  })
  if (!settings.paymentsEnabled || !settings.usdToGhsRate) {
    redirectWithError('/dashboard', 'Online payments are not enabled yet.')
  }

  const reference = `ENR-${crypto.randomUUID().slice(0, 12).toUpperCase()}`
  const amountMinor = Math.round(membership.amountDue * settings.usdToGhsRate * 100)
  const siteURL = process.env.NEXT_PUBLIC_SITE_URL
  if (!siteURL) redirectWithError('/dashboard', 'The payment return URL is not configured.')

  let checkoutURL = ''
  try {
    const transaction = await initializePaystackTransaction({
      amountMinor,
      callbackURL: `${siteURL}/api/paystack/callback`,
      email: user.email,
      reference,
    })
    await payload.update({
      collection: 'memberships',
      id: membership.id,
      overrideAccess: false,
      user,
      context: { paystackPayment: { reference, amountMinor } },
      data: {},
    })
    checkoutURL = transaction.authorization_url
  } catch (error) {
    redirectWithError(
      '/dashboard',
      error instanceof Error ? error.message : 'Paystack checkout could not be started.',
    )
  }
  redirect(checkoutURL)
}

export async function requestPayoutAction(formData: FormData) {
  const user = await appAuth.currentUser()
  if (!user) redirect('/login')

  const amount = Number(text(formData, 'amount'))
  const payoutMethod = text(formData, 'payoutMethod')
  const accountName = text(formData, 'accountName')
  const accountReference = text(formData, 'accountReference')
  const providerCode = text(formData, 'providerCode')

  if (!Number.isFinite(amount) || amount <= 0) {
    redirectWithError('/dashboard', 'Enter a valid payout amount.')
  }
  if (!['mobile-money', 'bank-transfer'].includes(payoutMethod)) {
    redirectWithError('/dashboard', 'Choose a payout method.')
  }
  if (accountName.length < 2 || accountReference.length < 5 || providerCode.length < 2) {
    redirectWithError('/dashboard', 'Enter valid payout account details.')
  }

  const payload = await getPayloadClient()
  try {
    await payload.create({
      collection: 'payout-requests',
      overrideAccess: false,
      user,
      data: {
        reference: 'generated-by-server',
        member: user.id,
        amount,
        status: 'pending',
        payoutMethod: payoutMethod as 'mobile-money' | 'bank-transfer',
        accountName,
        accountReference,
        providerCode,
      },
    })
  } catch (error) {
    redirectWithError(
      '/dashboard',
      error instanceof Error ? error.message : 'The payout request could not be created.',
    )
  }

  redirect('/dashboard?success=payout')
}
