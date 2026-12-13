import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type { AuthenticatedUser } from '@backend/auth/session'
import { emitN8nEvent, logAutomationEvent } from '@backend/services/n8n'
import {
  addSlaMinutes,
  computeTicketSlaDetails,
  DEFAULT_SLA_MINUTES,
  getAppSettings,
  getPriorityConfigs,
} from '@backend/services/sla'
import type {
  CustomerRow,
  PriorityConfigRow,
  ProfileRow,
  TicketMessageRow,
  TicketMessageView,
  TicketPriority,
  TicketRow,
  TicketView,
} from '@backend/types/database'
import type {
  CreateTicketInput,
  EmailIntakeInput,
} from '@backend/validations/tickets'

async function nextTicketCode(): Promise<string> {
  const admin = createSupabaseAdminClient()
  const { data } = await admin
    .from('tickets')
    .select('ticket_code')
    .order('created_at', { ascending: false })
    .limit(50)

  let maxNum = 1042
  ;((data ?? []) as Array<{ ticket_code: string }>).forEach((row) => {
    const match = /^SD-(\d+)$/i.exec(row.ticket_code || '')
    if (match) {
      const n = Number(match[1])
      if (Number.isFinite(n) && n > maxNum) maxNum = n
    }
  })

  return `SD-${maxNum + 1}`
}

async function computeDueAt(
  priority: TicketPriority,
  startIso?: string,
  slaClockMode?: string,
): Promise<string> {
  const [configs, mode] = await Promise.all([
    getPriorityConfigs(),
    slaClockMode
      ? Promise.resolve(slaClockMode)
      : getAppSettings().then((s) => s.sla_clock_mode),
  ])
  const cfg = configs.find((c) => c.priority === priority)
  const mins = cfg?.first_response_minutes ?? DEFAULT_SLA_MINUTES[priority].firstResponse
  const baseDate = startIso ? new Date(startIso) : new Date()
  return addSlaMinutes(baseDate, mins, mode).toISOString()
}

async function enrichTickets(rows: TicketRow[]): Promise<TicketView[]> {
  if (rows.length === 0) return []
  const admin = createSupabaseAdminClient()

  const [customersRes, profilesRes, configs, settings] = await Promise.all([
    admin.from('customers').select('id, company_name, contact_name, email'),
    admin.from('profiles').select('id, full_name, role'),
    getPriorityConfigs(),
    getAppSettings(),
  ])

  const customerMap = new Map<string, Pick<CustomerRow, 'id' | 'company_name' | 'contact_name' | 'email'>>()
  ;((customersRes.data ?? []) as Array<Pick<CustomerRow, 'id' | 'company_name' | 'contact_name' | 'email'>>).forEach(
    (c) => customerMap.set(c.id, c),
  )

  const profileMap = new Map<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>>()
  ;((profilesRes.data ?? []) as Array<Pick<ProfileRow, 'id' | 'full_name' | 'role'>>).forEach(
    (p) => profileMap.set(p.id, p),
  )

  const configMap = new Map<TicketPriority, PriorityConfigRow>()
  configs.forEach((c) => configMap.set(c.priority, c))

  const now = new Date()
  return rows.map((t) => {
    const customer = t.customer_id ? customerMap.get(t.customer_id) : undefined
    const creator = t.created_by ? profileMap.get(t.created_by) : undefined
    const assignee = t.assigned_to ? profileMap.get(t.assigned_to) : undefined
    const sla = computeTicketSlaDetails(t, configMap, now, settings.sla_clock_mode)

    return {
      ...t,
      customer_name: customer?.contact_name || creator?.full_name || 'Customer',
      company: customer?.company_name || '',
      assignee_name: assignee?.full_name || 'Unassigned',
      sla_state: sla.sla_state,
      first_response_due_at: sla.first_response_due_at,
      resolution_due_at: sla.resolution_due_at,
      first_response_met: sla.first_response_met,
      resolution_met: sla.resolution_met,
    }
  })
}

export async function listTicketsForUser(
  user: AuthenticatedUser,
): Promise<TicketView[]> {
  const admin = createSupabaseAdminClient()
  let query = admin
    .from('tickets')
    .select('*')
    .order('created_at', { ascending: false })

  if (user.role === 'customer') {
    if (user.customerId) {
      query = query.or(
        `created_by.eq.${user.id},customer_id.eq.${user.customerId}`,
      )
    } else {
      query = query.eq('created_by', user.id)
    }
  }

  const { data, error } = await query
  if (error) {
    throw new Error(error.message)
  }

  return enrichTickets((data ?? []) as TicketRow[])
}

