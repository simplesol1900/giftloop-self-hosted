import 'server-only'
import type { UIFieldServerProps } from 'payload'
import { MemberGenealogy } from '@/components/MemberGenealogy'
import { MemberActivity } from '@/app/(frontend)/staff/MemberRecords'

export async function AdminMemberProfile({ id, req, payload }: UIFieldServerProps) {
  const { user } = req
  if (id == null || user?.collection !== 'admins' || payload.config.admin.user !== user.collection) return null

  const member = await payload.findByID({
    collection: 'users',
    id,
    req,
    user,
    overrideAccess: false,
    disableErrors: true,
    depth: 0,
    select: { name: true, sponsor: true },
  })
  if (!member) return null

  return (
    <section aria-label="Member activity and genealogy">
      <h2>Member activity and genealogy</h2>
      <p>Read-only records for this member. Payment references are shown as recorded; they are not new receipts.</p>
      <p><a href={`/staff?view=members&member=${encodeURIComponent(member.id)}`}>Open this member in the Staff Console</a></p>
      <MemberGenealogy payload={payload} viewer={user} member={member} />
      <MemberActivity payload={payload} user={user} memberID={member.id} />
    </section>
  )
}
