import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@backend/auth/session'

export async function GET() {
  const user = await getAuthenticatedUser()

  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 })
  }

  if (user.status === 'suspended') {
    return NextResponse.json(
      { user: null, error: 'Your account is suspended.' },
      { status: 403 },
    )
  }

  return NextResponse.json({ user })
}
