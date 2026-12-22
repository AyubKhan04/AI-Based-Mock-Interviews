import { Link } from 'react-router-dom'

/** The brand mark: a speech bubble with a tick. Same drawing as public/icon.svg (the tab icon, which follows the browser or device light/dark setting). */
export function Logo({ to = '/', small = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 font-display text-[17px] font-semibold tracking-tight text-slate-900">
      <svg width={small ? 26 : 30} height={small ? 26 : 30} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" style={{ fill: 'var(--accent)' }} />
        <path d="M9 11.5a3.5 3.5 0 0 1 3.5-3.5h7A3.5 3.5 0 0 1 23 11.5v5a3.5 3.5 0 0 1-3.5 3.5H15l-4 3.5V20.3A3.5 3.5 0 0 1 9 16.5z" style={{ fill: 'var(--paper)' }} />
        <path d="M13 13.8l2 2 4-4" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--ink)' }} />
      </svg>
      <span>Mock Interview <span className="text-gradient">Coach</span></span>
    </Link>
  )
}

/** Title block used at the top of each page. */
export function PageHeader({ eyebrow, title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
      <div>
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h1 className="text-[26px] font-bold leading-tight">{title}</h1>
        {sub && <p className="mt-1 text-slate-500">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-xs text-slate-500">
        <span>© {new Date().getFullYear()} Mock Interview Coach · Free practice tool. Questions and feedback are AI-generated and can be wrong. Not affiliated with any company.</span>
        <span className="flex items-center gap-4">
          <span>Your camera is never recorded or uploaded.</span>
          <Link to="/privacy" className="font-medium text-slate-600 hover:text-indigo-700 hover:underline">Privacy</Link>
        </span>
      </div>
    </footer>
  )
}
