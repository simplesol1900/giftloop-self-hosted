import type { Metadata } from 'next'
import Link from 'next/link'
import { Fragment } from 'react'
import { formatProgrammeAmount } from '@/lib/naira'
import { ReviewForm } from './ReviewForm'
import { StaffSignOut } from './StaffSignOut'
import { MemberRecords } from './MemberRecords'
import { getStaffSession } from './session'

export const metadata: Metadata = {
  title: 'Staff Console · Giftloop',
  robots: { index: false, follow: false },
}

const sections = [
  { slug: 'memberships', label: 'Enrollments', metric: 'Pending enrollments', detail: 'Verify offline payments to activate new enrollments or the next eligible package. Paystack enrollments activate only after provider confirmation.', states: ['pending', 'active', 'completed', 'paused'], pendingOnly: true, icon: 'M4 5h16v14H4zM8 10h8m-8 4h5' },
  { slug: 'cycle-events', label: 'Cycle reviews', metric: 'Cycles awaiting review', detail: 'Review pending cycles and record approval or rejection.', states: ['pending', 'approved', 'rejected'], pendingOnly: true, icon: 'M20 7v5h-5M4 17v-5h5m-4 0a7 7 0 0 1 12-5l3 5m-16 0 3 5a7 7 0 0 0 12-5' },
  { slug: 'payout-requests', label: 'Payout requests', metric: 'Pending payout requests', detail: 'Monitor payout amounts and processing status.', states: ['pending', 'approved', 'processing', 'paid', 'failed', 'rejected'], pendingOnly: true, icon: 'M3 6h18v12H3zM3 10h18m-13 4h3' },
  { slug: 'reward-ledger', label: 'Reward ledger', metric: 'Ledger entries', detail: 'Inspect recorded rewards and allocations.', states: ['pending', 'approved', 'reversed'], pendingOnly: false, icon: 'M5 4h14v16H5zM9 8h6m-6 4h6m-6 4h4' },
] as const

type Section = (typeof sections)[number]
type Search = Record<string, string | string[] | undefined>

const pageSize = 12
const numberFormat = new Intl.NumberFormat('en-NG')
const dateFormat = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' })
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#427038]'
const secondary = `inline-flex min-h-11 items-center justify-center rounded-lg border border-[#ccd9cd] bg-white px-4 text-sm font-bold hover:bg-[#edf3e8] ${focus}`

function staffUrl(section: Section['slug'], status?: string, page = 1) {
  const query = new URLSearchParams({ view: section })
  if (status) query.set('status', status)
  if (page > 1) query.set('page', String(page))
  return `/staff?${query}`
}

