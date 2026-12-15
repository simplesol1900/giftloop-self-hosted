import 'server-only'

import { cookies } from 'next/headers'
import type { User } from '@/payload-types'
import { getPayloadClient } from '@/lib/payload'

const SESSION_COOKIE = 'app-session'
const SESSION_MAX_AGE = 2 * 60 * 60

type AppUser = User & { collection: 'users' }

export function createAppAuth(appUserCollection: 'users') {
  async function setSession(token: string) {
    const cookieStore = await cookies()
    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      maxAge: SESSION_MAX_AGE,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  }

  return {
    async currentUser(): Promise<AppUser | null> {
      const token = (await cookies()).get(SESSION_COOKIE)?.value
      if (!token) return null

      const payload = await getPayloadClient()
      const authHeaders = new Headers({ Authorization: `JWT ${token}` })
      const { user } = await payload.auth({ headers: authHeaders })
      if (!user || user.collection !== appUserCollection) return null
      return user as AppUser
    },

    async login(email: string, password: string) {
      const payload = await getPayloadClient()
      const result = await payload.login({
        collection: appUserCollection,
        overrideAccess: false,
        data: { email, password },
      })
      if (!result.token || !result.user) throw new Error('Invalid email or password.')
      await setSession(result.token)
      return result.user as AppUser
    },

    async logout() {
      const cookieStore = await cookies()
      cookieStore.delete(SESSION_COOKIE)
    },
  }
}

export const appAuth = createAppAuth('users')
