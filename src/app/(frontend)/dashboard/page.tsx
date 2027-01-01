import { redirect } from 'next/navigation'
import AppBrand from '@/components/AppBrand'
import { MemberGenealogy } from '@/components/MemberGenealogy'
import { UpgradeConfirmation } from './UpgradeConfirmation'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { getPackageProgress, packageRank } from '@/lib/package-ladder'
import { canPayForEnrollment } from '@/lib/pending-upgrade'
import {
  enrollAction,
  logoutAction,
  requestPayoutAction,
  startPaystackPaymentAction,
} from '../actions'

import { formatProgrammeAmount, NAIRA_PER_PROGRAMME_UNIT, programmeToKobo } from '@/lib/naira'
import type { CycleEvent, RewardLedger } from '@/payload-types'

const ledgerLabels: Record<RewardLedger['type'], string> = {
  cashback: 'Cashback allocation',
  'cycle-reward': 'Cycle reward',
  rejoin: 'Rejoin allocation',
  maintenance: 'Maintenance allocation',
  upgrade: 'Upgrade allocation',
  adjustment: 'Adjustment',
}
const ledgerStatuses: Record<RewardLedger['status'], string> = {
  pending: 'Pending review',
  approved: 'Approved',
  reversed: 'Reversed',
}
const cycleStatuses: Record<CycleEvent['status'], string> = {
  approved: 'Completed',
  pending: 'Pending review',
  rejected: 'Not approved',
}
const transactionDate = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' })

function relationshipName(value: unknown) {
  return value && typeof value === 'object' && 'name' in value && typeof value.name === 'string'
    ? value.name
    : 'Package'
}

function relationshipKey(value: unknown) {
  const id = value && typeof value === 'object' && 'id' in value ? value.id : value
  return typeof id === 'string' || typeof id === 'number' ? String(id) : ''
}

