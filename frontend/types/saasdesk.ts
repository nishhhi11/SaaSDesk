export const ROLES = [
  'Administrator',
  'Support head',
  'Support agent',
  'Customer',
] as const

export type SaaSRole = (typeof ROLES)[number]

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
