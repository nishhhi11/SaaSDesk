import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { getSupportReport } from '@backend/services/reports'

export async function GET(request: Request) {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const url = new URL(request.url)
    const rawDays = Number(url.searchParams.get('days') || '14')
    const days = Number.isFinite(rawDays) && rawDays > 0 ? rawDays : 14
    const report = await getSupportReport(days)
    return NextResponse.json({ report })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to build report.' },
      { status: 500 },
    )
  }
}