export async function createWebTicket(
  user: AuthenticatedUser,
  input: CreateTicketInput,
): Promise<TicketView> {
  const admin = createSupabaseAdminClient()
  const lookupEmail = (input.customerEmail || user.email).toLowerCase()

  const { data: customer } = await admin
    .from('customers')
    .select('id, company_name, contact_name')
    .ilike('email', lookupEmail)
    .maybeSingle<Pick<CustomerRow, 'id' | 'company_name' | 'contact_name'>>()

  const ticketCode = await nextTicketCode()
  const dueAt = await computeDueAt(input.priority)

  const { data: ticket, error } = await admin
    .from('tickets')
    .insert({
      ticket_code: ticketCode,
      subject: input.subject,
      description: input.description,
      customer_id: customer?.id ?? user.customerId ?? null,
      created_by: user.id,
      priority: input.priority,
      status: 'New',
      due_at: dueAt,
    })
    .select('*')
    .single<TicketRow>()

  if (error || !ticket) {
    throw new Error(error?.message || 'Failed to create ticket.')
  }

  await admin.from('ticket_messages').insert({
    ticket_id: ticket.id,
    sender_id: user.id,
    message: input.description,
    is_internal: false,
  })

  await emitN8nEvent({
    eventType: 'ticket.created',
    ticketId: ticket.id,
    ticketCode: ticket.ticket_code,
    idempotencyKey: `ticket.created:${ticket.id}`,
    payload: {
      ticket_code: ticket.ticket_code,
      subject: ticket.subject,
      priority: ticket.priority,
      source: 'web',
    },
  }).catch(() => undefined)

  const [enriched] = await enrichTickets([ticket])
  return enriched
}

export async function createTicketFromEmail(
  user: AuthenticatedUser | null | undefined,
  input: EmailIntakeInput,
): Promise<{ ticket?: TicketView; duplicate?: TicketRow }> {
  const admin = createSupabaseAdminClient()

  if (input.externalMessageId) {
    const { data: existingEvent } = await admin
      .from('automation_events')
      .select('reference_id')
      .eq('idempotency_key', `email.intake:${input.externalMessageId}`)
      .maybeSingle<{ reference_id: string | null }>()

    if (existingEvent?.reference_id) {
      const { data: existingTicket } = await admin
        .from('tickets')
        .select('*')
        .eq('id', existingEvent.reference_id)
        .maybeSingle<TicketRow>()

      if (existingTicket) {
        await logAutomationEvent({
          eventType: 'email.intake.duplicate',
          referenceId: existingTicket.id,
          ticketCode: existingTicket.ticket_code,
          status: 'Skipped',
          detail: `Duplicate inbound email suppressed for message ID ${input.externalMessageId}.`,
          payload: {
            from_email: input.fromEmail,
            external_message_id: input.externalMessageId,
          },
        }).catch(() => undefined)
        return { duplicate: existingTicket }
      }
    }
  }

  const [customerRes, settings] = await Promise.all([
    admin
      .from('customers')
      .select('id, company_name, contact_name')
      .ilike('email', input.fromEmail)
      .maybeSingle<Pick<CustomerRow, 'id' | 'company_name' | 'contact_name'>>(),
    getAppSettings(),
  ])
  const customer = customerRes.data
  const resolvedPriority = input.priority ?? settings.default_email_priority

  const ticketCode = await nextTicketCode()
  const dueAt = await computeDueAt(resolvedPriority, undefined, settings.sla_clock_mode)

  const { data: ticket, error } = await admin
    .from('tickets')
    .insert({
      ticket_code: ticketCode,
      subject: input.subject,
      description: input.body,
      customer_id: customer?.id ?? null,
      created_by: user?.id ?? null,
      priority: resolvedPriority,
      status: 'New',
      due_at: dueAt,
    })
    .select('*')
    .single<TicketRow>()

  if (error || !ticket) {
    const errMsg = error?.message || 'Failed to convert email to ticket.'
    await logAutomationEvent({
      eventType: 'email.intake.failed',
      status: 'Failed',
      detail: errMsg,
      payload: {
        from_email: input.fromEmail,
        subject: input.subject,
        external_message_id: input.externalMessageId ?? null,
      },
    }).catch(() => undefined)
    throw new Error(errMsg)
  }

  await admin.from('ticket_messages').insert({
    ticket_id: ticket.id,
    sender_id: null,
    message: input.body,
    is_internal: false,
  })

  if (input.externalMessageId) {
    await admin.from('automation_events').insert({
      event_type: 'email.intake',
      reference_id: ticket.id,
      status: 'Sent',
      idempotency_key: `email.intake:${input.externalMessageId}`,
      payload: {
        ticket_code: ticket.ticket_code,
        from_email: input.fromEmail,
        external_message_id: input.externalMessageId,
        detail: `Email converted to ${ticket.ticket_code}.`,
      },
    })
  }

  await emitN8nEvent({
    eventType: 'ticket.created',
    ticketId: ticket.id,
    ticketCode: ticket.ticket_code,
    idempotencyKey: `ticket.created:${ticket.id}`,
    payload: {
      ticket_code: ticket.ticket_code,
      subject: ticket.subject,
      priority: ticket.priority,
      source: 'email',
    },
  }).catch(() => undefined)

  const [enriched] = await enrichTickets([ticket])
  return { ticket: enriched }
}

