export interface CustomerInput {
  contact_name: string
  email: string
  company_name: string
  phone?: string
}

export function validateCustomerInput(
  raw: unknown,
): { data?: CustomerInput; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Invalid request payload.' }
  }

  const body = raw as Record<string, unknown>
  const contact_name =
    typeof body.contact_name === 'string'
      ? body.contact_name.trim()
      : typeof body.name === 'string'
        ? body.name.trim()
        : ''
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const company_name =
    typeof body.company_name === 'string'
      ? body.company_name.trim()
      : typeof body.company === 'string'
        ? body.company.trim()
        : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : undefined

  if (contact_name.length < 2) {
    return { error: 'Customer contact name is required.' }
  }
  if (!email || !email.includes('@')) {
    return { error: 'A valid customer email is required.' }
  }
  if (company_name.length < 2) {
    return { error: 'Company name is required.' }
  }

  return {
    data: { contact_name, email, company_name, phone },
  }
}
