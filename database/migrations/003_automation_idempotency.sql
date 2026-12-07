-- ============================================================================
-- Phase 9: Automation Event Idempotency (Aligned with Live automation_events)
-- Preserves existing columns: id, event_type, reference_id, payload, status, created_at
-- ============================================================================

alter table public.automation_events
  add column if not exists idempotency_key text;

create unique index if not exists idx_automation_events_idempotency_key
  on public.automation_events(idempotency_key)
  where idempotency_key is not null;

create index if not exists idx_automation_events_created_at
  on public.automation_events(created_at desc);

grant all on public.automation_events to service_role;
