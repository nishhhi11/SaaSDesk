-- ============================================================================
-- SaaSDesk Initial Seed Data (Idempotent)
-- ============================================================================

-- 1. Priority SLA Configurations (2h first response for Critical/High)
insert into public.priority_configs (name, first_response_minutes, resolution_minutes, description)
values
  ('Critical', 120, 480, 'Service unavailable for the customer''s organisation'),
  ('High', 120, 1440, 'Work is blocked but a workaround may exist'),
  ('Medium', 240, 2880, 'Degraded experience, no hard blocker'),
  ('Low', 480, 4320, 'Question, request or cosmetic issue')
on conflict (name) do nothing;

-- 2. Default App Settings
insert into public.app_settings (id, daily_report_time, notifications_mode, sla_clock_mode, default_email_priority)
values (1, '09:00', 'Demonstration — in-app only', 'Calendar time', 'Medium')
on conflict (id) do nothing;

-- 3. Sample Customers
insert into public.customers (name, email, company, plan, status)
values
  ('Nadia Fischer', 'nadia.fischer@example.com', 'Northstar Legal', 'Scale', 'Active'),
  ('Ethan Brooks', 'support@meridianlegal.example', 'Meridian Legal', 'Starter', 'Active'),
  ('Fatima Al-Sayed', 'systems@atlas.example', 'Atlas Manufacturing', 'Enterprise', 'Active'),
  ('Peter Nakamura', 'ops@solstice.example', 'Solstice Energy', 'Growth', 'Active'),
  ('Claire Dubois', 'it@harbouredu.example', 'Harbour Education', 'Scale', 'Active')
on conflict (email) do nothing;

-- 4. Sample Knowledge Base Articles
insert into public.kb_articles (title, category, description, content, status, author_name, views)
values
  (
    'What counts as an SLA breach?',
    'General support',
    'How first-response deadlines and compliance are calculated.',
    'Priority tickets carry a 120-minute first-response target. A breach is recorded when the deadline passes without an agent reply.',
    'Draft',
    'Aisha Khan',
    0
  ),
  (
    'Two-factor authentication codes rejected',
    'Login problems',
    'Fixing clock drift and recovery codes.',
    'Ensure device time is synchronised automatically and verify backup recovery codes if TOTP codes fail.',
    'Draft',
    'Daniel Okafor',
    23
  ),
  (
    'Adding or changing a billing contact',
    'Billing support',
    'Who receives invoices and how to update them.',
    'Account administrators can update billing recipients from the workspace billing settings.',
    'Published',
    'Lucas Ferreira',
    46
  ),
  (
    'Configuring the automation webhook',
    'Technical issues',
    'What SaaSDesk sends to an automation platform.',
    'SaaSDesk emits signed JSON events for ticket creation, assignment, SLA warnings, and daily summaries.',
    'Published',
    'Mei Chen',
    69
  ),
  (
    'Bulk reassigning tickets when an agent is away',
    'Account issues',
    'The supported way to move work between agents.',
    'Support Heads can filter open tickets by assignee and reassign them to active agents.',
    'Published',
    'Priya Raman',
    92
  ),
  (
    'Why a ticket status changes after you reply',
    'General support',
    'How replies interact with the ticket lifecycle.',
    'Replying to an open ticket records the first-response timestamp and moves the ticket into active handling.',
    'Published',
    'Aisha Khan',
    115
  )
on conflict (title) do nothing;

-- 5. Sample Tickets
insert into public.tickets (
  ticket_code,
  subject,
  description,
  customer_id,
  customer_name,
  company,
  assignee_name,
  priority,
  status,
  source,
  sla_state,
  sla_started_at,
  first_response_due_at,
  resolution_due_at
)
values
  (
    'SD-1042',
    'Invoice shows duplicate seat charge',
    'Our latest monthly invoice includes two charges for the same seat count.',
    (select id from public.customers where email = 'nadia.fischer@example.com'),
    'Nadia Fischer',
    'Northstar Legal',
    'Priya Raman',
    'Critical',
    'In progress',
    'web',
    'At risk',
    now() - interval '98 minutes',
    now() + interval '22 minutes',
    now() + interval '6 hours'
  ),
  (
    'SD-1041',
    'SSO login loop after password reset',
    'Users are redirected back to the login screen after resetting their password.',
    (select id from public.customers where email = 'support@meridianlegal.example'),
    'Arjun Mehta',
    'Meridian Legal',
    'Arjun Mehta',
    'High',
    'Pending customer',
    'web',
    'On track',
    now() - interval '22 minutes',
    now() + interval '98 minutes',
    now() + interval '23 hours'
  ),
  (
    'SD-1040',
    'Export to CSV times out on large reports',
    'Exporting more than 5,000 rows times out after 30 seconds.',
    (select id from public.customers where email = 'systems@atlas.example'),
    'Ethan Brooks',
    'Atlas Manufacturing',
    'Tom Becker',
    'Medium',
    'Assigned',
    'email',
    'On track',
    now() - interval '47 minutes',
    now() + interval '193 minutes',
    now() + interval '47 hours'
  ),
  (
    'SD-1039',
    'Add a second billing contact',
    'Please add finance@harbouredu.example to receive monthly invoices.',
    (select id from public.customers where email = 'it@harbouredu.example'),
    'Claire Dubois',
    'Harbour Education',
    'Unassigned',
    'Low',
    'Open',
    'email',
    'Met',
    now() - interval '1 hour',
    now() + interval '7 hours',
    now() + interval '71 hours'
  ),
  (
    'SD-1038',
    'Webhook events not arriving in n8n',
    'Outbound ticket.created events are not reaching our n8n webhook endpoint.',
    (select id from public.customers where email = 'systems@atlas.example'),
    'Fatima Al-Sayed',
    'Atlas Manufacturing',
    'Unassigned',
    'Critical',
    'Open',
    'web',
    'Breached',
    now() - interval '3 hours',
    now() - interval '1 hour',
    now() + interval '5 hours'
  ),
  (
    'SD-1037',
    'Knowledge base search returns no results',
    'Searching for SLA returns empty results in the customer portal.',
    (select id from public.customers where email = 'ops@solstice.example'),
    'Meera Nair',
    'Solstice Energy',
    'Aisha Khan',
    'Medium',
    'Resolved',
    'web',
    'Met',
    now() - interval '4 hours',
    now() - interval '1 hour',
    now() + interval '44 hours'
  ),
  (
    'SD-1036',
    'Agent queue not showing newly assigned tickets',
    'Newly assigned tickets only appear after a manual page refresh.',
    null,
    'Lena Hoffmann',
    'Lumen Studios',
    'Mei Chen',
    'High',
    'Assigned',
    'web',
    'At risk',
    now() - interval '105 minutes',
    now() + interval '15 minutes',
    now() + interval '22 hours'
  )
on conflict (ticket_code) do nothing;
