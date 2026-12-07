export const ROLES = [
  'Administrator',
  'Support head',
  'Support agent',
  'Customer',
] as const

export type SaaSRole = (typeof ROLES)[number]
