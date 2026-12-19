import 'dotenv/config'
import { findModel } from '@modelwise/engine'
import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: z.string().min(1),
  /** Leave empty to run with the AI intake switched off; the manual form still works. */
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_INTAKE_MODEL: z.string().default('gpt-6-luna'),
  /** Hard daily cap on LLM spend. The brief's limit is $5; we stop at $4 for headroom. */
  LLM_DAILY_CAP_USD: z.coerce.number().positive().max(5).default(4),
  /** Leave empty to save leads without sending email. */
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('ModelWise <onboarding@resend.dev>'),
  /** Public URL of the frontend, used for report links in emails. */
  PUBLIC_APP_URL: z.string().url().default('http://localhost:5173'),
})

export type Config = {
  databaseUrl: string
  port: number
  allowedOrigins: string[]
  openaiApiKey: string | null
  intakeModel: string
  dailyCapUsd: number
  resendApiKey: string | null
  emailFrom: string
  appUrl: string
}

export function loadConfig(): Config {
  const result = envSchema.safeParse(process.env)
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new Error(`Invalid environment variables: ${fields}. See backend/.env.example.`)
  }
  const env = result.data
  if (!findModel(env.OPENAI_INTAKE_MODEL)) {
    throw new Error(`OPENAI_INTAKE_MODEL "${env.OPENAI_INTAKE_MODEL}" has no price in the engine, so spend can't be capped.`)
  }
  return {
    databaseUrl: env.DATABASE_URL,
    port: env.PORT,
    // Browsers send the origin without a trailing slash, so strip one pasted from a dashboard.
    allowedOrigins: env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim().replace(/\/$/, '')),
    openaiApiKey: env.OPENAI_API_KEY?.trim() || null,
    intakeModel: env.OPENAI_INTAKE_MODEL,
    dailyCapUsd: env.LLM_DAILY_CAP_USD,
    resendApiKey: env.RESEND_API_KEY?.trim() || null,
    emailFrom: env.EMAIL_FROM,
    appUrl: env.PUBLIC_APP_URL.replace(/\/$/, ''),
  }
}
