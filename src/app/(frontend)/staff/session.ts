import 'server-only'

import { headers } from 'next/headers'
import { getPayloadClient } from '@/lib/payload'

export async function getStaffSession() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user?.collection === 'admins' && payload.config.admin.user === user.collection
    ? { payload, user }
    : null
}
