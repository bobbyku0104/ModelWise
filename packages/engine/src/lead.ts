import { z } from 'zod'

export const SPEND_BANDS = ['under-1k', '1k-10k', '10k-50k', 'over-50k'] as const

export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  'under-1k': 'Under $1k / month',
  '1k-10k': '$1k – $10k / month',
  '10k-50k': '$10k – $50k / month',
  'over-50k': 'Over $50k / month',
}

const optionalText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((value) => value || undefined)

export const leadSchema = z.object({
  reportId: z.string().regex(/^[A-Za-z0-9_-]{12}$/),
  email: z.email('Enter a valid email address').max(254),
  company: optionalText,
  role: optionalText,
  spendBand: z.enum(SPEND_BANDS).optional(),
  wantsCall: z.boolean().default(false),
  wantsPriceAlerts: z.boolean().default(false),
  /** Honeypot: hidden from people, so only bots fill it in. */
  website: z.string().optional(),
})

export type LeadInput = z.input<typeof leadSchema>
export type Lead = z.output<typeof leadSchema>
