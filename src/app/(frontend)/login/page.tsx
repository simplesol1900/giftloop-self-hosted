import Link from 'next/link'
import { redirect } from 'next/navigation'
import AppBrand from '@/components/AppBrand'
import { appAuth } from '@/lib/app-auth'
import { loginAction } from '../actions'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  if (await appAuth.currentUser()) redirect('/dashboard')
  const { error } = await searchParams

  return (
    <main className="grid min-h-screen bg-[#f4f4eb] text-[#102019] lg:grid-cols-2">
      <section className="flex min-h-screen flex-col px-6 py-7 sm:px-12 lg:px-16">
        <AppBrand dark />
        <div className="my-auto w-full max-w-md py-16">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Member access</p>
          <h1 className="mt-4 text-5xl font-semibold tracking-[-0.055em]">Welcome back.</h1>
          <p className="mt-4 text-sm leading-6 text-black/55">
            Sign in to view your enrollments, allocations, and payout requests.
          </p>

          {error && (
            <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <form action={loginAction} className="mt-8 space-y-5">
            <label className="block text-sm font-semibold">
              Email address
              <input
                className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-4 py-3.5 outline-none transition focus:border-emerald-700"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </label>
            <label className="block text-sm font-semibold">
              Password
              <input
                className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-4 py-3.5 outline-none transition focus:border-emerald-700"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button className="w-full rounded-full bg-[#0b3b2d] px-6 py-4 text-sm font-bold text-white transition hover:bg-emerald-800">
              Sign in
            </button>
          </form>
          <p className="mt-7 text-sm text-black/50">
            New to Giftloop?{' '}
            <Link className="font-bold text-emerald-800" href="/join">
              Create an account
            </Link>
          </p>
        </div>
      </section>
      <aside className="relative hidden overflow-hidden bg-[#071b14] p-16 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="hero-grid absolute inset-0 opacity-50" />
        <div className="relative">
          <p className="font-serif text-5xl italic leading-tight text-lime-300">
            Every allocation.
            <br />
            One clear ledger.
          </p>
          <p className="mt-6 max-w-md text-sm leading-7 text-white/50">
            Your app session is separate from the CMS admin workspace and only exposes records
            owned by your member account.
          </p>
        </div>
      </aside>
    </main>
  )
}
