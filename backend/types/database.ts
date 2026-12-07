export type UserRole = 'customer' | 'support_agent' | 'support_head' | 'admin'
export type UserStatus = 'active' | 'suspended'
export type TicketPriority = 'Critical' | 'High' | 'Medium' | 'Low'
export type TicketStatus =
  | 'New'
  | 'Open'
  | 'Assigned'
  | 'In progress'
  | 'Pending customer'
  | 'Resolved'
  | 'Closed'
  | 'Reopened'
export type TicketSource = 'web' | 'email'
export type SlaState = 'On track' | 'At risk' | 'Breached' | 'Met'
export type ArticleStatus = 'Draft' | 'Published'
export type AutomationDeliveryStatus = 'Sent' | 'Skipped' | 'Failed'

export interface CustomerRow {
  id: string
  name: string
  email: string
  company: string
  plan: string
  status: string
  created_at: string
}

export interface ProfileRow {
  id: string
  full_name: string
  email: string
  role: UserRole
  status: UserStatus
  customer_id: string | null
  created_at: string
  updated_at: string
}

export interface PriorityConfigRow {
  id: string
  name: TicketPriority
  first_response_minutes: number
  resolution_minutes: number
  description: string
  updated_at: string
}

export interface TicketRow {
  id: string
  ticket_code: string
  subject: string
  description: string
  customer_id: string | null
  customer_name: string
  company: string
  created_by: string | null
  assigned_to: string | null
  assignee_name: string
  priority: TicketPriority
  status: TicketStatus
  source: TicketSource
  external_message_id: string | null
  sla_state: SlaState
  sla_started_at: string
  first_response_due_at: string
  resolution_due_at: string
  first_responded_at: string | null
  resolved_at: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

export interface TicketMessageRow {
  id: string
  ticket_id: string
  sender_id: string | null
  sender_name: string
  sender_role: string
  body: string
  is_internal: boolean
  created_at: string
}

export interface KbArticleRow {
  id: string
  title: string
  category: string
  description: string
  content: string
  status: ArticleStatus
  author_id: string | null
  author_name: string
  views: number
  created_at: string
  updated_at: string
}

export interface AppSettingsRow {
  id: number
  daily_report_time: string
  notifications_mode: string
  sla_clock_mode: string
  default_email_priority: TicketPriority
  updated_at: string
}

export interface AutomationEventRow {
  id: string
  event_type: string
  ticket_id: string | null
  ticket_code: string | null
  payload: Record<string, unknown>
  delivery_status: AutomationDeliveryStatus
  detail: string
  created_at: string
}
