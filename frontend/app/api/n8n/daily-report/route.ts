import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { jsonError } from '@backend/http/route-helpers'
import { generateDailyReportForN8n } from '@backend/services/n8n-workflows'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response
  try {
    const body = (await request.json().catch(() => ({}))) as { days?: number; dryRun?: boolean }
    return NextResponse.json({ report: await generateDailyReportForN8n({ days: body.days, dryRun: Boolean(body.dryRun) }) })
  } catch (err) {
    return jsonError(err, 'Failed to generate daily report.')
  }
}
