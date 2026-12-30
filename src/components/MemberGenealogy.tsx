import 'server-only'
import type { Payload } from 'payload'
import type { User } from '@/payload-types'

const idOf = (value: User['sponsor']) => value && typeof value === 'object' ? value.id : value

export async function MemberGenealogy({
  payload, viewer, member,
}: {
  payload: Payload
  viewer: NonNullable<Awaited<ReturnType<Payload['auth']>>['user']>
  member: Pick<User, 'id' | 'name' | 'sponsor'>
}) {
  const sponsorID = idOf(member.sponsor)
  const access = { collection: 'users', user: viewer, overrideAccess: false, depth: 0, select: { name: true, sponsor: true } } as const
  const [sponsor, direct] = await Promise.all([
    sponsorID == null ? null : payload.findByID({
      ...access, id: sponsorID, disableErrors: true,
      context: { memberGenealogy: { viewer: member.id, sponsor: sponsorID } },
    }),
    payload.find({
      ...access, limit: 50, sort: 'createdAt', where: { sponsor: { equals: member.id } },
      context: { memberGenealogy: { viewer: member.id, parents: [member.id] } },
    }),
  ])
  const parents = direct.docs.map(({ id }) => id)
  const indirect = parents.length ? await payload.find({
    ...access, limit: 100, sort: 'createdAt', where: { sponsor: { in: parents } },
    context: { memberGenealogy: { viewer: member.id, parents } },
  }) : null

  return (
    <section aria-label="Referral genealogy" className="rounded-[28px] bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">Referral genealogy</h2>
      <p className="mt-2 text-sm text-[#43594d]">Shows recorded sponsor relationships through two generations. It does not show verified matrix positions or reward eligibility.</p>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-[#f3f5ed] p-4"><dt className="text-sm text-[#43594d]">Sponsor</dt><dd className="mt-1 font-bold wrap-anywhere">{sponsor?.name || (sponsorID == null ? 'No sponsor recorded' : 'Sponsor unavailable')}</dd></div>
        <div className="rounded-xl bg-[#e8f4de] p-4"><dt className="text-sm text-[#43594d]">Member</dt><dd className="mt-1 font-bold wrap-anywhere">{member.name}</dd></div>
      </dl>
      <h3 className="mt-5 text-sm font-semibold">Direct referrals ({direct.totalDocs})</h3>
      {direct.docs.length ? (
        <ul className="mt-2 space-y-2">
          {direct.docs.map((node) => {
            const children = indirect?.docs.filter((child) => idOf(child.sponsor) === node.id) ?? []
            return <li key={node.id} className="rounded-xl border border-[#d5dfd4] p-3 text-sm">
              <p className="font-semibold wrap-anywhere">{node.name}</p>
              {children.length > 0 && <ul aria-label="Second-generation referrals" className="mt-2 space-y-1 border-l-2 border-[#b4c9af] pl-3">
                {children.map((child) => <li key={child.id} className="wrap-anywhere">{child.name}</li>)}
              </ul>}
            </li>
          })}
        </ul>
      ) : <p className="mt-2 text-sm text-[#43594d]">No direct referrals are recorded yet.</p>}
      {(direct.hasNextPage || indirect?.hasNextPage) && <p className="mt-3 text-sm text-[#43594d]">Showing up to 50 direct and 100 second-generation referrals.</p>}
    </section>
  )
}
