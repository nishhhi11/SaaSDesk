import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { listProfiles } from '@backend/services/users'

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
