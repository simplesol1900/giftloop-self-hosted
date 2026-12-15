'use client'

import Link from 'next/link'

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#071b14] px-6 text-white">
      <div className="max-w-md text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-lime-300">Dashboard error</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em]">We could not load your records.</h1>
        <p className="mt-4 text-sm leading-6 text-white/50">
          Try again. If the problem continues, sign out from the dashboard header and contact support.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <button
            onClick={reset}
            className="rounded-full bg-lime-300 px-5 py-3 text-sm font-bold text-[#071b14]"
          >
            Try again
          </button>
          <Link className="rounded-full border border-white/15 px-5 py-3 text-sm font-bold" href="/">
            Go home
          </Link>
        </div>
      </div>
    </main>
  )
}
