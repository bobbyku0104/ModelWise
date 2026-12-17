const wholeDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const cents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

/** Whole dollars for normal amounts; cents only when the amount is small enough that they matter. */
export function formatUsd(amount: number): string {
  return Math.abs(amount) < 10 && amount !== 0 ? cents.format(amount) : wholeDollars.format(amount)
}

export function formatCount(value: number): string {
  return compactNumber.format(value)
}

export function formatPercent(part: number, whole: number): string {
  if (whole <= 0) return '0%'
  return `${Math.round((part / whole) * 100)}%`
}
