import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type { AutomationDeliveryStatus } from '@backend/types/database'

export interface LogAutomationEventInput {
  eventType: string
  referenceId?: string | null
  ticketCode?: string | null
  payload?: Record<string, unknown>
  status: AutomationDeliveryStatus
  detail: string
  idempotencyKey?: string | null
}

export interface LogAutomationEventResult {
  logged: boolean
  duplicate: boolean
  id?: string
  error?: string
}

export async function logAutomationEvent(
  input: LogAutomationEventInput,
): Promise<LogAutomationEventResult> {
  const admin = createSupabaseAdminClient()

  const enrichedPayload: Record<string, unknown> = {
    ...(input.payload ?? {}),
    ...(input.ticketCode ? { ticket_code: input.ticketCode } : {}),
    detail: input.detail,
  }

  const row: Record<string, unknown> = {
    event_type: input.eventType,
    reference_id: input.referenceId ?? null,
    payload: enrichedPayload,
    status: input.status,
  }

  if (input.idempotencyKey) {
    row.idempotency_key = input.idempotencyKey
  }

  const { data, error } = await admin
    .from('automation_events')
    .insert(row)
    .select('id')
    .maybeSingle<{ id: string }>()

  if (error) {
    if (error.code === '23505') {
      return { logged: false, duplicate: true }
    }
    return { logged: false, duplicate: false, error: error.message }
  }

  return { logged: true, duplicate: false, id: data?.id }
}

export interface EmitN8nEventInput {
  eventType: string
  ticketId?: string | null
  ticketCode?: string | null
  payload?: Record<string, unknown>
  idempotencyKey?: string | null
  dryRun?: boolean
}

export interface EmitN8nEventResult {
  deliveryStatus: AutomationDeliveryStatus
  duplicate: boolean
  detail: string
}

export async function emitN8nEvent(
  input: EmitN8nEventInput,
): Promise<EmitN8nEventResult> {
  const admin = createSupabaseAdminClient()

  if (input.idempotencyKey) {
    const { data: existing } = await admin
      .from('automation_events')
      .select('id')
      .eq('idempotency_key', input.idempotencyKey)
      .maybeSingle<{ id: string }>()

    if (existing) {
      return {
        deliveryStatus: 'Skipped',
        duplicate: true,
        detail: `Duplicate event suppressed (${input.idempotencyKey}).`,
      }
    }
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL?.trim()
  const isDevMode = process.env.NODE_ENV !== 'production'

  if (input.dryRun) {
    return {
      deliveryStatus: 'Skipped',
      duplicate: false,
      detail: 'Dry-run mode — event not delivered to webhook or customer.',
    }
  }

  if (!webhookUrl) {
    const detail =
      'N8N_WEBHOOK_URL is not configured — event recorded but not delivered.'
    const logRes = await logAutomationEvent({
      eventType: input.eventType,
      referenceId: input.ticketId,
      ticketCode: input.ticketCode,
      payload: input.payload,
      status: 'Skipped',
      detail,
      idempotencyKey: input.idempotencyKey,
    })
    return {
      deliveryStatus: 'Skipped',
      duplicate: logRes.duplicate,
      detail,
    }
  }

  const body = {
    event: input.eventType,
    idempotency_key: input.idempotencyKey ?? null,
    timestamp: new Date().toISOString(),
    environment: isDevMode ? 'development' : 'production',
    ticket: input.ticketId
      ? { id: input.ticketId, ticket_code: input.ticketCode ?? null }
      : null,
    data: input.payload ?? {},
  }

  let deliveryStatus: AutomationDeliveryStatus = 'Sent'
  let detail = 'Delivered to N8N_WEBHOOK_URL.'

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-SaaSDesk-Event': input.eventType,
    }
    if (process.env.N8N_INBOUND_SECRET?.trim()) {
      headers['X-SaaSDesk-Secret'] = process.env.N8N_INBOUND_SECRET.trim()
    }

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) {
      deliveryStatus = 'Failed'
      detail = `Webhook returned HTTP ${res.status}.`
    }
  } catch (err) {
    deliveryStatus = 'Failed'
    detail =
      err instanceof Error ? `Webhook error: ${err.message}` : 'Webhook failed.'
  }

  const logRes = await logAutomationEvent({
    eventType: input.eventType,
    referenceId: input.ticketId,
    ticketCode: input.ticketCode,
    payload: input.payload,
    status: deliveryStatus,
    detail,
    idempotencyKey: input.idempotencyKey,
  })

  return {
    deliveryStatus,
    duplicate: logRes.duplicate,
    detail,
  }
}
