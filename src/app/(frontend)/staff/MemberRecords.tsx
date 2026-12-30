import Link from 'next/link'
import { MemberGenealogy } from '@/components/MemberGenealogy'
import { formatProgrammeAmount } from '@/lib/naira'
import type { User } from '@/payload-types'
import type { getStaffSession } from './session'

const control = 'inline-flex min-h-11 items-center rounded-lg border border-[#a9beaa] px-4 text-sm font-semibold text-[#173d2b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700'
const date = (value: string) => new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' }).format(new Date(value))
const label = (value: string) => value.replaceAll('-', ' ')

export async function MemberRecords({
  session: { payload, user }, memberID, page,
}: {
  session: NonNullable<Awaited<ReturnType<typeof getStaffSession>>>
  memberID?: string
  page: number
}) {
  const access = { user, overrideAccess: false, depth: 0 } as const
  const member = memberID ? await payload.findByID({
    ...access, collection: 'users', id: memberID, disableErrors: true,
    select: { name: true, email: true, sponsor: true, memberStatus: true, referralCode: true, createdAt: true },
  }) : null
  const directory = memberID ? null : await payload.find({
    ...access, collection: 'users', page, limit: 25, sort: '-createdAt',
    select: { name: true, email: true, memberStatus: true },
  })

  return <main className="min-h-screen bg-[#f1f4ee] px-5 py-8 text-[#102019] sm:px-8">
    <div className="mx-auto max-w-6xl">
      <nav aria-label="Staff member navigation" className="flex flex-wrap gap-2">
        <Link className={control} href="/staff">Staff console</Link>
        {memberID && <Link className={control} href="/staff?view=members">All members</Link>}
      </nav>
      <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">{member?.name ?? 'Member records'}</h1>
      {member && <>
        <dl className="my-5 grid gap-3 rounded-2xl bg-white p-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {[['Email', member.email], ['Account status', member.memberStatus], ['Referral code', member.referralCode], ['Joined', date(member.createdAt)]].map(([key, value]) =>
            <div key={key}><dt className="text-[#43594d]">{key}</dt><dd className="mt-1 font-semibold wrap-anywhere">{value}</dd></div>)}
        </dl>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <MemberGenealogy payload={payload} viewer={user} member={member} />
          <MemberActivity payload={payload} user={user} memberID={member.id} />
        </div>
      </>}
      {memberID && !member && <p className="mt-5 rounded-xl bg-white p-5">This member record was not found.</p>}
      {directory && <section className="mt-5 rounded-2xl bg-white p-5">
        <h2 className="text-xl font-semibold">Member directory ({directory.totalDocs})</h2>
        {directory.docs.length ? <ul className="mt-3 divide-y divide-[#d5dfd4]">{directory.docs.map((entry) =>
          <li key={entry.id}><Link href={`/staff?view=members&member=${encodeURIComponent(entry.id)}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded px-2 py-3 text-sm hover:bg-[#f1f4ee] focus-visible:outline-2 focus-visible:outline-emerald-700">
            <span className="min-w-0"><strong className="block wrap-anywhere">{entry.name}</strong><span className="text-[#43594d] wrap-anywhere">{entry.email}</span></span>
            <span className="capitalize">{entry.memberStatus}</span>
          </Link></li>
        )}</ul> : <p className="mt-3 text-sm text-[#43594d]">No members on this page.</p>}
        <nav aria-label="Member directory pages" className="mt-4 flex gap-2">
          {directory.hasPrevPage && <Link className={control} href={`/staff?view=members&page=${page - 1}`}>Previous page</Link>}
          {directory.hasNextPage && <Link className={control} href={`/staff?view=members&page=${page + 1}`}>Next page</Link>}
        </nav>
      </section>}
    </div>
  </main>
}

export async function MemberActivity({ payload, user, memberID }: NonNullable<Awaited<ReturnType<typeof getStaffSession>>> & { memberID: User['id'] }) {
  const args = { user, overrideAccess: false, depth: 0, where: { member: { equals: memberID } }, sort: '-createdAt', limit: 50 } as const
  const [memberships, payouts, ledger, cycles] = await Promise.all([
    payload.find({ ...args, collection: 'memberships', depth: 1, populate: { 'reward-packages': { name: true } }, select: {
      reference: true, package: true, amountDue: true, status: true, paymentStatus: true, paymentProvider: true, paymentReference: true, paidAt: true,
    } }),
    payload.find({ ...args, collection: 'payout-requests', select: { reference: true, amount: true, status: true, createdAt: true } }),
    payload.find({ ...args, collection: 'reward-ledger', select: { reference: true, amount: true, type: true, status: true } }),
    payload.find({ ...args, collection: 'cycle-events', select: { reference: true, cycleNumber: true, status: true, verifiedPositions: true } }),
  ])
  const groups = [
    { title: 'Enrollments and payment records', records: memberships, details: memberships.docs.map((entry) => [
      entry.reference, [typeof entry.package === 'object' ? entry.package.name : 'Package', formatProgrammeAmount(entry.amountDue) + ' due', label(entry.status), `payment ${label(entry.paymentStatus)}`,
      entry.paymentProvider && label(entry.paymentProvider), entry.paymentReference && `Reference: ${entry.paymentReference}`,
      entry.paymentStatus === 'paid' && entry.paidAt && `Paid ${date(entry.paidAt)}`].filter(Boolean).join(' · '), `/admin/collections/memberships/${entry.id}`]) },
    { title: 'Payouts', records: payouts, details: payouts.docs.map((entry) => [
      entry.reference, `${formatProgrammeAmount(entry.amount)} · ${label(entry.status)} · ${date(entry.createdAt)}`, `/admin/collections/payout-requests/${entry.id}`]) },
    { title: 'Earnings and recorded allocations', records: ledger, details: ledger.docs.map((entry) => [
      entry.reference, `${formatProgrammeAmount(entry.amount)} · ${label(entry.type)} · ${label(entry.status)}`, `/admin/collections/reward-ledger/${entry.id}`]) },
    { title: 'Cycle review records', records: cycles, details: cycles.docs.map((entry) => [
      entry.reference, `Cycle ${entry.cycleNumber} · ${entry.verifiedPositions} recorded positions · ${label(entry.status)}`, `/admin/collections/cycle-events/${entry.id}`]) },
  ]
  return <div className="space-y-5">{groups.map(({ title, records, details }) => <section key={title} className="rounded-2xl bg-white p-5">
    <h2 className="text-xl font-semibold">{title} ({records.totalDocs})</h2>
    {details.length ? <ul className="mt-2 divide-y divide-[#d5dfd4]">
      {details.map(([reference, description, href]) => <li key={href}><a href={href} className="block min-h-11 rounded py-3 text-sm wrap-anywhere focus-visible:outline-2 focus-visible:outline-emerald-700">
        <strong className="text-[#173d2b] underline underline-offset-2">{reference}</strong><span className="mt-1 block text-[#43594d]">{description}</span>
      </a></li>)}
    </ul> : <p className="mt-2 text-sm text-[#43594d]">No records yet.</p>}
    {records.hasNextPage && <p className="mt-2 text-sm text-[#43594d]">Showing the latest 50 records.</p>}
  </section>)}</div>
}
