import { Resend } from 'resend'

export type EmailMessage = {
  to: string
  subject: string
  html: string
  text: string
  /** Stops a double-submitted form from sending the same email twice. */
  idempotencyKey: string
}

/** Returns true if the provider accepted the email. Never throws. */
export type Mailer = (message: EmailMessage) => Promise<boolean>

export function createResendMailer(apiKey: string, from: string): Mailer {
  const resend = new Resend(apiKey)
  return async ({ to, subject, html, text, idempotencyKey }) => {
    try {
      const { error } = await resend.emails.send({ from, to, subject, html, text }, { idempotencyKey })
      if (error) console.error('Email rejected:', error.name, error.message)
      return !error
    } catch (error) {
      console.error('Email failed:', error)
      return false
    }
  }
}