function Icon({ path }: { path: string }) {
  return <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

function Wordmark() {
  return (
    <div className="flex items-center gap-3">
      <svg className="size-9 shrink-0" viewBox="0 0 64 64" aria-hidden="true">
        <g transform="rotate(45 32 32)">
          <rect x="12" y="12" width="40" height="40" rx="6" fill="#bef264" />
          <rect x="26.5" y="26.5" width="11" height="11" rx="2" fill="#071b14" />
        </g>
      </svg>
      <span className="text-[27px] leading-none font-bold tracking-[-.065em] text-white">giftloop</span>
    </div>
  )
}

function LoopArt() {
  return (
    <svg viewBox="0 0 300 270" aria-hidden="true" className="pointer-events-none absolute -right-8 -bottom-16 hidden h-80 w-auto text-[#bef264] sm:block">
      {[0, 16, 32, 48, 64].map((offset) => (
        <rect key={offset} x={54 + offset / 2} y={39 + offset / 2} width={192 - offset} height={192 - offset} rx="19" transform="rotate(45 150 135)" fill="none" stroke="currentColor" strokeOpacity=".35" />
      ))}
      <circle cx="150" cy="44" r="4" fill="currentColor" />
      <circle cx="241" cy="135" r="4" fill="currentColor" />
    </svg>
  )
}

function StaffEntry() {
  return (
    <main className="grid min-h-svh place-items-center bg-[#eff3ec] p-4 sm:p-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#cdd9cc] bg-white shadow-sm md:grid-cols-2">
        <div className="relative isolate overflow-hidden bg-[#0a261b] p-7 text-white sm:p-10">
          <Wordmark />
          <p className="relative mt-12 max-w-xs font-serif text-5xl leading-[.94] tracking-tight sm:text-6xl">Community rewards.<br /><em className="text-[#bef264]">Clear oversight.</em></p>
          <LoopArt />
        </div>
        <div className="self-center p-7 text-[#0a261b] sm:p-10">
          <p className="text-sm font-bold tracking-[.13em] text-[#365b46] uppercase">Authorized staff only</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Staff sign-in</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#43594d]">Use your existing Giftloop staff account. Member accounts can’t access this workspace.</p>
          <a href="/admin/login?redirect=%2Fstaff" className={`mt-7 flex min-h-12 items-center justify-between gap-3 rounded-xl bg-[#bef264] px-4 text-sm font-bold text-[#071b14] hover:bg-[#b2e84f] ${focus}`}>
            Continue to staff sign-in <Icon path="M4 12h15m-6-6 6 6-6 6" />
          </a>
          <Link href="/" className={`mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#315940] underline underline-offset-4 ${focus}`}>Back to Giftloop</Link>
        </div>
      </div>
    </main>
  )
}

async function loadOperations(
  { payload, user }: NonNullable<Awaited<ReturnType<typeof getStaffSession>>>,
  section: Section,
  status: string | undefined,
  page: number,
) {
  const access = { overrideAccess: false, user } as const
  const list = {
    ...access,
    sort: ['-createdAt', '-id'],
    page,
    limit: pageSize,
    where: status ? { status: { equals: status } } : undefined,
  }
  const base = { reference: true, status: true, createdAt: true, updatedAt: true } as const
  const loadRecords = () => {
    switch (section.slug) {
      case 'memberships':
        return payload.find({ ...list, depth: 1, populate: { 'reward-packages': { name: true } }, collection: section.slug, select: { ...base, package: true, amountDue: true, paymentStatus: true, paymentProvider: true } })
      case 'cycle-events':
        return payload.find({ ...list, depth: 0, collection: section.slug, select: { ...base, cycleNumber: true, verifiedPositions: true } })
      case 'payout-requests':
        return payload.find({ ...list, depth: 0, collection: section.slug, select: { ...base, amount: true } })
      case 'reward-ledger':
        return payload.find({ ...list, depth: 0, collection: section.slug, select: { ...base, amount: true, type: true } })
    }
  }
  const [counts, records] = await Promise.all([
    Promise.all(sections.map(({ slug, pendingOnly }) => payload.count({
      collection: slug,
      ...access,
      where: pendingOnly ? { status: { equals: 'pending' } } : undefined,
    }))),
    loadRecords(),
  ])
  return { counts, records }
}

type RecordRow = Awaited<ReturnType<typeof loadOperations>>['records']['docs'][number]

function recordDetail(record: RecordRow) {
  if ('paymentStatus' in record) {
    const tier = typeof record.package === 'object' ? record.package?.name : null
    return [tier, formatProgrammeAmount(record.amountDue), `Payment ${record.paymentStatus}`].filter(Boolean).join(' · ')
  }
  if ('verifiedPositions' in record) return `Cycle ${record.cycleNumber} · ${record.verifiedPositions} verified positions`
  if ('type' in record) return `${formatProgrammeAmount(record.amount)} · ${record.type.replaceAll('-', ' ')}`
  return 'amount' in record ? formatProgrammeAmount(record.amount) : null
}

function reviewMode(record: RecordRow) {
  if (record.status !== 'pending') return null
  if ('verifiedPositions' in record) return 'cycle'
  if ('paymentStatus' in record && (!record.paymentProvider || record.paymentProvider === 'manual') &&
    (record.paymentStatus === 'pending' || record.paymentStatus === 'failed')) return 'transfer'
  return null
}

export default async function StaffPage({ searchParams }: { searchParams: Promise<Search> }) {
  const session = await getStaffSession()
  if (!session) return <StaffEntry />

  const params = await searchParams
  const page = typeof params.page === 'string' && /^[1-9]\d{0,5}$/.test(params.page) ? Number(params.page) : 1
  if (params.view === 'members') {
    const memberID = typeof params.member === 'string' && /^[\w-]{1,128}$/.test(params.member) ? params.member : undefined
    return <MemberRecords session={session} memberID={memberID} page={page} />
  }
  const section = sections.find(({ slug }) => slug === params.view) ?? sections[0]
  const states: readonly string[] = section.states
  const status = typeof params.status === 'string' && states.includes(params.status) ? params.status : undefined
  const data = await loadOperations(session, section, status, page).catch(() => null)

  return (
    <div className="min-h-svh bg-[#f1f4ee] text-[#0c271c] lg:grid lg:grid-cols-[226px_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col bg-[#0a241a] px-4 pt-5 pb-4 text-white lg:px-5 lg:py-7">
        <div className="px-2"><Wordmark /></div>
        <p className="mt-5 px-2 text-sm font-bold text-[#c3d8c9] lg:mt-12">Operations</p>
        <nav aria-label="Staff sections" className="mt-2 grid gap-1 sm:grid-cols-4 lg:grid-cols-1">
          {sections.map(({ slug, label, icon }) => (
            <Link key={slug} href={staffUrl(slug)} prefetch={false} aria-current={slug === section.slug ? 'page' : undefined}
              className={`flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg px-2 text-sm font-bold focus-visible:outline-[#bef264] ${slug === section.slug ? 'bg-[#bef264] text-[#0a241a]' : 'text-[#e0ece3] hover:bg-[#214235]'}`}>
              <Icon path={icon} />{label}
            </Link>
          ))}
          <Link href="/staff?view=members" className={`inline-flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-bold text-[#e0ece3] hover:bg-[#214235] ${focus}`}>
            <Icon path="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m22 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8" /> Members
          </Link>
        </nav>
        <div className="mt-4 border-t border-[#345447] pt-2 lg:mt-auto lg:pt-4">
          <StaffSignOut>
            <Icon path="M11 4H5v16h6m-1-8h10m-4-4 4 4-4 4" />
          </StaffSignOut>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-7xl min-w-0 px-4 pt-5 pb-10 sm:px-8 lg:pt-7">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold">Staff console</p>
          <span className="rounded-full border border-[#c5d8ca] bg-[#e4f0e4] px-3 py-1 text-xs font-bold text-[#254d36]">Staff access</span>
        </header>
        <section className="relative isolate overflow-hidden rounded-2xl bg-[#0d3021] px-6 py-8 text-white sm:px-9 sm:py-10">
          <LoopArt />
          <div className="relative">
            <p className="text-sm font-bold tracking-[.14em] text-[#bef264] uppercase">Giftloop operations</p>
            <h1 className="mt-2 font-serif text-5xl leading-none tracking-tight sm:text-6xl">Programme overview</h1>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#e1efe2]">Track enrollments, reward activity, and payouts in one staff workspace.</p>
          </div>
        </section>
        {!data ? (
          <section className="mt-5 rounded-2xl border border-[#d5dfd4] bg-white p-6">
            <h2 className="text-xl font-bold">Records are temporarily unavailable</h2>
            <p className="mt-2 text-sm text-[#43594d]">Try again to reload the latest programme activity.</p>
            <a href={staffUrl(section.slug, status, page)} className={`${secondary} mt-4`}>Try again</a>
          </section>
        ) : (
          <>
            <div aria-label="Programme totals" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {sections.map((item, index) => (
                <Link key={item.slug} prefetch={false} href={staffUrl(item.slug, item.pendingOnly ? 'pending' : undefined)}
                  className={`group min-w-0 rounded-xl border border-[#d5dfd4] bg-white p-4 hover:border-[#5b885f] ${focus}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#e7f0e4] p-2 text-[#264f38]"><Icon path={item.icon} /></span>
                    <span className="text-[#386147]" aria-hidden="true">↗</span>
                  </div>
                  <p className="mt-3 text-3xl leading-none font-bold tracking-tight tabular-nums">{numberFormat.format(data.counts[index].totalDocs)}</p>
                  <p className="mt-2 text-sm font-semibold text-[#43594d]">{item.metric}</p>
                </Link>
              ))}
            </div>
            <section aria-labelledby="records-title" className="mt-5 rounded-2xl border border-[#d5dfd4] bg-white">
              <div className="px-4 pt-5 sm:px-6">
                <h2 id="records-title" className="text-2xl font-bold tracking-tight">{section.label}</h2>
                <p className="mt-1 text-sm text-[#43594d]">{section.detail}</p>
                <nav aria-label="Filter by status" className="mt-3 flex flex-wrap gap-1.5 pb-4">
                  {[undefined, ...states].map((state) => (
                    <Link key={state ?? 'all'} prefetch={false} href={staffUrl(section.slug, state)} aria-current={state === status ? 'true' : undefined}
                      className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-bold capitalize ${state === status ? 'bg-[#174630] text-white' : 'bg-[#eff4ed] text-[#274c37] hover:bg-[#e2eddf]'} ${focus}`}>
                      {state ?? 'All statuses'}
                    </Link>
                  ))}
                </nav>
              </div>
              {data.records.docs.length > 0 ? (
                <table className="w-full table-fixed border-collapse text-left text-sm">
                  <thead className="border-y border-[#d5dfd4] bg-[#f4f7f2] text-[#43594d]">
                    <tr><th scope="col" className="w-[40%] py-3 pl-4 sm:pl-6">Reference</th><th scope="col" className="w-[26%] px-1 py-3">Status</th><th scope="col" className="py-3 pr-4 text-right sm:pr-6">Created</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e9e0]">
                    {data.records.docs.map((record) => {
                      const mode = reviewMode(record)
                      return <Fragment key={record.id}>
                      <tr>
                        <th scope="row" className="py-3 pr-2 pl-4 font-semibold wrap-anywhere sm:pl-6">
                          {record.reference}
                          <span className="mt-1 block font-normal text-[#43594d]">{recordDetail(record)}</span>
                        </th>
                        <td className="px-1 py-3"><span className="inline-block max-w-full rounded-md bg-[#e7f0e4] px-1.5 py-1 text-xs font-bold text-[#264f38] capitalize wrap-anywhere">{record.status}</span></td>
                        <td className="py-3 pr-4 text-right text-[#43594d] sm:pr-6">{record.createdAt ? dateFormat.format(new Date(record.createdAt)) : '—'}</td>
                      </tr>
                      {mode && (
                        <tr><td colSpan={3} className="bg-[#f4f7f2] px-4 py-1 sm:px-6">
                          <ReviewForm key={record.updatedAt} id={String(record.id)} reference={record.reference} revision={record.updatedAt} mode={mode} />
                        </td></tr>
                      )}
                      </Fragment>
                    })}
                  </tbody>
                </table>
              ) : <p className="border-t border-[#d5dfd4] px-4 py-8 text-sm text-[#43594d] sm:px-6">No records on this page. {status ? 'Choose another status to see more results.' : 'New records will appear here as they’re created.'}</p>}
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5dfd4] px-4 py-3 text-sm text-[#43594d] sm:px-6">
                <p>{numberFormat.format(data.records.totalDocs)} matching records</p>
                <div className="flex flex-wrap gap-2">
                  {page > data.records.totalPages && page > 1 && <Link href={staffUrl(section.slug, status)} prefetch={false} className={secondary}>First page</Link>}
                  {data.records.prevPage && page <= data.records.totalPages && <Link href={staffUrl(section.slug, status, data.records.prevPage)} prefetch={false} className={secondary}>Previous</Link>}
                  {data.records.nextPage && <Link href={staffUrl(section.slug, status, data.records.nextPage)} prefetch={false} className={secondary}>Next</Link>}
                </div>
              </footer>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
