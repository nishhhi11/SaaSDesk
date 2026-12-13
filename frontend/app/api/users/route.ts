import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { createUserAccount, listProfiles } from '@backend/services/users'
import type { UserRole } from '@backend/types/database'

const VALID_ROLES: UserRole[] = [
  'customer',
  'support_agent',
  'support_head',
  'admin',
]

export async function GET() {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const profiles = await listProfiles()
    if (auth.user.role === 'admin') {
      return NextResponse.json({ users: profiles })
    }

    const staff = profiles.filter((p) => p.role !== 'customer')
    return NextResponse.json({ users: staff })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load users.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response

  try {
    const body = (await request.json()) as {
      full_name?: string
      email?: string
      password?: string
      role?: UserRole
    }

    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const role = body.role ?? 'support_agent'

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'Full name must be at least 2 characters.' },
        { status: 400 },
      )
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Valid email address is required.' },
        { status: 400 },
      )
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 },
      )
    }
    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Invalid role.' }, { status: 400 })
    }

    const user = await createUserAccount({
      full_name: fullName,
      email,
      password,
      role,
    })

    return NextResponse.json({ user }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create user.' },
      { status: 500 },
    )
  }
}
