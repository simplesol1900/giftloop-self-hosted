import 'server-only'
import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import styles from './MemberGenealogy.module.css'

const idOf = (value: User['sponsor']) => value && typeof value === 'object' ? value.id : value

function PersonNode({ name, label, featured = false }: { name: string; label: string; featured?: boolean }) {
  return (
    <div className={featured ? `${styles.node} ${styles.featured}` : styles.node}>
      <span className={styles.avatar} aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" strokeLinecap="round" />
        </svg>
      </span>
      <div className={styles.nodeText}>
        <span className={styles.role}>{label}</span>
        <strong>{name}</strong>
      </div>
    </div>
  )
}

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
  const childrenBySponsor = new Map<string, NonNullable<typeof indirect>['docs']>()
  for (const child of indirect?.docs ?? []) {
    const parent = String(idOf(child.sponsor))
    const children = childrenBySponsor.get(parent) ?? []
    children.push(child)
    childrenBySponsor.set(parent, children)
  }

  return (
    <section aria-label="Referral genealogy" className="rounded-[28px] bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">Referral genealogy</h2>
      <figure className={styles.diagram} aria-label="Sponsor and referral tree">
        <figcaption className={styles.caption}>
          Lines connect each sponsor to the people they referred. This tree does not show verified matrix positions or reward eligibility.
        </figcaption>
        <ul aria-label="Sponsor and member" className={styles.root}>
          <li><PersonNode name={sponsor?.name || (sponsorID == null ? 'No sponsor recorded' : 'Sponsor unavailable')} label="Sponsor" /></li>
          <li>
            <div className={styles.spine} aria-hidden="true" />
            <PersonNode name={member.name} label={viewer.collection === 'users' && viewer.id === member.id ? 'Your account' : 'Selected member'} featured />
            {direct.docs.length ? (
              <ul className={styles.branches} aria-label={`Direct referrals (${direct.totalDocs})`}>
                {direct.docs.map((node) => {
                  const children = childrenBySponsor.get(String(node.id)) ?? []
                  return <li key={node.id}>
                    <PersonNode name={node.name} label="Direct referral" />
                    {children.length > 0 && <ul className={styles.branches} aria-label={`Second-generation referrals through ${node.name}`}>
                      {children.map((child) => <li key={child.id}><PersonNode name={child.name} label="Second-generation referral" /></li>)}
                    </ul>}
                  </li>
                })}
              </ul>
            ) : <p className={styles.note}>No direct referrals are recorded yet.</p>}
          </li>
        </ul>
        {(direct.hasNextPage || indirect?.hasNextPage) && <p className={styles.note}>Showing {direct.docs.length} of {direct.totalDocs} direct referrals and up to 100 second-generation referrals across those branches.</p>}
      </figure>
    </section>
  )
}
