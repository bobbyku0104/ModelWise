import { Router } from 'express'
import { REPORT_ID_PATTERN, type ReportStore } from '../reports/reportStore'
import { DEFAULT_META, fallbackPage, injectMeta, reportMeta, type ShareMeta } from './shareMeta'

export type ShareDeps = {
  reports: ReportStore
  /** Public frontend URL. Share pages and images are served under it (Vercel forwards /r/* and /og/* here). */
  appUrl: string
  /** Fetches the frontend's index.html so the shared page loads the normal app. */
  loadAppHtml: () => Promise<string>
  renderImage: (totals: Parameters<typeof reportMeta>[0]) => Promise<Buffer>
}

/**
 * Caches the app's index.html briefly so each share view doesn't refetch it. Kept short because
 * the cached copy names the hashed JS/CSS files, and after a frontend redeploy the old ones are gone.
 */
export function cachedAppHtml(appUrl: string, ttlMs = 30_000): () => Promise<string> {
  let cache: { html: string; at: number } | null = null
  return async () => {
    if (cache && Date.now() - cache.at < ttlMs) return cache.html
    const res = await fetch(`${appUrl}/index.html`, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error(`index.html returned ${res.status}`)
    cache = { html: await res.text(), at: Date.now() }
    return cache.html
  }
}

const IMAGE_CACHE_SIZE = 200

export function shareRoutes({ reports, appUrl, loadAppHtml, renderImage }: ShareDeps): Router {
  const router = Router()
  // Rendering costs ~100ms of CPU; a saved report's image never changes, so keep recent ones.
  const images = new Map<string, Buffer>()

  async function findReport(id: string) {
    return REPORT_ID_PATTERN.test(id) ? reports.findById(id) : null
  }

  async function sendPage(res: import('express').Response, status: number, meta: ShareMeta) {
    let html: string
    try {
      html = injectMeta(await loadAppHtml(), meta)
    } catch (error) {
      console.error('Could not load app HTML for share page:', error)
      html = fallbackPage(meta, appUrl)
    }
    res.status(status).type('html').set('Cache-Control', 'no-cache').send(html)
  }

  router.get('/r/:id', async (req, res) => {
    const url = `${appUrl}/r/${req.params.id}`
    const stored = await findReport(req.params.id)
    if (!stored) {
      await sendPage(res, 404, { ...DEFAULT_META, url, image: null })
      return
    }
    await sendPage(res, 200, reportMeta(stored.report.totals, url, `${appUrl}/og/${stored.id}.png`))
  })

  router.get('/og/:file', async (req, res) => {
    const id = req.params.file.replace(/\.png$/, '')
    let png = images.get(id)
    if (!png) {
      const stored = req.params.file.endsWith('.png') ? await findReport(id) : null
      if (!stored) {
        res.status(404).end()
        return
      }
      png = await renderImage(stored.report.totals)
      if (images.size >= IMAGE_CACHE_SIZE) images.delete(images.keys().next().value!)
      images.set(id, png)
    }
    // A saved report never changes, so its image can be cached for a long time.
    res.type('png').set('Cache-Control', 'public, max-age=86400, immutable').send(png)
  })

  return router
}
