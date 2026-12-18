import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { MEANINGFUL_SAVINGS_MONTHLY, type Report } from '@modelwise/engine'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'

const require = createRequire(import.meta.url)
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

const COLORS = { ink: '#14181f', muted: '#5b6472', line: '#e3e6eb', canvas: '#f6f7f9', accent: '#0f6b5c' }

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 700; style: 'normal' }[]> | null = null
function loadFonts() {
  fonts ??= Promise.all(
    ([400, 700] as const).map(async (weight) => ({
      name: 'Inter',
      weight,
      style: 'normal' as const,
      data: await readFile(require.resolve(`@fontsource/inter/files/inter-latin-${weight}-normal.woff`)),
    })),
  )
  return fonts
}

type Node = { type: string; props: { style?: Record<string, unknown>; children?: Node | Node[] | string } }
const el = (type: string, style: Record<string, unknown>, children?: Node | Node[] | string): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children },
})

function stat(label: string, value: string, highlight = false): Node {
  return el('div', { flexDirection: 'column', gap: 8 }, [
    el('div', { fontSize: 26, color: COLORS.muted }, label),
    el('div', { fontSize: 56, fontWeight: 700, color: highlight ? COLORS.accent : COLORS.ink }, value),
  ])
}

/** 1200×630 PNG of the report's headline numbers. Totals only, so nothing identifies who made it. */
export async function renderOgImage(totals: Report['totals']): Promise<Buffer> {
  const saves = totals.monthlySavings >= MEANINGFUL_SAVINGS_MONTHLY
  const headline = saves ? `Save ${usd.format(totals.annualSavings)} a year on LLM APIs` : 'This LLM setup is already efficient'

  const tree = el(
    'div',
    { width: 1200, height: 630, boxSizing: 'border-box', flexDirection: 'column', justifyContent: 'space-between', padding: 64, backgroundColor: COLORS.canvas, fontFamily: 'Inter', color: COLORS.ink },
    [
      el('div', { fontSize: 30, fontWeight: 700, color: COLORS.accent }, 'ModelWise'),
      el('div', { fontSize: 64, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 }, headline),
      el('div', { gap: 72, paddingTop: 36, borderTop: `2px solid ${COLORS.line}` }, [
        stat('Spend today', `${usd.format(totals.currentMonthly)}/mo`),
        stat('After changes', `${usd.format(totals.optimisedMonthly)}/mo`, saves),
      ]),
    ],
  )

  const svg = await satori(tree as Parameters<typeof satori>[0], { width: 1200, height: 630, fonts: await loadFonts() })
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
}
