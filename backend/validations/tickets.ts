import type { TicketPriority } from '@backend/types/database'

const VALID_PRIORITIES: TicketPriority[] = ['Critical', 'High', 'Medium', 'Low']

export interface CreateTicketInput {
  subject: string
  description: string
  priority: TicketPriority
  customerName?: string
  customerEmail?: string
}

export interface EmailIntakeInput {
  fromEmail: string
  subject: string
  body: string
  priority?: TicketPriority
  externalMessageId?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateCreateTicketInput(
  raw: unknown,
): { data?: CreateTicketInput; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Invalid request payload.' }
  }

  const body = raw as Record<string, unknown>
  const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
  const description =
    typeof body.description === 'string' ? body.description.trim() : ''
  const priority =
    typeof body.priority === 'string' &&
    VALID_PRIORITIES.includes(body.priority as TicketPriority)
      ? (body.priority as TicketPriority)
      : 'Medium'
  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim() : undefined
  const customerEmail =
    typeof body.customerEmail === 'string' ? body.customerEmail.trim() : undefined

  if (subject.length < 3) {
    return { error: 'Subject must be at least 3 characters.' }
  }
  if (description.length < 5) {
    return { error: 'Description must be at least 5 characters.' }
  }

  return {
    data: {
      subject,
      description,
      priority,
      customerName,
      customerEmail,
    },
  }
}

export function validateEmailIntakeInput(
  raw: unknown,
): { data?: EmailIntakeInput; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Invalid request payload.' }
  }

  const body = raw as Record<string, unknown>
  const fromEmail =
    typeof body.fromEmail === 'string' ? body.fromEmail.trim().toLowerCase() : ''
  const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
  const emailBody = typeof body.body === 'string' ? body.body.trim() : ''
  let priority: TicketPriority | undefined
  if (body.priority !== undefined && body.priority !== '') {
    if (
      typeof body.priority !== 'string' ||
      !VALID_PRIORITIES.includes(body.priority as TicketPriority)
    ) {
      return { error: 'Invalid priority value.' }
    }
    priority = body.priority as TicketPriority
  }
  const externalMessageId =
    typeof body.externalMessageId === 'string' && body.externalMessageId.trim()
      ? body.externalMessageId.trim()
      : undefined

  if (!fromEmail || !EMAIL_RE.test(fromEmail)) {
    return { error: 'A valid sender email address is required.' }
  }
  if (subject.length < 3) {
    return { error: 'Subject must be at least 3 characters.' }
  }
  if (emailBody.length < 3) {
    return { error: 'Email body is required.' }
  }

  return {
    data: {
      fromEmail,
      subject,
      body: emailBody,
      priority,
      externalMessageId,
    },
  }
}

const VALID_STATUSES = [
  'New',
  'Open',
  'Assigned',
  'In Progress',
  'In progress',
  'Pending customer',
  'Resolved',
  'Closed',
  'Reopened',
] as const

export interface UpdateTicketInput {
  priority?: TicketPriority
  status?: (typeof VALID_STATUSES)[number]
  assigned_to?: string | null
}

export function validateUpdateTicketInput(
  raw: unknown,
): { data?: UpdateTicketInput; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Invalid request payload.' }
  }

  const body = raw as Record<string, unknown>
  const out: UpdateTicketInput = {}

  if (body.priority !== undefined) {
    if (
      typeof body.priority !== 'string' ||
      !VALID_PRIORITIES.includes(body.priority as TicketPriority)
    ) {
      return { error: 'Invalid priority value.' }
    }
    out.priority = body.priority as TicketPriority
  }

  if (body.status !== undefined) {
    if (
      typeof body.status !== 'string' ||
      !VALID_STATUSES.includes(body.status as (typeof VALID_STATUSES)[number])
    ) {
      return { error: 'Invalid ticket status.' }
    }
    out.status = body.status as (typeof VALID_STATUSES)[number]
  }

  if (body.assigned_to !== undefined) {
    out.assigned_to =
      typeof body.assigned_to === 'string' && body.assigned_to.trim()
        ? body.assigned_to.trim()
        : null
  }

  return { data: out }
}

export function validateTicketMessageInput(
  raw: unknown,
): { data?: { body: string; is_internal: boolean }; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Invalid request payload.' }
  }

  const obj = raw as Record<string, unknown>
  const body = typeof obj.body === 'string' ? obj.body.trim() : ''
  const is_internal = Boolean(obj.is_internal)

  if (body.length < 1) {
    return { error: 'Reply message cannot be empty.' }
  }

  return { data: { body, is_internal } }
}
