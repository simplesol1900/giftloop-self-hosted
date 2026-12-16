import Link from 'next/link'
import type { SanitizedPermissions } from 'payload'
import './theme.css'

function Mark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="giftloop-admin-mark">
      <g transform="rotate(45 32 32)">
        <rect x="12" y="12" width="40" height="40" rx="6" fill="#bef264" />
        <rect x="26.5" y="26.5" width="11" height="11" rx="2" fill="#071b14" />
      </g>
    </svg>
  )
}

export function AdminIcon() {
  return <span role="img" aria-label="Giftloop"><Mark /></span>
}

export function AdminSidebarBrand() {
  return (
    <Link className="giftloop-sidebar-home" href="/admin" aria-label="Giftloop admin dashboard">
      <Mark />
      <span><strong>giftloop</strong><span>Staff workspace</span></span>
    </Link>
  )
}

export function AdminLogo() {
  return (
    <div className="giftloop-login-brand">
      <div className="giftloop-admin-wordmark"><Mark /><span>giftloop</span></div>
      <div className="giftloop-login-message">
        <p className="giftloop-admin-kicker">Administration</p>
        <p className="giftloop-login-display">Community rewards.<em>Clear oversight.</em></p>
        <p>Manage members, review reward cycles, and oversee payouts in one place.</p>
      </div>
    </div>
  )
}

export function AdminLoginIntro() {
  return (
    <div className="giftloop-login-intro">
      <p className="giftloop-admin-kicker">Staff access</p>
      <h1>Sign in to Giftloop</h1>
      <p>Continue to your organization’s sign-in page using your authorized staff account.</p>
      <Link className="giftloop-site-return" href="/">← Back to Giftloop</Link>
    </div>
  )
}

const shortcuts = [
  { slug: 'memberships', label: 'Enrollments', detail: 'Review package memberships.', icon: 'M4 5h16v14H4zM8 10h8m-8 4h5' },
  { slug: 'cycle-events', label: 'Cycle events', detail: 'Review and approve cycles.', icon: 'M20 7v5h-5M4 17v-5h5m-4 0a7 7 0 0 1 12-5l3 5m-16 0 3 5a7 7 0 0 0 12-5' },
  { slug: 'reward-ledger', label: 'Reward ledger', detail: 'Inspect recorded allocations.', icon: 'M5 4h14v16H5zM9 8h6m-6 4h6m-6 4h4' },
  { slug: 'payout-requests', label: 'Payout requests', detail: 'Review cashback requests.', icon: 'M3 6h18v12H3zM3 10h18m-13 4h3' },
] as const

export function AdminOverview({ permissions }: { permissions?: SanitizedPermissions }) {
  const visible = shortcuts.filter(({ slug }) => permissions?.collections?.[slug]?.read)

  return (
    <section className="giftloop-overview" aria-labelledby="giftloop-overview-title">
      <div className="giftloop-overview-hero">
        <p className="giftloop-admin-kicker">Giftloop administration</p>
        <h1 id="giftloop-overview-title">Operations overview</h1>
        <p>Manage the rewards programme, from member enrollment to payout review.</p>
        <a className="giftloop-console-link" href="/staff">Open Giftloop Staff Console →</a>
        <div className="giftloop-overview-mark" aria-hidden="true"><Mark /></div>
      </div>
      {visible.length > 0 && (
        <nav className="giftloop-shortcuts" aria-label="Operations shortcuts">
          {visible.map(({ slug, label, detail, icon }) => (
            <Link className="giftloop-shortcut" href={`/admin/collections/${slug}`} key={slug} aria-label={label} aria-describedby={`giftloop-shortcut-${slug}`}>
              <span className="giftloop-shortcut-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
              </span>
              <span><strong>{label}</strong><span id={`giftloop-shortcut-${slug}`}>{detail}</span></span>
              <svg className="giftloop-shortcut-arrow" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 10h11m-5-5 5 5-5 5" /></svg>
            </Link>
          ))}
        </nav>
      )}
    </section>
  )
}
