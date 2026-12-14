import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { jsonError } from '@backend/http/route-helpers'
import { createCustomer, listCustomers } from '@backend/services/customers'
import { validateCustomerInput } from '@backend/validations/customers'

export async function GET() {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response
  try {
    return NextResponse.json({ customers: await listCustomers() })
  } catch (err) {
    return jsonError(err, 'Failed to load customers.')
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response
  try {
    const validation = validateCustomerInput(await request.json())
    if (validation.error || !validation.data) {
      return NextResponse.json({ error: validation.error || 'Invalid customer payload.' }, { status: 400 })
    }
    return NextResponse.json({ customer: await createCustomer(validation.data) }, { status: 201 })
  } catch (err) {
    return jsonError(err, 'Failed to create customer.')
  }
}
