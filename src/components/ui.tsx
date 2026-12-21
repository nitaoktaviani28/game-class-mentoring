import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  loading?: boolean
}
export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...p }: BtnProps) {
  const v = {
    primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700',
    secondary: 'bg-white text-ink border border-line-strong hover:bg-canvas hover:border-ink-mute',
    ghost: 'text-ink-soft hover:bg-black/5 hover:text-ink',
    danger: 'bg-bad-500 text-white hover:bg-bad-700',
  }[variant]
  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm', v, className,
      )}
    >
      {loading && <Spinner className="h-3.5 w-3.5" />}
      {children}
    </button>
  )
}

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={cx('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-label="Memuat">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

const tones = {
  neutral: 'bg-black/5 text-ink-soft',
  brand: 'bg-brand-50 text-brand-700',
  ok: 'bg-ok-50 text-ok-700',
  warn: 'bg-warn-50 text-warn-700',
  bad: 'bg-bad-50 text-bad-700',
  grape: 'bg-grape-50 text-grape-500',
}
export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cx('inline-flex items-center h-5 px-2 rounded-md text-xs font-medium whitespace-nowrap', tones[tone])}>{children}</span>
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="block text-xs text-ink-mute">{hint}</span>}
      {error && <span className="block text-xs text-bad-700" role="alert">{error}</span>}
    </label>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="text-ink-soft mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="card p-4">
      <div className="label">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="text-xs text-ink-mute mt-0.5">{hint}</div>}
    </div>
  )
}

export function Loading({ label = 'Memuat…' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-ink-mute text-sm"><Spinner />{label}</div>
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="card border-dashed py-12 px-6 text-center">
      <div className="font-medium">{title}</div>
      {body && <p className="text-sm text-ink-soft mt-1 max-w-sm mx-auto">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card border-bad-500/30 bg-bad-50 p-5 flex flex-wrap items-center justify-between gap-3" role="alert">
      <div>
        <div className="font-medium text-bad-700">Terjadi kesalahan</div>
        <div className="text-sm text-bad-700/80 mt-0.5">{message}</div>
      </div>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Coba lagi</Button>}
    </div>
  )
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-mute border-b border-line">
            {head.map((h) => <th key={h} className="font-medium px-4 py-2.5 whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}
export const Td = ({ children, className }: { children: ReactNode; className?: string }) => (
  <td className={cx('px-4 py-3 whitespace-nowrap', className)}>{children}</td>
)

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#10B981" />
        <path d="M9 14.5a2.5 2.5 0 015 0v3a2.5 2.5 0 01-5 0v-3zm9 0a2.5 2.5 0 015 0v3a2.5 2.5 0 01-5 0v-3zM14 20.5c0-.28.22-.5.5-.5h3a.5.5 0 010 1h-3a.5.5 0 01-.5-.5zM16 8l2.5 4h-5L16 8z" fill="#fff" />
      </svg>
      CiloGames
    </span>
  )
}

export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Navigasi" className="text-sm text-ink-mute flex items-center gap-1.5 mb-3">
      {items.map((it, i) => (
        <span key={it.label} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden>/</span>}
          {it.to ? <Link to={it.to} className="hover:text-ink">{it.label}</Link> : <span className="text-ink-soft">{it.label}</span>}
        </span>
      ))}
    </nav>
  )
}
