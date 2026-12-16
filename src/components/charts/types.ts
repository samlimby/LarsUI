export const CHART_COLORS = [
  'indigo',
  'blue',
  'cyan',
  'teal',
  'jade',
  'green',
  'amber',
  'orange',
  'tomato',
  'pink',
  'violet',
  'iris',
] as const

export type ChartColor = (typeof CHART_COLORS)[number] | 'neutral'

export type ChartSeries = {
  id: string
  label: string
  color: ChartColor
  values: readonly number[]
  /** Per-category color. Falls back to `color`. */
  colors?: readonly ChartColor[]
}

export type ChartSlice = {
  id: string
  label: string
  value: number
  color: ChartColor
}
