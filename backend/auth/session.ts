import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@backend/supabase/server'
import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type { ProfileRow, UserRole } from '@backend/types/database'
import { dbRoleToUiRole } from '@backend/auth/roles'
import type { SaaSRole } from '@/types/saasdesk'

export interface AuthenticatedUser {
  id: string
  email: string
  fullName: string
  role: UserRole
  uiRole: SaaSRole
  isActive: boolean
  customerId: string | null
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return null
  }

  const admin = createSupabaseAdminClient()
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, full_name, email, role, customer_id, is_active, created_at')
    .eq('id', user.id)
    .single<ProfileRow>()

  if (profileError || !profile) {
    return null
  }

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role,
    uiRole: dbRoleToUiRole(profile.role),
    isActive: profile.is_active !== false,
    customerId: profile.customer_id,
  }
}

export async function requireRole(allowedRoles: UserRole[]): Promise<
  | { user: AuthenticatedUser; response?: never }
  | { user?: never; response: NextResponse }
> {
  const user = await getAuthenticatedUser()

  if (!user) {
    return {
      response: NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 },
      ),
    }
  }

  if (!user.isActive) {
    return {
      response: NextResponse.json(
        { error: 'Your account is suspended.' },
        { status: 403 },
      ),
    }
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      response: NextResponse.json(
        { error: 'Insufficient permissions for this action.' },
        { status: 403 },
      ),
    }
  }

  return { user }
}
