import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type { ProfileRow, UserRole } from '@backend/types/database'

export async function listProfiles(): Promise<ProfileRow[]> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('profiles')
    .select('id, full_name, email, role, customer_id, is_active, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as ProfileRow[]
}

export async function updateUserProfile(
  id: string,
  input: { role?: UserRole; is_active?: boolean },
): Promise<ProfileRow> {
  const admin = createSupabaseAdminClient()
  const updates: Record<string, unknown> = {}
  if (input.role !== undefined) updates.role = input.role
  if (input.is_active !== undefined) updates.is_active = input.is_active

  const { data, error } = await admin
    .from('profiles')
    .update(updates)
    .eq('id', id)
    .select('id, full_name, email, role, customer_id, is_active, created_at')
    .single<ProfileRow>()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update user.')
  }

  return data
}

export async function createUserAccount(input: {
  full_name: string
  email: string
  password: string
  role: UserRole
}): Promise<ProfileRow> {
  const admin = createSupabaseAdminClient()
  const email = input.email.trim().toLowerCase()
  const fullName = input.full_name.trim()

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })

  if (authErr || !created.user) {
    throw new Error(authErr?.message || 'Failed to create user account.')
  }

  const { data: profile, error: profErr } = await admin
    .from('profiles')
    .upsert(
      {
        id: created.user.id,
        full_name: fullName,
        email,
        role: input.role,
        is_active: true,
      },
      { onConflict: 'id' },
    )
    .select('id, full_name, email, role, customer_id, is_active, created_at')
    .single<ProfileRow>()

  if (profErr || !profile) {
    throw new Error(profErr?.message || 'Account created but profile update failed.')
  }

  return profile
}
