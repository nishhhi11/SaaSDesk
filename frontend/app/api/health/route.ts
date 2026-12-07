import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'saasdesk-api',
    timestamp: new Date().toISOString(),
  })
}