function LedgerRows({ entries }: { entries: RewardLedger[] }) {
  return (
    <ul className="divide-y divide-black/8">
      {entries.map((entry) => (
        <li key={entry.id} className="flex flex-wrap items-start justify-between gap-2 py-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{ledgerLabels[entry.type]}</p>
            <p className="mt-1 text-sm text-[#43594d]">
              {ledgerStatuses[entry.status]} · <time dateTime={entry.createdAt}>{transactionDate.format(new Date(entry.createdAt))}</time>
            </p>
            {entry.type === 'cashback' && (
              <p className="mt-1 text-sm text-[#43594d]">{entry.cycleEvent != null ? 'Linked to a cycle' : 'Recorded without a cycle'}</p>
            )}
            <p className="mt-1 text-sm text-[#43594d] wrap-anywhere">Reference: {entry.reference}</p>
          </div>
          <p className="font-semibold">{formatProgrammeAmount(entry.amount)}</p>
        </li>
      ))}
    </ul>
  )
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>
}) {
  const user = await appAuth.currentUser()
  if (!user) redirect('/login')

  const payload = await getPayloadClient()
  const [memberships, ledger, payouts, packages, cycles] = await Promise.all([
    payload.find({
      collection: 'memberships',
      overrideAccess: false,
      user,
      depth: 1,
      pagination: false,
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'reward-ledger',
      overrideAccess: false,
      user,
      depth: 0,
      pagination: false,
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'payout-requests',
      overrideAccess: false,
      user,
      depth: 0,
      pagination: false,
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'reward-packages',
      overrideAccess: false,
      depth: 0,
      limit: 20,
      sort: '_order',
    }),
    payload.find({
      collection: 'cycle-events',
      overrideAccess: false,
      user,
      depth: 0,
      pagination: false,
      sort: '-updatedAt',
      select: { membership: true, package: true, cycleNumber: true, verifiedPositions: true, status: true },
    }),
  ])

  const cyclesByEnrollment = new Map<string, Set<number>>()
  for (const cycle of cycles.docs) {
    if (cycle.status !== 'approved') continue
    const id = relationshipKey(cycle.membership)
    if (!id) continue
    const numbers = cyclesByEnrollment.get(id) ?? new Set<number>()
    numbers.add(cycle.cycleNumber)
    cyclesByEnrollment.set(id, numbers)
  }
  const completedCycles = [...cyclesByEnrollment.values()].reduce((total, numbers) => total + numbers.size, 0)
  const pendingCycles = cycles.docs.filter((cycle) => cycle.status === 'pending').length
  const packageNames = new Map(packages.docs.map((entry) => [String(entry.id), entry.name]))
  const cashback = ledger.docs.filter((entry) => entry.type === 'cashback')
  const recentAllocations = ledger.docs.filter((entry) => entry.type !== 'cashback').slice(0, 8)
  const cashbackTotals = { approved: 0, pending: 0, reversed: 0 }
  for (const entry of cashback) cashbackTotals[entry.status] += entry.amount
  const earned = cashbackTotals.approved
  const inProgress = payouts.docs
    .filter((entry) => ['pending', 'approved', 'processing'].includes(entry.status))
    .reduce((sum, entry) => sum + entry.amount, 0)
  const paidOut = payouts.docs.filter((entry) => entry.status === 'paid').reduce((sum, entry) => sum + entry.amount, 0)
  const available = Math.max(0, earned - inProgress - paidOut)
  const packageCodes = new Map(packages.docs.map((entry) => [entry.id, entry.code]))
  for (const { package: enrolledPackage } of memberships.docs) {
    if (enrolledPackage && typeof enrolledPackage === 'object') {
      packageCodes.set(enrolledPackage.id, enrolledPackage.code)
      packageNames.set(String(enrolledPackage.id), enrolledPackage.name)
    }
  }
  const codesByID = new Map([...packageCodes].map(([id, code]) => [String(id), code]))
  const rank = (entry: typeof memberships.docs[number]) =>
    packageRank(codesByID.get(relationshipKey(entry.package)) ?? '')
  const activeMembership = memberships.docs
    .filter((entry) => entry.status === 'active' && entry.paymentStatus === 'paid')
    .sort((left, right) => rank(right) - rank(left))[0]
  const progress = getPackageProgress(memberships.docs, [...packageCodes].map(([id, code]) => ({ id, code })))
  const eligiblePackages = packages.docs
    .filter((entry) => progress.eligibleCodes.some((code) => code === entry.code.toLowerCase()))
    .sort((left, right) => packageRank(left.code) - packageRank(right.code))
  const upgradePackage = progress.isFirstEnrollment ? undefined : eligiblePackages[0]
  const pendingPayments = memberships.docs.filter((row) => row.status === 'pending' && ['pending', 'failed'].includes(row.paymentStatus))
  const paymentEligibility = new Map(await Promise.all(pendingPayments.map(async (row) => [
    row.id, await canPayForEnrollment(payload, user, row),
  ] as const)))
  const { error, success } = await searchParams

  return (
    <main className="min-h-screen bg-[#eef0e6] text-[#102019]">
      <header className="border-b border-black/10 bg-[#071b14] px-5 py-5 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between">
          <AppBrand />
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-white/50 sm:block">{user.email}</span>
            <form action={logoutAction}>
              <button className="rounded-full border border-white/15 px-4 py-2 text-xs font-bold transition hover:bg-white/10">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
              Member dashboard
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
              Hello, {user.name}.
            </h1>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white px-5 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-black/40">
              Your referral code
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-800">{user.referralCode}</p>
          </div>
        </div>

        {(error || success) && (
          <div
            className={`mt-7 rounded-2xl border px-4 py-3 text-sm ${
              error
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {error ??
              (success === 'enrollment'
                ? 'Enrollment request created. Your selected package becomes active once payment is confirmed.'
                : success === 'payment'
                  ? 'Payment verified. The package you paid for is now active.'
                  : 'Payout request submitted for review.')}
          </div>
        )}

        <section aria-label="Cycle progress and programme balances in Nigerian Naira" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Completed cycles', String(completedCycles), 'Staff-approved cycles across all your enrollments.'],
            ['Cycles pending review', String(pendingCycles), 'Recorded by staff, but not yet approved.'],
            ['Current membership', activeMembership ? relationshipName(activeMembership.package) : 'Not active', 'Your highest paid, active package.'],
            ['Available cashback', formatProgrammeAmount(available), 'Approved cashback less payouts in progress and payouts already paid.'],
            ['Approved cashback', formatProgrammeAmount(earned), 'Total approved cashback in your ledger before payouts.'],
            ['Payouts in progress', formatProgrammeAmount(inProgress), 'Reserved by requests pending review, approved, or processing.'],
            ['Payouts paid', formatProgrammeAmount(paidOut), 'Total of payout requests recorded as paid.'],
          ].map(([label, value, description], index) => (
            <div
              key={label}
              className={`rounded-[24px] p-6 ${
                index === 0 ? 'bg-lime-300' : 'border border-black/8 bg-white'
              }`}
            >
              <p className="text-sm font-semibold">{label}</p>
              <p className="mt-2 text-2xl font-semibold tracking-[-0.04em] wrap-anywhere">{value}</p>
              <p className="mt-2 text-sm text-[#34483d]">{description}</p>
            </div>
          ))}
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-8">
            <section className="rounded-[28px] bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-semibold tracking-[-0.035em]">Enrollments</h2>
                  <p className="mt-1 text-sm text-[#43594d]">
                    Current package: {activeMembership ? relationshipName(activeMembership.package) : 'Not active'}.
                    {' '}Verified payments activate enrollments. A completed cycle alone does not create a withdrawable balance.
                  </p>
                </div>
              </div>
              {memberships.docs.length > 0 ? (
                <div className="mt-6 space-y-3">
                  {memberships.docs.map((membership) => {
                    const canPay = paymentEligibility.get(membership.id)
                    return (
                    <div
                      key={membership.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/8 p-4"
                    >
                      <div>
                        <p className="font-semibold">{relationshipName(membership.package)}</p>
                        <p className="mt-1 break-all text-sm text-black/65">{membership.reference}</p>
                        <p className="mt-1 text-sm text-[#43594d]">
                          Completed cycles: {cyclesByEnrollment.get(String(membership.id))?.size ?? 0}
                        </p>
                        {membership.paymentStatus === 'paid' && membership.paymentReference && (
                          <p className="mt-1 text-sm text-[#43594d] wrap-anywhere">Verified payment reference: {membership.paymentReference}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold capitalize">{membership.status}</p>
                        <p className="mt-1 text-xs capitalize text-black/40">
                          Payment: {membership.paymentStatus}
                        </p>
                        {canPay === false && (
                          <p className="mt-2 max-w-56 text-sm text-[#43594d]">Upgrade requested. Payment opens after staff approve a qualifying cycle.</p>
                        )}
                        {canPay === true && (
                          <form action={startPaystackPaymentAction} className="mt-3">
                            <input type="hidden" name="membership" value={membership.id} />
                            <button className="rounded-full bg-lime-300 px-4 py-2 text-xs font-bold text-[#071b14]">
                              Pay {formatProgrammeAmount(membership.amountDue)}
                            </button>
                          </form>
                        )}
                        {membership.status === 'pending' && membership.paymentStatus === 'submitted' && (
                          <p className="mt-2 max-w-56 text-sm text-black/65">Awaiting Paystack confirmation. Contact support if your checkout could not be completed.</p>
                        )}
                      </div>
                    </div>
                    )
                  })}
                </div>
              ) : null}
              {!progress.hasPending && eligiblePackages.length > 0 && (
                <form action={enrollAction} className="mt-6 rounded-2xl bg-[#f3f5ed] p-5">
                  {upgradePackage ? (
                    <>
                      <input type="hidden" name="package" value={upgradePackage.id} />
                      <p className="text-sm font-semibold">Next eligible level</p>
                      <p className="mt-1 text-xl font-semibold tracking-tight">{upgradePackage.name} — {formatProgrammeAmount(upgradePackage.entryAmount)}</p>
                    </>
                  ) : (
                    <label className="block text-sm font-semibold">
                      Choose your entry level
                      <select name="package" className="mt-2 block min-h-11 w-full rounded-lg border border-[#748a79] bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
                        {eligiblePackages.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} — {formatProgrammeAmount(entry.entryAmount)}</option>)}
                      </select>
                    </label>
                  )}
                  <p className="mt-2 text-sm text-[#43594d]">{upgradePackage
                    ? 'You can request this upgrade now. Payment requires a staff-approved cycle.'
                    : 'Submitting a request does not charge you. The package activates after payment is confirmed.'}</p>
                  {upgradePackage ? <UpgradeConfirmation packageName={upgradePackage.name} amount={formatProgrammeAmount(upgradePackage.entryAmount)} /> :
                    <button className="mt-4 min-h-11 rounded-full bg-[#0b3b2d] px-5 py-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
                      Request enrollment
                    </button>}
                </form>
              )}
              {!progress.hasPending && eligiblePackages.length === 0 && (
                <p className="mt-6 rounded-2xl bg-[#f3f5ed] p-5 text-sm text-black/65">
                  {progress.reachedFinalLevel
                    ? 'You have reached the final package.'
                    : 'No next package is available right now. Contact support if you need help with your enrollment.'}
                </p>
              )}
            </section>

            <section aria-labelledby="cycle-history" className="rounded-[28px] bg-white p-6 sm:p-8">
              <h2 id="cycle-history" className="text-2xl font-semibold tracking-tight">Cycle history</h2>
              <p className="mt-1 text-sm text-[#43594d]">Only staff-approved cycles count as completed. Payments and referrals alone do not count.</p>
              {cycles.docs.length > 0 ? (
                <ul className="mt-4 divide-y divide-[#d5dfd4]">
                  {cycles.docs.map((cycle) => (
                    <li key={cycle.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
                      <div className="min-w-0">
                        <p className="font-semibold">{packageNames.get(relationshipKey(cycle.package)) ?? 'Package'} · Cycle {cycle.cycleNumber}</p>
                        <p className="mt-1 text-sm text-[#43594d]">{cycle.verifiedPositions} verified positions</p>
                      </div>
                      <span className="rounded-full bg-[#f3f5ed] px-3 py-1 text-sm font-semibold">{cycleStatuses[cycle.status]}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-4 rounded-2xl bg-[#f3f5ed] p-4 text-sm text-[#43594d]">No cycles have been recorded for your enrollments yet.</p>}
            </section>

            <section className="rounded-[28px] bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-semibold tracking-tight">Cashback history</h2>
              <p className="mt-1 text-sm text-[#43594d]">
                All recorded cashback, including cycle-linked and standalone entries. Pending and reversed amounts are not available for payout.
              </p>
              <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                {(['approved', 'pending', 'reversed'] as const).map((status) => (
                  <div key={status} className="min-w-0 rounded-xl bg-[#f3f5ed] p-3">
                    <dt className="text-sm text-[#43594d]">{ledgerStatuses[status]}</dt>
                    <dd className="mt-1 font-semibold wrap-anywhere">{formatProgrammeAmount(cashbackTotals[status])}</dd>
                  </div>
                ))}
              </dl>
              {cashback.length > 0 ? (
                <details className="mt-4 border-t border-black/10">
                  <summary className="min-h-11 cursor-pointer rounded-sm py-3 text-sm font-semibold text-[#0b3b2d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
                    View all cashback entries ({cashback.length})
                  </summary>
                  <LedgerRows entries={cashback} />
                </details>
              ) : <p className="mt-4 text-sm text-[#43594d]">No cashback entries have been recorded yet.</p>}
            </section>

            <section className="rounded-[28px] bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-semibold tracking-[-0.035em]">Reward ledger</h2>
              <p className="mt-1 text-sm text-[#43594d]">Recent allocations other than cashback.</p>
              {recentAllocations.length > 0 ? (
                <div className="mt-4"><LedgerRows entries={recentAllocations} /></div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm text-[#43594d]">
                  No allocations have been recorded yet.
                </div>
              )}
            </section>
          </div>

          <div className="space-y-8">
            <MemberGenealogy payload={payload} viewer={user} member={user} />
            <section className="rounded-[28px] bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-semibold tracking-tight">Payout history</h2>
              <p className="mt-2 text-sm text-[#43594d]">Recent requests and their recorded status.</p>
              {payouts.docs.length ? <ul className="mt-4 divide-y divide-[#d5dfd4]">
                {payouts.docs.slice(0, 10).map((entry) => <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block font-semibold">{entry.payoutMethod === 'bank-transfer' ? 'Bank transfer' : 'Mobile money'}</span>
                    <time className="block text-[#43594d]" dateTime={entry.createdAt}>{transactionDate.format(new Date(entry.createdAt))}</time>
                    <span className="block wrap-anywhere text-[#43594d]">Reference: {entry.reference}</span>
                  </span>
                  <span className="font-semibold capitalize">{formatProgrammeAmount(entry.amount)} · {entry.status === 'pending' ? 'Pending review' : entry.status}</span>
                </li>)}
              </ul> : <p className="mt-4 text-sm text-[#43594d]">No payout requests recorded yet.</p>}
            </section>
            <section className="rounded-[28px] bg-[#0b3b2d] p-6 text-white sm:p-8">
              <h2 className="text-2xl font-semibold tracking-[-0.035em]">Request a payout</h2>
              <p className="mt-2 text-sm leading-6 text-white/50">
                Available cashback: {formatProgrammeAmount(available)}. Requests remain pending until reviewed.
              </p>
              <form action={requestPayoutAction} className="mt-6 space-y-4">
                <input type="hidden" name="payoutMethod" value="bank-transfer" />
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm placeholder:text-white/30"
                  name="amount"
                  type="number"
                  min={NAIRA_PER_PROGRAMME_UNIT}
                  step="0.01"
                  max={Math.max(programmeToKobo(available) / 100, 0)}
                  aria-label="Payout amount in Nigerian Naira"
                  placeholder="Amount in Naira"
                  required
                />
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm placeholder:text-white/30"
                  name="providerCode"
                  aria-label="Paystack bank code"
                  placeholder="Paystack bank code"
                  required
                />
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm placeholder:text-white/30"
                  name="accountName"
                  aria-label="Bank account name"
                  placeholder="Bank account name"
                  required
                />
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm placeholder:text-white/30"
                  name="accountReference"
                  aria-label="Nigerian bank account number"
                  placeholder="10-digit account number"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  required
                />
                <button
                  className="w-full rounded-full bg-lime-300 px-5 py-3 text-sm font-bold text-[#071b14] disabled:opacity-40"
                  disabled={programmeToKobo(available) < NAIRA_PER_PROGRAMME_UNIT * 100}
                >
                  Submit payout request
                </button>
              </form>
            </section>

            <section className="rounded-[28px] border border-amber-200 bg-amber-50 p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Account status</p>
              <p className="mt-3 text-xl font-semibold capitalize">{user.memberStatus}</p>
              <p className="mt-3 text-sm leading-6 text-black/50">
                New accounts and financial activity require administrator review. Participation does
                not guarantee rewards or profit.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
