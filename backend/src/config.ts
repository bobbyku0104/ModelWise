import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: z.string().min(1),
})

export type Config = {
  databaseUrl: string
  port: number
  allowedOrigins: string[]
}

export function loadConfig(): Config {
  const result = envSchema.safeParse(process.env)
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new Error(`Invalid environment variables: ${missing}. See backend/.env.example.`)
  }
  return {
    databaseUrl: result.data.DATABASE_URL,
    port: result.data.PORT,
    allowedOrigins: result.data.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()),
  }
}
