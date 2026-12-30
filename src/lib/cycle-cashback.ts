import { createHash } from 'node:crypto'
import type { PayloadRequest } from 'payload'
import type { CycleEvent, RewardPackage } from '@/payload-types'
import { formatProgrammeAmount, NAIRA_PER_PROGRAMME_UNIT, programmeToKobo } from './naira'

const payoutPrefix = 'ngn-pay-cycle-'
const koboPerProgrammeUnit = NAIRA_PER_PROGRAMME_UNIT * 100
const keyFor = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 32)
export const isCyclePayout = (reference: string) => reference.startsWith(payoutPrefix)

export type CashbackEvidence = {
  queuePayout?: boolean | null
  fundingReference?: string | null
  reservedNaira?: number | null
  consentReference?: string | null
  verificationReference?: string | null
  accountName?: string | null
  accountReference?: string | null
  providerCode?: string | null
}

export async function queueCycleCashback(
  req: PayloadRequest,
  cycle: CycleEvent & { cashbackEvidence?: CashbackEvidence | null },
  rewardPackage: RewardPackage,
) {
  const evidence = cycle.cashbackEvidence
  if (evidence?.queuePayout !== true) return
  if (req.user?.collection !== 'admins') throw new Error('Only staff can confirm cashback evidence.')

  const funding = evidence.fundingReference?.trim().toLowerCase()
  const accountName = evidence.accountName?.trim()
  const accountReference = evidence.accountReference?.trim()
  const providerCode = evidence.providerCode?.trim()
  if (!funding || !evidence.consentReference?.trim() || !evidence.verificationReference?.trim()) {
    throw new Error('Record the company reservation, the member’s opt-in, and independent bank verification before queuing cashback.')
  }
  if (!accountName || accountName.length < 2 || !accountReference || !/^\d{10}$/.test(accountReference)
      || !providerCode || !/^\d{2,10}$/.test(providerCode)) {
    throw new Error('Enter the verified Nigerian bank account name, number, and bank code.')
  }

  const level = /^level-([1-4])$/i.exec(rewardPackage.code)
  if (!level || cycle.verifiedPositions !== 4 || rewardPackage.cycleSize !== 4) {
    throw new Error('This cashback rule requires a qualifying four-person cycle with a next level.')
  }

  const { docs: [nextPackage] } = await req.payload.find({
    collection: 'reward-packages',
    overrideAccess: true,
    req,
    depth: 0,
    limit: 1,
    where: { and: [{ code: { equals: `level-${Number(level[1]) + 1}` } }, { active: { equals: true } }] },
  })
  const baseline = programmeToKobo(rewardPackage.entryAmount)
  const upgrade = programmeToKobo(nextPackage?.entryAmount ?? 0)
  const cashback = 4 * baseline - upgrade
  if (!Number.isSafeInteger(4 * baseline) || !Number.isSafeInteger(upgrade)
      || baseline <= 0 || upgrade <= 0 || cashback < koboPerProgrammeUnit) {
    throw new Error('A valid baseline and next-level price must produce cashback of at least ₦1,000.')
  }
  const amount = cashback / koboPerProgrammeUnit
  if (typeof evidence.reservedNaira !== 'number' || Math.round(evidence.reservedNaira * 100) !== cashback) {
    throw new Error(`Confirm a separate company budget reservation for exactly ${formatProgrammeAmount(amount)}.`)
  }

  const reference = `${payoutPrefix}${keyFor(String(cycle.id))}`
  const [existingPayout, existingCredit] = await Promise.all([
    req.payload.find({
      collection: 'payout-requests', overrideAccess: true, req, depth: 0, limit: 1,
      where: { reference: { equals: reference } },
    }),
    req.payload.find({
      collection: 'reward-ledger', overrideAccess: true, req, depth: 0, limit: 1,
      where: { and: [{ cycleEvent: { equals: cycle.id } }, { type: { equals: 'cashback' } }] },
    }),
  ])
  if (existingPayout.docs.length) return
  if (existingCredit.docs.length) throw new Error('This cycle already has a cashback ledger entry.')

  const member = typeof cycle.member === 'object' ? cycle.member.id : cycle.member
  const membership = typeof cycle.membership === 'object' ? cycle.membership.id : cycle.membership
  await req.payload.create({
    collection: 'reward-ledger',
    overrideAccess: true,
    req,
    data: {
      // The existing unique reference also prevents reusing a company reservation on another cycle.
      reference: `COMPANY-CASHBACK-${keyFor(funding)}`,
      member,
      membership,
      cycleEvent: cycle.id,
      type: 'cashback',
      amount,
      status: 'approved',
      note: 'Cashback funded by a separate company budget; no enrollment payment was used.',
    },
  })
  const payout = {
    reference,
    cycleEvent: cycle.id,
    member,
    amount,
    status: 'pending',
    payoutMethod: 'bank-transfer',
    accountName,
    accountReference,
    providerCode,
  } as const
  await req.payload.create({
    collection: 'payout-requests',
    overrideAccess: true,
    req,
    context: { skipPaystackTransfer: true },
    data: payout,
  })
}
