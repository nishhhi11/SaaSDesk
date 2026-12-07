import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { updateUserProfile } from '@backend/services/users'
import type { UserRole } from '@backend/types/database'

const VALID_ROLES: UserRole[] = [
  'customer',
  'support_agent',
  'support_head',
  'admin',
]

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response

  try {
    const { id } = await context.params
    const body = (await request.json()) as {
      role?: UserRole
      is_active?: boolean
    }

    if (body.role !== undefined && !VALID_ROLES.includes(body.role)) {
      return NextResponse.json({ error: 'Invalid role.' }, { status: 400 })
    }
    if (body.is_active !== undefined && typeof body.is_active !== 'boolean') {
      return NextResponse.json({ error: 'Invalid is_active flag.' }, { status: 400 })
    }

    const user = await updateUserProfile(id, {
      role: body.role,
      is_active: body.is_active,
    })
    return NextResponse.json({ user })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update user.' },
      { status: 500 },
    )
  }
}
