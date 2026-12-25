'use server'

import { programmeToKobo } from '@/lib/naira'
import { getPackageProgress, relationshipID } from '@/lib/package-ladder'
import { getStaffSession } from './session'

type Result = { ok: true; message: string } | { ok: false; message: string }
const error = (message: string): Result => ({ ok: false, message })

function text(form: FormData, key: string, maxLength: number) {
  const fields = form.getAll(key)
  const value = fields[0]
  return fields.length === 1 && typeof value === 'string' && value.length <= maxLength ? value.trim() : null
}

function koboFromNaira(value: string) {
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(value)) return null
  const [naira, fraction = ''] = value.split('.')
  const kobo = Number(naira) * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(kobo) && kobo > 0 ? kobo : null
}

export async function reviewStaffRecord(form: FormData): Promise<Result> {
  try {
    const session = await getStaffSession()
    if (!session) return error('Sign in with your staff account to continue.')
    const { payload, user } = session
    const rawId = text(form, 'recordId', 128); const id = rawId && /^\d+$/.test(rawId) ? Number(rawId) : rawId
    const updatedAt = text(form, 'revision', 32)
    const intent = text(form, 'intent', 24)
    if (!id || !updatedAt || !['confirm-transfer', 'approve-cycle', 'reject-cycle'].some((option) => option === intent)) {
      return error('Choose a valid review action.')
    }
    const access = { user, overrideAccess: false, depth: 0 } as const
    const where = { id: { equals: id }, status: { equals: 'pending' }, updatedAt: { equals: updatedAt } }
    const stale = 'This record has changed or was already reviewed. Reload it before trying again.'

    if (intent === 'confirm-transfer') {
      const reference = text(form, 'bankReference', 100)
      const amount = text(form, 'amountNaira', 15)
      const settlementAmountMinor = amount ? koboFromNaira(amount) : null
      if (!reference || !/^[A-Za-z0-9._/-]{4,100}$/.test(reference) || !settlementAmountMinor) {
        return error('Enter the bank transfer reference and the verified amount in naira (for example, 10000.00).')
      }
      const enrollment = await payload.findByID({ ...access, collection: 'memberships', id, disableErrors: true })
      if (!enrollment || enrollment.status !== 'pending' || enrollment.updatedAt !== updatedAt) return error(stale)
      if ((enrollment.paymentStatus !== 'pending' && enrollment.paymentStatus !== 'failed') ||
          (enrollment.paymentProvider && enrollment.paymentProvider !== 'manual')) {
        return error('Only pending offline bank transfers can be confirmed here.')
      }
      if (settlementAmountMinor !== programmeToKobo(enrollment.amountDue)) {
        return error('The bank transfer must match the full enrollment price.')
      }
      const [history, packages, matches] = await Promise.all([
        payload.find({ ...access, collection: 'memberships', pagination: false, where: {
          member: { equals: relationshipID(enrollment.member) },
          id: { not_equals: enrollment.id },
        }, select: { status: true, paymentStatus: true, package: true } }),
        payload.find({ ...access, collection: 'reward-packages', pagination: false, select: { active: true, code: true } }),
        payload.count({ overrideAccess: false, user, collection: 'memberships', where: { paymentReference: { equals: reference }, id: { not_equals: id } } }),
      ])
      const selected = packages.docs.find((entry) => String(entry.id) === relationshipID(enrollment.package))
      const progress = getPackageProgress(history.docs, packages.docs)
      if (!selected?.active || !progress.nextCode || selected.code.toLowerCase() !== progress.nextCode || progress.hasPending) {
        return error('This enrollment is not the member’s next eligible package, or another enrollment is pending.')
      }
      if (matches.totalDocs) return error('This bank reference is already assigned to another enrollment.')
      // Collection hooks independently validate settlement and activate the paid enrollment.
      const result = await payload.update({
        ...access, collection: 'memberships', where,
        data: { paymentProvider: 'manual', paymentReference: reference, settlementAmountMinor, paymentStatus: 'paid' },
      })
      return result.errors.length ? error('The transfer could not be confirmed. Reload the enrollment and check the payment details.') :
        result.docs.length === 1 ? { ok: true, message: 'Bank transfer confirmed and package activated.' } : error(stale)
    }

    const cycle = await payload.findByID({ ...access, collection: 'cycle-events', id, disableErrors: true })
    if (!cycle || cycle.status !== 'pending' || cycle.updatedAt !== updatedAt) return error(stale)
    const reviewNote = text(form, 'reviewNote', 500)
    if (reviewNote === null) return error('Keep the review note to 500 characters or fewer.')
    const approved = intent === 'approve-cycle'
    if (!approved && !reviewNote) return error('Enter a reason for rejecting this cycle.')
    if (approved) {
      const membership = await payload.findByID({ ...access, collection: 'memberships', id: relationshipID(cycle.membership), disableErrors: true })
      if (!membership || membership.status !== 'active' || membership.paymentStatus !== 'paid') {
        return error('Only paid, active memberships can receive cycle rewards.')
      }
      const tier = await payload.findByID({ ...access, collection: 'reward-packages', id: relationshipID(membership.package), disableErrors: true })
      if (!tier || cycle.verifiedPositions !== tier.cycleSize) {
        return error(tier ? `This package requires exactly ${tier.cycleSize} verified positions.` : 'The package for this cycle is unavailable.')
      }
    }
    // Use the existing cycle allocation hook; do not create ledger entries in the console.
    const result = await payload.update({
      ...access, collection: 'cycle-events', where,
      data: {
        status: approved ? 'approved' : 'rejected',
        verifiedPositions: cycle.verifiedPositions,
        membership: typeof cycle.membership === 'object' ? cycle.membership.id : cycle.membership,
        ...(reviewNote ? { reviewNote } : {}),
      },
    })
    return result.errors.length ? error('The cycle could not be reviewed. Reload the record before retrying.') :
      result.docs.length === 1 ? { ok: true, message: approved ? 'Cycle approved and rewards recorded.' : 'Cycle rejected.' } : error(stale)
  } catch {
    return error('The review could not be saved. Reload the record before retrying.')
  }
}
