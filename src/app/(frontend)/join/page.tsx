import Link from 'next/link'
import { redirect } from 'next/navigation'
import AppBrand from '@/components/AppBrand'
import { appAuth } from '@/lib/app-auth'
import { signupAction } from '../actions'

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ref?: string }>
}) {
  if (await appAuth.currentUser()) redirect('/dashboard')
  const { error, ref } = await searchParams

  return (
    <main className="min-h-screen bg-[#071b14] px-5 py-6 text-white sm:px-8">
      <div className="mx-auto max-w-[1120px]">
        <AppBrand />
        <div className="grid gap-12 py-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:py-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-lime-300">Create account</p>
            <h1 className="mt-5 text-5xl font-semibold leading-[0.95] tracking-[-0.06em] sm:text-7xl">
              Start with
              <span className="block font-serif italic text-lime-300">clarity.</span>
            </h1>
            <p className="mt-7 max-w-md text-sm leading-7 text-white/50">
              Create your member profile first. Package enrollment and payments are separate
              steps, and every request remains pending until reviewed.
            </p>
            <ul className="mt-9 space-y-3 text-sm text-white/65">
              <li>Private member-owned financial records</li>
              <li>Unique referral code after registration</li>
              <li>Administrator-reviewed enrollments and cycles</li>
            </ul>
          </div>

          <div className="rounded-[32px] bg-[#f4f4eb] p-6 text-[#102019] shadow-2xl shadow-black/20 sm:p-10">
            <h2 className="text-3xl font-semibold tracking-[-0.04em]">Member details</h2>
            {error && (
              <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}
            <form action={signupAction} className="mt-7 grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold sm:col-span-2">
                Full name
                <input
                  className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-4 py-3.5 outline-none focus:border-emerald-700"
                  name="name"
                  autoComplete="name"
                  required
                />
              </label>
              <label className="block text-sm font-semibold sm:col-span-2">
                Email address
                <input
                  className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-4 py-3.5 outline-none focus:border-emerald-700"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
              <label className="block text-sm font-semibold">
                Password
                <input
                  className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-4 py-3.5 outline-none focus:border-emerald-700"
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
              <label className="block text-sm font-semibold">
                Confirm password
                <input
                  className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-4 py-3.5 outline-none focus:border-emerald-700"
                  name="confirmPassword"
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
              <label className="block text-sm font-semibold sm:col-span-2">
                Referral code <span className="font-normal text-black/40">(optional)</span>
                <input
                  className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-4 py-3.5 uppercase outline-none focus:border-emerald-700"
                  name="referralCode"
                  defaultValue={ref ?? ''}
                />
              </label>
              <p className="text-xs leading-5 text-black/45 sm:col-span-2">
                Creating an account does not guarantee rewards or activate a paid membership.
              </p>
              <button className="rounded-full bg-lime-300 px-6 py-4 text-sm font-bold text-[#071b14] transition hover:bg-lime-200 sm:col-span-2">
                Create member account
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-black/50">
              Already registered?{' '}
              <Link className="font-bold text-emerald-800" href="/login">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
