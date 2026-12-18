import { MEANINGFUL_SAVINGS_MONTHLY, type Report } from '@modelwise/engine'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export type ShareMeta = { title: string; description: string; url: string; image: string | null }

export const DEFAULT_META = {
  title: 'ModelWise — LLM Cost Optimizer',
  description: 'See what your LLM API bill should cost: cheaper models, caching and batch savings in under a minute.',
}

/** Built from report totals only: a shared report never shows who made it. */
export function reportMeta(totals: Report['totals'], url: string, image: string): ShareMeta {
  const saves = totals.monthlySavings >= MEANINGFUL_SAVINGS_MONTHLY
  return {
    title: saves
      ? `This team could save ${usd.format(totals.annualSavings)} a year on LLM APIs`
      : 'This LLM setup is already efficient',
    description: saves
      ? `From ${usd.format(totals.currentMonthly)} to ${usd.format(totals.optimisedMonthly)} a month with cheaper models, caching and batching. Check your own bill with ModelWise.`
      : `${usd.format(totals.currentMonthly)} a month with little left to save. Check your own bill with ModelWise.`,
    url,
    image,
  }
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Replaces the page title and description in the app's index.html and adds Open Graph and Twitter tags. */
export function injectMeta(html: string, meta: ShareMeta): string {
  const title = escapeHtml(meta.title)
  const description = escapeHtml(meta.description)
  const tags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="ModelWise" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.url)}" />`,
    `<meta name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    ...(meta.image
      ? [
          `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
        ]
      : []),
  ].join('\n    ')

  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/, `<meta name="description" content="${description}" />`)
    .replace('</head>', `    ${tags}\n  </head>`)
}

/** Used only if the app's index.html can't be fetched: enough for link previews and a way through. */
export function fallbackPage(meta: ShareMeta, appUrl: string): string {
  const shell = `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title></title><meta name="description" content="" /></head><body><p><a href="${escapeHtml(appUrl)}">Open ModelWise</a></p></body></html>`
  return injectMeta(shell, meta)
}
