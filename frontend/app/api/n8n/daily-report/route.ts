import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { generateDailyReportForN8n } from '@backend/services/n8n-workflows'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response

  try {
    const body = (await request.json().catch(() => ({}))) as {
      days?: number
      dryRun?: boolean
    }

    const report = await generateDailyReportForN8n({
      days: body.days,
      dryRun: Boolean(body.dryRun),
    })

    return NextResponse.json({ report })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to generate daily report.',
      },
      { status: 500 },
    )
  }
}
