const wholeCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const fractionalCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatCurrency(value: number) {
  const formatter = Math.abs(value) >= 100 || Number.isInteger(value) ? wholeCurrency : fractionalCurrency
  return formatter.format(value)
}

export function formatPercent(value: number, total: number) {
  if (total <= 0) return '0%'
  return `${Math.round((value / total) * 100)}%`
}

/**
 * Expand a data range onto a 1-2-5 step so every tick is a round figure
 * and the series still fills the plot.
 */
export function niceDomain(min: number, max: number) {
  const span = Math.max(max - min, 1)
  const power = 10 ** Math.floor(Math.log10(span / 4))
  const steps = [1, 2, 2.5, 5, 10, 20].map((factor) => factor * power)
  const step = steps.find((candidate) => {
    const start = Math.floor(min / candidate) * candidate
    const end = Math.ceil(max / candidate) * candidate
    const intervals = Math.round((end - start) / candidate)
    return intervals >= 3 && intervals <= 5
  }) ?? steps[steps.length - 1]
  const start = Math.floor(min / step) * step
  const end = Math.ceil(max / step) * step
  const tickCount = Math.round((end - start) / step) + 1
  return { min: start, max: end, tickCount }
}

/** A ceiling on a 1-2-5 scale so axis ticks land on readable numbers. */
export function niceMax(value: number) {
  if (value <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  const fraction = value / power
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return nice * power
}

export function axisTicks(max: number, count = 5) {
  return Array.from({ length: count }, (_, index) => (max / (count - 1)) * (count - 1 - index))
}
