export type DemoTicket = {
  id: string
  subject: string
  customer: string
  priority: 'Critical' | 'High' | 'Medium' | 'Low'
  status:
    | 'New'
    | 'Open'
    | 'Assigned'
    | 'In Progress'
    | 'In progress'
    | 'Pending customer'
    | 'Resolved'
    | 'Closed'
    | 'Reopened'
  assignee: string
  sla: 'On track' | 'At risk' | 'Breached' | 'Met'
  updated: string
  company: string
}

export const tickets: DemoTicket[] = [
  { id: 'SD-1042', subject: 'Invoice shows duplicate seat charge', customer: 'Nadia Fischer', company: 'Northstar Legal', priority: 'Critical', status: 'In progress', assignee: 'Priya Raman', sla: 'At risk', updated: '8 min ago' },
  { id: 'SD-1041', subject: 'SSO login loop after password reset', customer: 'Arjun Mehta', company: 'Meridian Legal', priority: 'High', status: 'Pending customer', assignee: 'Arjun Mehta', sla: 'On track', updated: '22 min ago' },
  { id: 'SD-1040', subject: 'Export to CSV times out on large reports', customer: 'Ethan Brooks', company: 'Atlas Manufacturing', priority: 'Medium', status: 'Assigned', assignee: 'Tom Becker', sla: 'On track', updated: '47 min ago' },
  { id: 'SD-1039', subject: 'Add a second billing contact', customer: 'Claire Dubois', company: 'Harbour Education', priority: 'Low', status: 'Open', assignee: 'Unassigned', sla: 'Met', updated: '1 hr ago' },
  { id: 'SD-1038', subject: 'Webhook events not arriving in n8n', customer: 'Fatima Al-Sayed', company: 'Atlas Manufacturing', priority: 'Critical', status: 'Open', assignee: 'Unassigned', sla: 'Breached', updated: '2 hr ago' },
  { id: 'SD-1037', subject: 'Knowledge base search returns no results', customer: 'Meera Nair', company: 'Solstice Energy', priority: 'Medium', status: 'Resolved', assignee: 'Aisha Khan', sla: 'Met', updated: '3 hr ago' },
  { id: 'SD-1036', subject: 'Agent queue not showing newly assigned tickets', customer: 'Lena Hoffmann', company: 'Lumen Studios', priority: 'High', status: 'Assigned', assignee: 'Mei Chen', sla: 'At risk', updated: '4 hr ago' },
]

export const articles = [
  { category: 'General support', title: 'What counts as an SLA breach?', description: 'How first-response deadlines and compliance are calculated.' },
  { category: 'Login problems', title: 'Two-factor authentication codes rejected', description: 'Fixing clock drift and recovery codes.' },
  { category: 'Billing support', title: 'Adding or changing a billing contact', description: 'Who receives invoices and how to update them.' },
  { category: 'Technical issues', title: 'Configuring the automation webhook', description: 'What SaaSDesk sends to an automation platform.' },
  { category: 'Account issues', title: 'Bulk reassigning tickets when an agent is away', description: 'The supported way to move work between agents.' },
  { category: 'General support', title: 'Why a ticket status changes after you reply', description: 'How replies interact with the ticket lifecycle.' },
]

export const agents = [
  { name: 'Aisha Khan', initials: 'AK', open: 1, resolved: 8, breached: 0, reply: '19m', compliance: '100%' },
  { name: 'Daniel Okafor', initials: 'DO', open: 2, resolved: 6, breached: 0, reply: '28m', compliance: '100%' },
  { name: 'Lucas Ferreira', initials: 'LF', open: 1, resolved: 7, breached: 0, reply: '32m', compliance: '96%' },
  { name: 'Mei Chen', initials: 'MC', open: 3, resolved: 5, breached: 1, reply: '44m', compliance: '91%' },
  { name: 'Priya Raman', initials: 'PR', open: 2, resolved: 4, breached: 1, reply: '51m', compliance: '88%' },
]

export const customers = [
  { name: 'Nadia Fischer', email: 'nadia.fischer@example.com', company: 'Northstar Legal', plan: 'Scale', status: 'Active' },
  { name: 'Ethan Brooks', email: 'support@meridianlegal.example', company: 'Meridian Legal', plan: 'Starter', status: 'Active' },
  { name: 'Fatima Al-Sayed', email: 'systems@atlas.example', company: 'Atlas Manufacturing', plan: 'Enterprise', status: 'Active' },
  { name: 'Peter Nakamura', email: 'ops@solstice.example', company: 'Solstice Energy', plan: 'Growth', status: 'Active' },
  { name: 'Claire Dubois', email: 'it@harbouredu.example', company: 'Harbour Education', plan: 'Scale', status: 'Active' },
]

export const navGroups = [
  { label: 'Workspace', items: [
    ['Dashboard', 'LayoutDashboard'], ['All tickets', 'Ticket'], ['Email intake', 'Mail'], ['SLA monitoring', 'Timer'], ['Reports', 'ChartNoAxesCombined'], ['Agent performance', 'ChartNoAxesCombined'], ['Knowledge base', 'BookOpen'], ['Article management', 'FileText'],
  ] },
  { label: 'Administration', items: [
    ['Users & roles', 'UsersRound'], ['Customers', 'Building2'], ['Priorities', 'Flag'], ['SLA configuration', 'Gauge'], ['App settings', 'Settings2'], ['Automation', 'Workflow'],
  ] },
]
