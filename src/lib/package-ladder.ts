import type { Membership, RewardPackage } from '@/payload-types'

export const packageLadder = ['flexible', 'basic', 'mercury', 'platinum', 'titanium', 'london'] as const

export function packageRank(code: string) {
  return packageLadder.findIndex((entry) => entry === code.toLowerCase())
}

export function relationshipID(value: string | { id: string }) {
  return typeof value === 'string' ? value : value.id
}

export function getPackageProgress(
  memberships: Pick<Membership, 'status' | 'paymentStatus' | 'package'>[],
  packages: Pick<RewardPackage, 'id' | 'code'>[],
) {
  const codesByID = new Map(packages.map((entry) => [entry.id, entry.code]))
  let highestPaidRank = -1
  let hasPausedPaidTier = false
  let hasUnknownPaidTier = false
  for (const membership of memberships) {
    if (membership.paymentStatus !== 'paid') continue
    const code = codesByID.get(relationshipID(membership.package))
    const rank = code === undefined ? -1 : packageRank(code)
    if (rank < 0) {
      hasUnknownPaidTier = true
    } else if (rank > highestPaidRank) {
      highestPaidRank = rank
      hasPausedPaidTier = membership.status === 'paused'
    } else if (rank === highestPaidRank && membership.status === 'paused') {
      hasPausedPaidTier = true
    }
  }
  return {
    nextCode: hasPausedPaidTier || hasUnknownPaidTier ? undefined : packageLadder[highestPaidRank + 1],
    hasPending: memberships.some((entry) => entry.status === 'pending' && entry.paymentStatus !== 'refunded'),
    hasPausedPaidTier,
    hasUnknownPaidTier,
  }
}
