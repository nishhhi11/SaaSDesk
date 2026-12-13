import type { UserRole } from '@backend/types/database'
import type { SaaSRole } from '@/types/saasdesk'

export const DB_ROLE_TO_UI: Record<UserRole, SaaSRole> = {
  admin: 'Administrator',
  support_head: 'Support head',
  support_agent: 'Support agent',
  customer: 'Customer',
}

export const UI_ROLE_TO_DB: Record<SaaSRole, UserRole> = {
  Administrator: 'admin',
  'Support head': 'support_head',
  'Support agent': 'support_agent',
  Customer: 'customer',
}

export function dbRoleToUiRole(role: UserRole): SaaSRole {
  return DB_ROLE_TO_UI[role] ?? 'Customer'
}

const ROLE_ALLOWED_PAGES: Record<SaaSRole, string[]> = {
  Customer: ['Dashboard', 'Knowledge base', 'My tickets', 'Submit a request'],
  'Support agent': [
    'Dashboard',
    'All tickets',
    'Assigned tickets',
    'SLA monitoring',
    'Knowledge base',
    'Article management',
    'Submit a request',
  ],
  'Support head': [
    'Dashboard',
    'All tickets',
    'SLA monitoring',
    'Reports',
    'Agent performance',
    'Knowledge base',
    'Article management',
    'Submit a request',
  ],
  Administrator: [
    'Dashboard',
    'All tickets',
    'Email intake',
    'SLA monitoring',
    'Reports',
    'Agent performance',
    'Knowledge base',
    'Article management',
    'Users & roles',
    'Customers',
    'Priorities',
    'SLA configuration',
    'App settings',
    'Automation',
    'Submit a request',
  ],
}

export function isPageAllowedForRole(page: string, role: SaaSRole): boolean {
  if (page.startsWith('Ticket ')) {
    return true
  }
  return ROLE_ALLOWED_PAGES[role]?.includes(page) ?? false
}
