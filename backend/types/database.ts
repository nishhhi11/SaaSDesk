export type UserRole = 'customer' | 'support_agent' | 'support_head' | 'admin'
export type TicketPriority = 'Critical' | 'High' | 'Medium' | 'Low'
export type TicketStatus =
  | 'New'
  | 'Open'
  | 'Assigned'
  | 'In Progress'
  | 'In progress'
  | 'Pending customer'
  | 'Resolved'
  | 'Closed'
  | 'Reopened'
export type SlaState = 'On track' | 'At risk' | 'Breached' | 'Met'
export type AutomationDeliveryStatus = 'Sent' | 'Skipped' | 'Failed'

// Exact live Supabase table rows
export interface CustomerRow {
  id: string
  company_name: string
  contact_name: string
  email: string
  phone: string | null
  created_at: string
}

export interface ProfileRow {
  id: string
  full_name: string
  email: string
  role: UserRole
  customer_id: string | null
  is_active: boolean
  created_at: string
}

export interface PriorityConfigRow {
  id: string
  priority: TicketPriority
  first_response_minutes: number
  resolution_minutes: number
  is_active: boolean
}

export interface TicketRow {
  id: string
  ticket_code: string
  subject: string
  description: string
  customer_id: string | null
  created_by: string | null
  assigned_to: string | null
  priority: TicketPriority
  status: TicketStatus
  first_response_at: string | null
  resolved_at: string | null
  closed_at: string | null
  due_at: string | null
  created_at: string
  updated_at: string
}

export interface TicketMessageRow {
  id: string
  ticket_id: string
  sender_id: string | null
  message: string
  is_internal: boolean
  created_at: string
}

export interface KbArticleRow {
  id: string
  title: string
  content: string
  category: string
  author_id: string | null
  is_published: boolean
  created_at: string
  updated_at: string
}

export interface AppSettingRow {
  id: string
  setting_key: string
  setting_value: unknown
  updated_at: string
}

export interface AutomationEventRow {
  id: string
  event_type: string
  reference_id: string | null
  payload: Record<string, unknown> | null
  status: string | null
  idempotency_key: string | null
  created_at: string | null
}

// Enriched API DTOs returned to frontend components
export interface TicketView extends TicketRow {
  customer_name: string
  company: string
  assignee_name: string
  sla_state: SlaState
  first_response_due_at: string
  resolution_due_at: string
  first_response_met: boolean | null
  resolution_met: boolean | null
}

export interface TicketMessageView extends TicketMessageRow {
  sender_name: string
  sender_role: string
}

export interface KbArticleView extends KbArticleRow {
  author_name: string
}

export interface AppSettingsView {
  daily_report_time: string
  notifications_mode: string
  sla_clock_mode: string
  default_email_priority: TicketPriority
}
