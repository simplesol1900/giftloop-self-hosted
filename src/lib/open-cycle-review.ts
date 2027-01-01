import type { PayloadRequest } from 'payload'
import type { Membership } from '@/payload-types'

type MembershipID = Membership['id']
type Position = MembershipID | { id: MembershipID }
type CycleReviewEvidence = {
  positions?: Position[] | null
  verificationReference?: string | null
}

export const positionID = (value: Position) => typeof value === 'object' ? value.id : value

export async function validatePaidPositions(
  req: PayloadRequest,
  positions: Position[],
) {
  const ids = positions.map(positionID)
  if (new Set(ids.map(String)).size !== ids.length) {
    throw new Error('Select a different enrollment for each cycle position.')
  }
  if (!ids.length) return ids
  const { docs } = await req.payload.find({
    collection: 'memberships', overrideAccess: true, req, depth: 0, pagination: false,
    select: { member: true },
    where: { and: [
      { id: { in: ids } },
      { paymentStatus: { equals: 'paid' } },
      { status: { in: ['active', 'completed'] } },
    ] },
  })
  const members = docs.map((row) => String(positionID(row.member)))
  if (docs.length !== ids.length || new Set(members).size !== ids.length) {
    throw new Error('Each position must belong to a different member with a paid, active or completed enrollment.')
  }
  return ids
}

export async function openCycleReview(
  req: PayloadRequest,
  enrollment: Membership & { cycleReviewEvidence?: CycleReviewEvidence | null },
  previous?: { cycleReviewEvidence?: CycleReviewEvidence | null },
) {
  if (req.user?.collection !== 'admins') return
  const evidence = enrollment.cycleReviewEvidence
  const positions = evidence?.positions ?? []
  if (!positions.length) return
  const reference = evidence?.verificationReference?.trim()
  const prior = previous?.cycleReviewEvidence
  if (
    reference === prior?.verificationReference?.trim() &&
    positions.map(positionID).map(String).sort().join('|') ===
      (prior?.positions ?? []).map(positionID).map(String).sort().join('|')
  ) return

  if (enrollment.status !== 'active' || enrollment.paymentStatus !== 'paid') {
    throw new Error('Cycle review is only available for a paid, active enrollment.')
  }
  const rewardPackage = await req.payload.findByID({
    collection: 'reward-packages', id: positionID(enrollment.package), overrideAccess: true, req, depth: 0,
  })
  if (!Number.isInteger(rewardPackage.cycleSize) || rewardPackage.cycleSize < 1 || positions.length > rewardPackage.cycleSize) {
    throw new Error('Select no more than the number of positions required by this package.')
  }
  const ids = await validatePaidPositions(req, positions)
  if (positions.length < rewardPackage.cycleSize) return
  if (!reference) throw new Error('Enter the reference for the verification of these cycle positions.')

  const { docs: history } = await req.payload.find({
    collection: 'cycle-events', overrideAccess: true, req, depth: 0, pagination: false,
    where: { membership: { equals: enrollment.id } },
  })
  if (history.some((cycle) => cycle.status === 'pending')) {
    throw new Error('This enrollment already has a cycle pending review. Resolve it before submitting another batch.')
  }
  const submitted = new Set(ids.map(String))
  const allCycles: (typeof history[number] & { reviewedPositions?: Position[] | null })[] = history
  if (allCycles.some((cycle) => cycle.reviewedPositions?.some((position) => submitted.has(String(positionID(position)))))) {
    throw new Error('A selected position was already submitted in a cycle for this enrollment. Review that cycle instead.')
  }
  const cycleNumber = 1 + history.reduce((latest, cycle) => Math.max(latest, cycle.cycleNumber), 0)
  // The existing unique reference prevents two automatic writes for the same cycle number.
  const cycle = {
    reference: `AUTO-CYCLE-${enrollment.id}-${cycleNumber}`,
    member: positionID(enrollment.member),
    membership: enrollment.id,
    package: rewardPackage.id,
    cycleNumber,
    verifiedPositions: ids.length,
    reviewedPositions: ids,
    positionVerificationReference: reference,
    status: 'pending',
  } as const
  await req.payload.create({ collection: 'cycle-events', overrideAccess: true, req, data: cycle })
}
