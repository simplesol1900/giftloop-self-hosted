import Link from 'next/link'
import { getPayloadClient } from '@/lib/payload'

import { formatProgrammeAmount } from '@/lib/naira'

function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`relative inline-flex shrink-0 rotate-45 items-center justify-center rounded-[5px] bg-lime-300 shadow-[0_0_24px_rgba(190,242,100,0.22)] ${
        small ? 'h-7 w-7' : 'h-9 w-9'
      }`}
      aria-hidden="true"
    >
      <span className="h-2.5 w-2.5 rounded-[2px] bg-[#071b14]" />
    </span>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      <path d="M4 10h11M11 6l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      <path d="m5 10 3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

export default async function HomePage() {
  const payload = await getPayloadClient()
  const { docs: packages } = await payload.find({
    collection: 'reward-packages',
    overrideAccess: false,
    depth: 0,
    limit: 20,
    sort: '_order',
  })
  const example = packages.find((item) => item.code === 'level-1') ?? packages[0]
  const exampleFilled = Math.floor((example?.cycleSize ?? 0) / 2)
  const exampleRemaining = (example?.cycleSize ?? 0) - exampleFilled
  const examplePercent = example ? Math.round(exampleFilled / example.cycleSize * 100) : 0

  return (
    <main className="min-h-screen overflow-hidden bg-[#071b14] text-[#f6f7ee]">
      <section className="relative isolate border-b border-white/10">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <div className="absolute -right-40 -top-72 h-[650px] w-[650px] rounded-full bg-emerald-600/20 blur-[110px]" />
          <div className="absolute -left-40 top-32 h-[430px] w-[430px] rounded-full bg-lime-300/8 blur-[120px]" />
          <div className="hero-grid absolute inset-0 opacity-30" />
        </div>

        <nav className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-6 sm:px-8">
          <a href="#" className="flex items-center gap-3" aria-label="Giftloop home">
            <BrandMark />
            <span className="text-xl font-bold tracking-[-0.03em]">giftloop</span>
          </a>
          <div className="hidden items-center gap-8 text-sm text-white/65 md:flex">
            <a className="transition hover:text-white" href="#packages">
              Packages
            </a>
            <a className="transition hover:text-white" href="#how-it-works">
              How it works
            </a>
            <a className="transition hover:text-white" href="#principles">
              Principles
            </a>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden px-3 py-2 text-sm font-semibold text-white/65 transition hover:text-white sm:block"
            >
              Sign in
            </Link>
            <Link
            href="/join"
            className="inline-flex items-center gap-2 rounded-full bg-lime-300 px-5 py-2.5 text-sm font-bold text-[#071b14] transition hover:bg-lime-200"
          >
            Join Giftloop
            <ArrowIcon />
            </Link>
          </div>
        </nav>

        <div className="mx-auto grid max-w-[1200px] gap-14 px-5 pb-20 pt-16 sm:px-8 md:pb-28 md:pt-24 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-lime-200/20 bg-lime-200/8 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-lime-200">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-300" />
              Transparent community rewards
            </div>
            <h1 className="max-w-3xl text-[clamp(3.3rem,7vw,6.7rem)] font-semibold leading-[0.91] tracking-[-0.065em]">
              Grow together.
              <span className="block font-serif italic text-lime-300">Reward clearly.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-white/58">
              A modern platform for structured community gifting, with visible package rules,
              auditable allocations, and a member-first reward ledger.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/join"
                className="inline-flex items-center gap-3 rounded-full bg-[#f6f7ee] px-6 py-3.5 text-sm font-bold text-[#071b14] transition hover:bg-white"
              >
                Create member account
                <ArrowIcon />
              </Link>
              <span className="text-xs leading-5 text-white/40">
                Participation involves risk.
                <br />
                Rewards are not guaranteed.
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -inset-10 rounded-full bg-emerald-400/8 blur-3xl" />
            <div className="relative overflow-hidden rounded-[32px] border border-white/12 bg-white/[0.065] p-5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-white/35">Member overview</p>
                  <p className="mt-1 text-lg font-semibold">Your reward journey</p>
                </div>
                <span className="rounded-full bg-lime-300/12 px-3 py-1.5 text-xs font-semibold text-lime-200">
                  Example
                </span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#0c2a20] p-5">
                  <p className="text-xs text-white/40">Current package</p>
                  <p className="mt-2 text-2xl font-semibold">{example?.name ?? 'Not configured'}</p>
                  <p className="mt-1 text-xs text-lime-300">{example ? `${exampleFilled} of ${example.cycleSize} positions` : 'No example available'}</p>
                </div>
                <div className="rounded-2xl bg-lime-300 p-5 text-[#071b14]">
                  <p className="text-xs text-[#071b14]/55">Configured cycle reward</p>
                  <p className="mt-2 text-xl font-bold sm:text-2xl">
                    {example ? formatProgrammeAmount(example.cycleReward) : '—'}
                  </p>
                  <p className="mt-1 text-xs font-medium">Not a guaranteed payout</p>
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-white/10 p-5">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-white/40">Cycle progress</p>
                    <p className="mt-1 text-sm font-semibold">{example ? `${exampleRemaining} positions remaining` : 'No sample progress'}</p>
                  </div>
                  <p className="text-sm font-semibold text-lime-300">{examplePercent}%</p>
                </div>
                <div className="mt-4 h-2 rounded-full bg-white/10">
                  <div className="h-2 rounded-full bg-lime-300" style={{ width: `${examplePercent}%` }} />
                </div>
                <div className="mt-5 flex items-center -space-x-2">
                  {['JD', 'KM', 'AB', 'TS', 'NL', 'YO'].slice(0, exampleFilled).map((initials, index) => (
                    <span
                      key={initials}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#102d23] text-[9px] font-bold text-[#071b14]"
                      style={{ backgroundColor: ['#bef264', '#f8d57e', '#a7f3d0'][index % 3] }}
                    >
                      {initials}
                    </span>
                  ))}
                  <span className="pl-4 text-xs text-white/35">verified positions</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="packages" className="bg-[#f4f4eb] px-5 py-24 text-[#102019] sm:px-8 md:py-32">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Package ladder</p>
              <h2 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-0.045em] sm:text-6xl">
                One clear path,
                <span className="font-serif italic text-emerald-700"> {packages.length ? `${packages.length} levels.` : ' at your pace.'}</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[#102019]/55">
              Each level lists its checkout price and qualifying positions per cycle. A referral alone does not earn a payout.
            </p>
          </div>

          {packages.length > 0 ? (
            <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((item, index) => (
                <article
                  key={item.id}
                  className={`group relative overflow-hidden rounded-[28px] border p-7 transition duration-300 hover:-translate-y-1 ${
                    index === 1
                      ? 'border-[#123c2d] bg-[#123c2d] text-white shadow-xl shadow-emerald-950/10'
                      : 'border-[#102019]/10 bg-white text-[#102019]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold uppercase tracking-[0.15em] ${
                        index === 1 ? 'text-lime-300' : 'text-emerald-700'
                      }`}
                    >
                      Stage {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full ${
                        index === 1 ? 'bg-lime-300 text-[#071b14]' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <ArrowIcon />
                    </span>
                  </div>
                  <h3 className="mt-7 text-3xl font-semibold tracking-[-0.04em]">{item.name}</h3>
                  <div className="mt-2 flex flex-wrap items-end gap-x-2">
                    <span className="text-[clamp(1.75rem,3.5vw,3rem)] font-semibold tracking-[-0.055em]">
                      {formatProgrammeAmount(item.entryAmount)}
                    </span>
                    <span className={`pb-1.5 text-xs ${index === 1 ? 'text-white/45' : 'text-black/40'}`}>
                      entry
                    </span>
                  </div>
                  <div
                    className={`my-7 h-px ${index === 1 ? 'bg-white/12' : 'bg-[#102019]/10'}`}
                  />
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-center gap-3">
                      <span className="text-emerald-500">
                        <CheckIcon />
                      </span>
                      {item.cycleSize} qualifying positions per cycle{item.cycleReward > 0 ? ` · ${formatProgrammeAmount(item.cycleReward)} configured reward` : ''}
                    </li>
                    {([
                      ['rejoin allocation', item.rejoinAmount],
                      ['maintenance allocation', item.maintenanceAmount],
                      ['cashback allocation', item.cashbackAmount],
                      ['upgrade allocation', item.upgradeAmount],
                    ] as const).filter(([, amount]) => amount > 0).map(([label, amount]) => (
                      <li key={label} className="flex items-center gap-3">
                        <span className="text-emerald-500"><CheckIcon /></span>
                        <span>{formatProgrammeAmount(amount)} {label}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-14 rounded-[28px] border border-dashed border-[#102019]/20 bg-white p-10 text-center">
              <h3 className="text-xl font-semibold">Package configuration is being prepared.</h3>
              <p className="mt-2 text-sm text-black/60">Check back for available reward packages.</p>
            </div>
          )}
        </div>
      </section>

      <section id="how-it-works" className="bg-[#d9ff91] px-5 py-24 text-[#071b14] sm:px-8 md:py-32">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">How it works</p>
              <h2 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-6xl">
                Every movement has a record.
              </h2>
            </div>
            <div className="grid gap-px overflow-hidden rounded-[28px] bg-[#071b14]/15 sm:grid-cols-2">
              {[
                ['01', 'Choose a package', 'Start at a level that fits your circumstances and review every allocation before joining.'],
                ['02', 'Share your referral', 'Your unique code connects verified members to the correct sponsor relationship.'],
                ['03', 'Complete a cycle', 'Progress is based on verified positions, with each ledger event time-stamped and reviewable.'],
                ['04', 'Allocate transparently', 'Cashback, rejoin, maintenance and upgrade amounts are separated in the ledger.'],
              ].map(([number, title, copy]) => (
                <div key={number} className="bg-[#d9ff91] p-7 sm:p-9">
                  <span className="text-xs font-bold text-emerald-800">{number}</span>
                  <h3 className="mt-8 text-xl font-semibold tracking-[-0.025em]">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#071b14]/58">{copy}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="principles" className="bg-[#071b14] px-5 py-24 sm:px-8 md:py-28">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid gap-12 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <BrandMark small />
              <h2 className="mt-7 text-3xl font-semibold tracking-[-0.04em]">Built for trust, not hype.</h2>
            </div>
            <div className="grid gap-8 sm:grid-cols-3 lg:col-span-2">
              {[
                ['Auditable', 'Immutable reward records make each allocation easy to review.'],
                ['Member-owned', 'Profiles and financial activity are private by default.'],
                ['Responsible', 'Clear risks, no earnings guarantees, and manual compliance review.'],
              ].map(([title, copy]) => (
                <div key={title} className="border-t border-white/15 pt-5">
                  <h3 className="font-semibold text-lime-300">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-white/45">{copy}</p>
                </div>
              ))}
            </div>
          </div>
          <footer className="mt-20 flex flex-col justify-between gap-4 border-t border-white/10 pt-7 text-xs text-white/35 sm:flex-row">
            <p>Giftloop reward platform concept</p>
            <p>Review local direct-selling, tax, securities, and consumer-protection rules before launch.</p>
          </footer>
        </div>
      </section>
    </main>
  )
}
