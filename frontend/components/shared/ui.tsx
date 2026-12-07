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
  const style = ['Met', 'On track', 'Active', 'Resolved', 'Published'].includes(children)
    ? 'pill-green'
    : ['At risk', 'Critical'].includes(children)
      ? 'pill-blue'
      : ''
  return <span className={`pill ${style}`}>{children}</span>
}

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string
  value: string
  note: string
  icon: IconType
}) {
  return (
    <div className="metric-card">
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
}: {
  title: string
  description: string
  onNew?: () => void
  newLabel?: string
}) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="page-actions">
        <ActionButton variant="secondary" icon={CircleHelp}>
          Help
        </ActionButton>
        {onNew && (
          <ActionButton onClick={onNew} icon={Plus}>
            {newLabel || 'Create new'}
          </ActionButton>
        )}
      </div>
    </div>
  )
}
