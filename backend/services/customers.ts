import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type { CustomerRow } from '@backend/types/database'
import type { CustomerInput } from '@backend/validations/customers'

export async function listCustomers(): Promise<CustomerRow[]> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('customers')
    .select('id, company_name, contact_name, email, phone, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as CustomerRow[]
}

export async function createCustomer(input: CustomerInput): Promise<CustomerRow> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('customers')
    .insert({
      contact_name: input.contact_name,
      email: input.email,
      company_name: input.company_name,
      phone: input.phone ?? null,
    })
    .select('id, company_name, contact_name, email, phone, created_at')
    .single<CustomerRow>()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to create customer.')
  }

  return data
}

export async function updateCustomer(
  id: string,
  input: Partial<CustomerInput>,
): Promise<CustomerRow> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('customers')
    .update({
      ...(input.contact_name !== undefined
        ? { contact_name: input.contact_name }
        : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.company_name !== undefined
        ? { company_name: input.company_name }
        : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
    })
    .eq('id', id)
    .select('id, company_name, contact_name, email, phone, created_at')
    .single<CustomerRow>()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update customer.')
  }

  return data
}
