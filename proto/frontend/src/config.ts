const envNumber = (value: string | undefined, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export const MAX_VISITORS_PER_REGISTRATION = envNumber(
  import.meta.env.VITE_MAX_VISITORS_PER_REGISTRATION,
  10,
)

export const MAX_DAYS_N2 = envNumber(import.meta.env.VITE_MAX_DAYS_N2, 5)

export const HELP_URL = import.meta.env.VITE_HELP_URL || '#'
export const HELPDESK_URL = import.meta.env.VITE_HELPDESK_URL || '#'