const VALID_TRANSITIONS: Record<string, string[]> = {
  New: ['Open', 'Assigned', 'In Progress', 'In progress', 'Pending customer', 'Resolved', 'Closed'],
  Open: ['Assigned', 'In Progress', 'In progress', 'Pending customer', 'Resolved', 'Closed'],
  Assigned: ['Open', 'In Progress', 'In progress', 'Pending customer', 'Resolved', 'Closed'],
  'In Progress': ['Assigned', 'Pending customer', 'Resolved', 'Closed', 'Open'],
  'In progress': ['Assigned', 'Pending customer', 'Resolved', 'Closed', 'Open'],
  'Pending customer': ['In Progress', 'In progress', 'Resolved', 'Closed', 'Open'],
  Resolved: ['Closed', 'Reopened', 'In Progress', 'In progress'],
  Closed: ['Reopened'],
  Reopened: ['Open', 'Assigned', 'In Progress', 'In progress', 'Pending customer', 'Resolved', 'Closed'],
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  )
}

async function findTicketByIdOrCode(idOrCode: string): Promise<TicketRow | null> {
  const admin = createSupabaseAdminClient()
  const column = isUuid(idOrCode) ? 'id' : 'ticket_code'
  const { data } = await admin
    .from('tickets')
    .select('*')
    .eq(column, idOrCode)
    .maybeSingle<TicketRow>()
  return data ?? null
}

function canCustomerAccessTicket(user: AuthenticatedUser, ticket: TicketRow): boolean {
  if (user.role !== 'customer') return true
  if (ticket.created_by === user.id) return true
  if (user.customerId && ticket.customer_id === user.customerId) return true
  return false
}

export async function getTicketDetail(
  user: AuthenticatedUser,
  idOrCode: string,
) {
  const ticket = await findTicketByIdOrCode(idOrCode)
  if (!ticket) {
    return { status: 404 as const, error: 'Ticket not found.' }
  }

  if (!canCustomerAccessTicket(user, ticket)) {
    return { status: 403 as const, error: 'Access denied to this ticket.' }
  }

  const admin = createSupabaseAdminClient()
  let msgQuery = admin
    .from('ticket_messages')
    .select('*')
    .eq('ticket_id', ticket.id)
    .order('created_at', { ascending: true })

  if (user.role === 'customer') {
    msgQuery = msgQuery.eq('is_internal', false)
  }

  const [msgsRes, profilesRes, enrichedList] = await Promise.all([
    msgQuery,
    admin.from('profiles').select('id, full_name, role'),
    enrichTickets([ticket]),
  ])

  if (msgsRes.error) {
    throw new Error(msgsRes.error.message)
  }

  const profileMap = new Map<string, Pick<ProfileRow, 'id' | 'full_name' | 'role'>>()
  ;((profilesRes.data ?? []) as Array<Pick<ProfileRow, 'id' | 'full_name' | 'role'>>).forEach(
    (p) => profileMap.set(p.id, p),
  )

  const enrichedTicket = enrichedList[0]
  const messages: TicketMessageView[] = ((msgsRes.data ?? []) as TicketMessageRow[]).map(
    (m) => {
      const sender = m.sender_id ? profileMap.get(m.sender_id) : undefined
      return {
        ...m,
        sender_name: sender?.full_name || enrichedTicket.customer_name || 'Customer',
        sender_role: sender?.role || 'customer',
      }
    },
  )

  return { status: 200 as const, ticket: enrichedTicket, messages }
}

