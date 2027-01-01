import { createHash } from 'node:crypto'
import type { Payload, PayloadRequest } from 'payload'
import type { Membership, RewardPackage } from '@/payload-types'
import { getPackageProgress, packageRank } from './package-ladder'

const idOf = <ID extends string | number>(value: ID | { id: ID }) =>
  typeof value === 'object' ? value.id : value

export function enrollmentReference(member: string | number, rewardPackage: string | number) {
  const key = createHash('sha256').update(`${member}:${rewardPackage}`).digest('hex')
  return `ENR-${key.slice(0, 24).toUpperCase()}`
}

export function upgradeSourceIDs(
  memberships: Pick<Membership, 'id' | 'package' | 'paymentStatus' | 'status'>[],
  packageCodes: ReadonlyMap<string, string>,
  targetCode: string,
) {
  const previousRank = packageRank(targetCode) - 1
  if (previousRank < 0) return []
  return memberships.filter((row) => {
    const code = packageCodes.get(String(idOf(row.package)))?.toLowerCase()
    return code && code.startsWith('level-') === targetCode.toLowerCase().startsWith('level-')
      && packageRank(code) === previousRank && row.paymentStatus === 'paid'
      && (row.status === 'active' || row.status === 'completed')
  }).map(({ id }) => id)
}

export async function canPayForEnrollment(
  payload: Payload,
  user: NonNullable<PayloadRequest['user']>,
  enrollment: Pick<Membership, 'member' | 'package'>,
  req?: PayloadRequest,
) {
  const member = idOf(enrollment.member)
  const { docs: paid } = await payload.find({
    collection: 'memberships',
    overrideAccess: false,
    user,
    req,
    depth: 0,
    pagination: false,
    where: { and: [{ member: { equals: member } }, { paymentStatus: { equals: 'paid' } }] },
  })
  if (!paid.length) return true
  const { docs: packages } = await payload.find({
    collection: 'reward-packages',
    overrideAccess: true, // Include inactive package definitions for previously paid enrollments.
    req,
    depth: 0,
    pagination: false,
    select: { code: true },
    where: { id: { in: [idOf(enrollment.package), ...paid.map((row) => idOf(row.package))] } },
  })
  const codes = new Map(packages.map(({ id, code }) => [String(id), code]))
  const targetCode = codes.get(String(idOf(enrollment.package)))
  if (!targetCode) return false
  const previousIDs = upgradeSourceIDs(paid, codes, targetCode)
  if (!previousIDs.length) return false

  const { docs } = await payload.find({
    collection: 'cycle-events',
    overrideAccess: false,
    user,
    req,
    depth: 0,
    limit: 1,
    select: { status: true },
    where: { and: [
      { member: { equals: member } },
      { membership: { in: previousIDs } },
      { status: { equals: 'approved' } },
    ] },
  })
  return docs.length > 0
}

export async function queueUpgradeForApprovedCycle(
  req: PayloadRequest,
  source: Pick<Membership, 'member' | 'status' | 'paymentStatus'>,
  currentPackage: Pick<RewardPackage, 'code'>,
) {
  if (source.status !== 'active' || source.paymentStatus !== 'paid') return
  const member = typeof source.member === 'object' ? source.member.id : source.member
  const [history, packages] = await Promise.all([
    req.payload.find({
      collection: 'memberships', overrideAccess: true, req, depth: 0, pagination: false,
      where: { member: { equals: member } },
    }),
    req.payload.find({
      collection: 'reward-packages', overrideAccess: true, req, depth: 0, pagination: false,
      select: { code: true, active: true, entryAmount: true },
    }),
  ])
  const progress: {
    hasPending: boolean
    nextCode?: string
    eligibleCodes?: readonly string[]
  } = getPackageProgress(history.docs, packages.docs)
  const nextCode = progress.nextCode ?? progress.eligibleCodes?.[0]
  const currentRank = packageRank(currentPackage.code)
  if (progress.hasPending || !nextCode || currentRank < 0 || packageRank(nextCode) !== currentRank + 1) return
  const target = packages.docs.find((row) => row.active && row.code.toLowerCase() === nextCode)
  if (!target || !Number.isFinite(target.entryAmount) || target.entryAmount <= 0) return
  if (history.docs.some((row) => String(idOf(row.package)) === String(target.id))) return

  // This is a pending enrollment only; no payment, payout, or ledger entry is created here.
  await req.payload.create({
    collection: 'memberships',
    overrideAccess: true,
    req,
    data: {
      reference: enrollmentReference(member, target.id),
      member,
      package: target.id,
      status: 'pending',
      paymentStatus: 'pending',
      amountDue: target.entryAmount,
      completedCycles: 0,
      joinedAt: new Date().toISOString(),
    },
  })
}
