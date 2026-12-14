import { NextResponse } from 'next/server'

export function jsonError(err: unknown, fallback: string, status = 500) {
  return NextResponse.json(
    { error: err instanceof Error ? err.message : fallback },
    { status },
  )
}
