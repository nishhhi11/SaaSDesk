import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { getSupportReport } from '@backend/services/reports'

export async function GET() {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const report = await getSupportReport(14)
    return NextResponse.json({ report })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to build report.' },
      { status: 500 },
    )
  }
}
