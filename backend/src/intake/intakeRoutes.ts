import { Router, type RequestHandler } from 'express'
import { intakeRequestSchema } from './intakeSchema'
import { runIntake, type IntakeDeps } from './intakeService'

export function intakeRoutes(deps: IntakeDeps, limiter: RequestHandler): Router {
  const router = Router()

  router.post('/', limiter, async (req, res) => {
    const parsed = intakeRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, reason: 'invalid-input', error: parsed.error.issues[0]?.message })
      return
    }
    // Failures are a normal outcome here (the form is the fallback), so they return 200 with ok: false.
    res.json(await runIntake(parsed.data.description, deps))
  })

  return router
}