export async function updateTicketProperties(
  user: AuthenticatedUser,
  idOrCode: string,
  input: {
    priority?: TicketPriority
    status?: TicketRow['status']
    assigned_to?: string | null
  },
) {
  if (user.role === 'customer') {
    return { status: 403 as const, error: 'Customers cannot modify ticket properties.' }
  }

  const ticket = await findTicketByIdOrCode(idOrCode)
  if (!ticket) {
    return { status: 404 as const, error: 'Ticket not found.' }
  }

  const updates: Record<string, unknown> = {}

  if (input.status && input.status !== ticket.status) {
    const allowed = VALID_TRANSITIONS[ticket.status] ?? []
    if (!allowed.includes(input.status)) {
      return {
        status: 400 as const,
        error: `Invalid status transition from "${ticket.status}" to "${input.status}".`,
      }
    }
    updates.status = input.status
    if (input.status === 'Resolved') {
      updates.resolved_at = new Date().toISOString()
    } else if (input.status === 'Closed') {
      updates.closed_at = new Date().toISOString()
    } else if (input.status === 'Reopened') {
      updates.resolved_at = null
      updates.closed_at = null
    }
  }

  if (input.priority && input.priority !== ticket.priority) {
    updates.priority = input.priority
    updates.due_at = await computeDueAt(input.priority, ticket.created_at)
  }

  if (input.assigned_to !== undefined) {
    updates.assigned_to = input.assigned_to
    if (
      input.assigned_to &&
      !updates.status &&
      (ticket.status === 'New' || ticket.status === 'Open')
    ) {
      updates.status = 'Assigned'
    }
  }

  if (Object.keys(updates).length === 0) {
    const [enriched] = await enrichTickets([ticket])
    return { status: 200 as const, ticket: enriched }
  }

  const admin = createSupabaseAdminClient()
  const { data: updated, error } = await admin
    .from('tickets')
    .update(updates)
    .eq('id', ticket.id)
    .select('*')
    .single<TicketRow>()

  if (error || !updated) {
    throw new Error(error?.message || 'Failed to update ticket.')
  }

  const [enriched] = await enrichTickets([updated])
  return { status: 200 as const, ticket: enriched }
}

export async function addTicketMessage(
  user: AuthenticatedUser,
  idOrCode: string,
  input: { body: string; is_internal: boolean },
) {
  const ticket = await findTicketByIdOrCode(idOrCode)
  if (!ticket) {
    return { status: 404 as const, error: 'Ticket not found.' }
  }

  if (!canCustomerAccessTicket(user, ticket)) {
    return { status: 403 as const, error: 'Access denied to this ticket.' }
  }

  const isInternal = user.role === 'customer' ? false : input.is_internal
  const admin = createSupabaseAdminClient()

  const { data: message, error: msgError } = await admin
    .from('ticket_messages')
    .insert({
      ticket_id: ticket.id,
      sender_id: user.id,
      message: input.body,
      is_internal: isInternal,
    })
    .select('*')
    .single<TicketMessageRow>()

  if (msgError || !message) {
    throw new Error(msgError?.message || 'Failed to send reply.')
  }

  const ticketUpdates: Record<string, unknown> = {}
  const now = new Date()

  if (user.role !== 'customer' && !isInternal && !ticket.first_response_at) {
    ticketUpdates.first_response_at = now.toISOString()
    if (
      ticket.status === 'New' ||
      ticket.status === 'Open' ||
      ticket.status === 'Assigned'
    ) {
      ticketUpdates.status = 'In Progress'
    }
  } else if (user.role === 'customer' && ticket.status === 'Pending customer') {
    ticketUpdates.status = 'In Progress'
  }

  if (Object.keys(ticketUpdates).length > 0) {
    await admin.from('tickets').update(ticketUpdates).eq('id', ticket.id)
  }

  const viewMessage: TicketMessageView = {
    ...message,
    sender_name: user.fullName,
    sender_role: user.role,
  }

  return { status: 201 as const, message: viewMessage }
}
