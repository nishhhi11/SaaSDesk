import {
  BookOpen,
  Building2,
  ChartNoAxesCombined,
  CircleHelp,
  FileText,
  Flag,
  Gauge,
  Headphones,
  LayoutDashboard,
  Mail,
  Plus,
  Settings2,
  Ticket,
  Timer,
  UsersRound,
  Workflow,
} from 'lucide-react'

export type IconType = typeof LayoutDashboard

export const iconMap: Record<string, IconType> = {
  LayoutDashboard,
  Ticket,
  Mail,
  Timer,
  ChartNoAxesCombined,
  BookOpen,
  FileText,
  UsersRound,
  Building2,
  Flag,
  Gauge,
  Settings2,
  Workflow,
}

export function renderNavIcon(name: string) {
  const Icon = iconMap[name] || LayoutDashboard
  return <Icon size={13} />
}

export function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <button className="brand" onClick={onClick} aria-label="SaaSDesk home">
      <span className="brand-mark">
        <Headphones size={15} />
      </span>
      <span>SaaSDesk</span>
    </button>
  )
}

export function ActionButton({
  children,
  variant = 'primary',
  onClick,
  icon: Icon,
}: {
  children: React.ReactNode
  variant?: 'primary' | 'secondary'
  onClick?: () => void
  icon?: IconType
}) {
  return (
    <button className={`button button-${variant}`} onClick={onClick}>
      {Icon && <Icon size={14} />}
      {children}
    </button>
  )
}

export function StatusPill({ children }: { children: string }) {
  const style = [
    'Met',
    'On track',
    'Active',
    'Resolved',
    'Closed',
    'Published',
    'Sent',
  ].includes(children)
    ? 'pill-green'
    : ['Breached', 'Critical', 'Below target', 'Failed'].includes(children)
      ? 'pill-red'
      : ['High'].includes(children)
        ? 'pill-orange'
        : ['At risk', 'Pending customer', 'Reopened'].includes(children)
          ? 'pill-amber'
          : ['Medium', 'In Progress', 'In progress', 'Assigned'].includes(
                children,
              )
            ? 'pill-blue'
            : ['Open', 'New'].includes(children)
              ? 'pill-indigo'
              : 'pill-slate'
  return <span className={`pill ${style}`}>{children}</span>
}

export type MetricTone =
  | 'default'
  | 'danger'
  | 'indigo'
  | 'red'
  | 'orange'
  | 'amber'
  | 'blue'
  | 'green'
  | 'slate'

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone = 'indigo',
  onClick,
}: {
  label: string
  value: string
  note: string
  icon: IconType
  tone?: MetricTone
  onClick?: () => void
}) {
  const normalizedTone =
    tone === 'default' ? 'indigo' : tone === 'danger' ? 'red' : tone
  const classes = `metric-card tone-${normalizedTone} ${
    onClick ? 'clickable' : ''
  }`

  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick}>
        <div className="metric-top">
          <span>{label}</span>
          <Icon size={14} />
        </div>
        <strong className="metric-value">{value}</strong>
        <div className="metric-note">{note}</div>
      </button>
    )
  }

  return (
    <div className={classes}>
      <div className="metric-top">
        <span>{label}</span>
        <Icon size={14} />
      </div>
      <strong className="metric-value">{value}</strong>
      <div className="metric-note">{note}</div>
    </div>
  )
}

export function PageHeading({
  title,
  description,
  onNew,
  newLabel,
  newIcon,
  onHelp,
}: {
  title: string
  description: string
  onNew?: () => void
  newLabel?: string
  newIcon?: IconType | null
  onHelp?: () => void
}) {
  const resolvedIcon = newIcon === undefined ? Plus : newIcon
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="page-actions">
        {onHelp && (
          <ActionButton variant="secondary" onClick={onHelp} icon={CircleHelp}>
            Help
          </ActionButton>
        )}
        {onNew && (
          <ActionButton onClick={onNew} icon={resolvedIcon ?? undefined}>
            {newLabel || 'Create new'}
          </ActionButton>
        )}
      </div>
    </div>
  )
}
