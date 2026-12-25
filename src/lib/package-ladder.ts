import type { Membership, RewardPackage } from '@/payload-types'

export const packageLadder = ['level-1', 'level-2', 'level-3', 'level-4', 'level-5'] as const
const legacyPackageLadder = ['flexible', 'basic', 'mercury', 'platinum', 'titanium', 'london'] as const

export function packageRank(code: string) {
  const normalized = code.toLowerCase()
  const rank = packageLadder.findIndex((entry) => entry === normalized)
  return rank >= 0 ? rank : legacyPackageLadder.findIndex((entry) => entry === normalized)
}

export function relationshipID(value: string | number | { id: string | number }) {
  const raw = typeof value === 'object' && value !== null ? value.id : value
  return String(raw)
}

export function getPackageProgress(
  memberships: Pick<Membership, 'status' | 'paymentStatus' | 'package'>[],
  packages: Pick<RewardPackage, 'id' | 'code'>[],
) {
  const codesByID = new Map(packages.map((entry) => [String(entry.id), entry.code.toLowerCase()]))
  const configured = Array.from(codesByID.values())
  // Allow an unseeded legacy deployment to continue without rewriting its records.
  const usesFiveLevels = packageLadder.some((code) => configured.includes(code))
    || !legacyPackageLadder.some((code) => configured.includes(code))
  const ladder = usesFiveLevels ? packageLadder : legacyPackageLadder
  let highestPaidRank = -1
  let hasPausedPaidTier = false
  let hasUnknownPaidTier = false
  for (const membership of memberships) {
    if (membership.paymentStatus !== 'paid') continue
    const code = codesByID.get(relationshipID(membership.package))
    const rank = ladder.findIndex((entry) => entry === code)
    if (rank < 0) {
      hasUnknownPaidTier = true
    } else if (rank > highestPaidRank) {
      highestPaidRank = rank
      hasPausedPaidTier = membership.status === 'paused'
    } else if (rank === highestPaidRank && membership.status === 'paused') {
      hasPausedPaidTier = true
    }
  }
  const blocked = hasPausedPaidTier || hasUnknownPaidTier
  const isFirstEnrollment = highestPaidRank < 0 && !blocked
  const nextCode = ladder[highestPaidRank + 1]
  return {
    eligibleCodes: blocked || !nextCode ? [] : isFirstEnrollment && usesFiveLevels ? [...ladder] : [nextCode],
    isFirstEnrollment,
    reachedFinalLevel: !blocked && highestPaidRank === ladder.length - 1,
    hasPending: memberships.some((entry) => entry.status === 'pending' && entry.paymentStatus !== 'refunded'),
    hasPausedPaidTier,
    hasUnknownPaidTier,
  }
}
