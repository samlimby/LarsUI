import { LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { useId, useState } from 'react'
import { BarChart } from './BarChart'
import { formatCurrency, formatPercent, niceDomain } from './format'
import './Charts.css'
import { CHART_COLORS } from './types'
import { LineChart } from './LineChart'
import { DonutChart, PieChart } from './ShareChart'
import { SankeyChart } from './SankeyChart'

const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'] as const
const INCOME = [3200, 4100, 3600, 6400, 4800, 8000]
const EXPENSES = [2400, 2700, 2900, 2600, 3300, 3100]

const RANGES = [
  { value: '1D', label: '1D' },
  { value: '5D', label: '5D' },
  { value: '1M', label: '1M' },
  { value: '3M', label: '3M' },
  { value: 'YTD', label: 'YTD' },
  { value: '1Y', label: '1Y' },
  { value: '5Y', label: '5Y' },
] as const

const NET_WORTH = {
  '1D': {
    categories: ['9:30', '11:00', '12:30', '2:00', '3:30', '4:00'],
    current: [127200, 127850, 128120, 127640, 128220, 128400],
    previous: [126400, 126820, 127140, 126910, 127380, 127620],
    change: '+0.6%',
  },
  '5D': {
    categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    current: [126100, 126800, 127400, 127900, 128400],
    previous: [124800, 125200, 125600, 126100, 126400],
    change: '+1.6%',
  },
  '1M': {
    categories: ['W1', 'W2', 'W3', 'W4'],
    current: [124200, 125600, 127100, 128400],
    previous: [121400, 122800, 123900, 124600],
    change: '+3.0%',
  },
  '3M': {
    categories: ['Jul', 'Aug', 'Sep'],
    current: [112100, 122100, 128400],
    previous: [95800, 102100, 107900],
    change: '+19.0%',
  },
  YTD: {
    categories: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
    current: [87900, 94200, 104200, 112100, 122100, 128400],
    previous: [84200, 87900, 92100, 95800, 102100, 107900],
    change: '+18.9%',
  },
  '1Y': {
    categories: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
    current: [98200, 101400, 99600, 103800, 106200, 104900, 108400, 111200, 114800, 118600, 123400, 128400],
    previous: [91200, 93400, 90800, 94600, 96200, 95100, 97800, 99400, 101200, 103800, 105900, 107900],
    change: '+19.0%',
  },
  '5Y': {
    categories: ['2021', '2022', '2023', '2024', '2025'],
    current: [64200, 71800, 86400, 109200, 128400],
    previous: [59800, 67400, 79200, 94800, 107900],
    change: '+19.0%',
  },
} as const

function paddedDomain(values: readonly number[]) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const pad = Math.max((high - low) * 0.12, high * 0.008)
  return niceDomain(low - pad, high + pad)
}

function ChartRange({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const name = useId()
  const reduceMotion = useReducedMotion()
  return (
    <fieldset className="lars-chart__range">
      <legend className="lars-chart__sr">{label}</legend>
      <LayoutGroup id={name}>
        {RANGES.map((option) => {
          const selected = option.value === value
          return (
            <label className="lars-chart__range-item" data-selected={selected ? 'true' : undefined} key={option.value}>
              <input
                checked={selected}
                className="lars-chart__sr"
                name={name}
                onChange={() => onChange(option.value)}
                type="radio"
                value={option.value}
              />
              {selected && (
                reduceMotion
                  ? <span aria-hidden="true" className="lars-chart__range-indicator" />
                  : (
                    <motion.span
                      aria-hidden="true"
                      className="lars-chart__range-indicator"
                      layoutId={`${name}-range`}
                      transition={{ type: 'spring', duration: 0.32, bounce: 0 }}
                    />
                  )
              )}
              <span>{option.label}</span>
            </label>
          )
        })}
      </LayoutGroup>
    </fieldset>
  )
}

function axisFigures(value: number) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)
}

function NetWorth({ structured }: { structured: boolean }) {
  const [range, setRange] = useState<(typeof RANGES)[number]['value']>('YTD')
  const data = NET_WORTH[range]
  const domain = range === 'YTD'
    ? { min: 80000, max: 140000, tickCount: 4 }
    : paddedDomain([...data.current, ...data.previous])

  return (
    <LineChart
      axis="right"
      categories={data.categories}
      change={data.change}
      domain={structured ? domain : undefined}
      formatValue={structured ? axisFigures : undefined}
      grid={structured ? 'both' : 'horizontal'}
      label="Net worth"
      series={[
        { id: 'current', label: 'This year', color: 'teal', fill: true, values: data.current },
        { id: 'previous', label: 'Last year', color: 'indigo', values: data.previous },
      ]}
      seriesKey={range}
      structured={structured}
      tickCount={domain.tickCount}
      toolbar={structured ? <ChartRange label="Range" onChange={(next) => setRange(next as typeof range)} value={range} /> : undefined}
      value="$128,400"
    />
  )
}

function ChartScale() {
  return (
    <ul aria-label="Chart colors" className="lars-chart-scale">
      {CHART_COLORS.map((color) => (
        <li key={color}>
          <span aria-hidden="true" className="lars-chart__swatch" data-color={color} />
          {color}
        </li>
      ))}
    </ul>
  )
}

const CASH_FLOW = {
  label: 'Cash flow',
  value: '$6,420',
  categories: MONTHS,
  series: [
    { id: 'income', label: 'Income', color: 'green' as const, values: INCOME },
    { id: 'expenses', label: 'Expenses', color: 'tomato' as const, values: EXPENSES },
  ],
}

export type ChartDemoKind = 'bar' | 'line' | 'donut' | 'pie' | 'sankey'
export type ChartDemoLine = 'unstructured' | 'structured' | 'sparkline' | 'callout'
export type ChartDemoTiers = 'two' | 'three'
export type ChartDemoCenter = 'off' | 'largest' | 'total'

const SPENDING = [
  { id: 'housing', label: 'Housing', value: 2240, color: 'blue' as const },
  { id: 'food', label: 'Food', value: 1680, color: 'orange' as const },
  { id: 'transport', label: 'Transport', value: 1120, color: 'teal' as const },
  { id: 'shopping', label: 'Shopping', value: 1260, color: 'violet' as const },
  { id: 'other', label: 'Other', value: 700, color: 'neutral' as const },
  { id: 'utilities', label: 'Utilities', value: 560, color: 'cyan' as const },
  { id: 'health', label: 'Health', value: 420, color: 'jade' as const },
  { id: 'fun', label: 'Fun', value: 280, color: 'pink' as const },
]

const ASSETS = [
  { id: 'cash', label: 'Cash', value: 29240, color: 'blue' as const },
  { id: 'brokerage', label: 'Brokerage', value: 18920, color: 'violet' as const },
  { id: 'home', label: 'Home', value: 13760, color: 'iris' as const },
  { id: 'retirement', label: 'Retirement', value: 10320, color: 'jade' as const },
  { id: 'crypto', label: 'Crypto', value: 7740, color: 'tomato' as const },
  { id: 'other', label: 'Other', value: 6020, color: 'cyan' as const },
  { id: 'collectibles', label: 'Collectibles', value: 4300, color: 'amber' as const },
  { id: 'business', label: 'Business', value: 5100, color: 'green' as const },
]

const TWO_TIER = [
  { id: 'housing', label: 'Housing', value: 4700, color: 'indigo' as const },
  { id: 'food', label: 'Food', value: 2700, color: 'orange' as const },
  { id: 'transport', label: 'Transport', value: 1700, color: 'teal' as const },
  { id: 'savings', label: 'Savings', value: 2000, color: 'green' as const },
  { id: 'other', label: 'Uncategorized', value: 1300, color: 'neutral' as const },
  { id: 'utilities', label: 'Utilities', value: 900, color: 'blue' as const },
  { id: 'health', label: 'Health', value: 800, color: 'jade' as const },
]

const THREE_TIER = [
  { id: 'housing', label: 'Housing', value: 3600, color: 'indigo' as const, group: 'needs' },
  { id: 'utilities', label: 'Utilities', value: 1200, color: 'blue' as const, group: 'needs' },
  { id: 'transport', label: 'Transport', value: 1600, color: 'teal' as const, group: 'needs' },
  { id: 'food', label: 'Food', value: 2500, color: 'orange' as const, group: 'wants' },
  { id: 'shopping', label: 'Shopping', value: 1500, color: 'amber' as const, group: 'wants' },
  { id: 'emergency', label: 'Emergency', value: 1200, color: 'green' as const, group: 'saved' },
  { id: 'investments', label: 'Investments', value: 800, color: 'jade' as const, group: 'saved' },
]

const THREE_GROUPS = [
  { id: 'needs', label: 'Needs', color: 'indigo' as const },
  { id: 'wants', label: 'Wants', color: 'orange' as const },
  { id: 'saved', label: 'Saved', color: 'green' as const },
]

const THREE_TIER_PRIORITY = ['housing', 'food', 'emergency', 'utilities', 'shopping', 'transport', 'investments']

function sliceCount(count: number | undefined, fallback: number, max: number) {
  return Math.max(2, Math.min(count ?? fallback, max))
}

function shareTotal(slices: readonly { value: number }[]) {
  return slices.reduce((sum, slice) => sum + slice.value, 0)
}

function largestSlice<T extends { value: number }>(slices: readonly T[]) {
  return slices.reduce((best, slice) => (slice.value > best.value ? slice : best))
}

function spendingSlices(count?: number) {
  return SPENDING.slice(0, sliceCount(count, 5, SPENDING.length))
}

function assetSlices(count?: number) {
  return ASSETS.slice(0, sliceCount(count, 6, ASSETS.length))
}

function twoTier(count?: number) {
  const ends = TWO_TIER.slice(0, sliceCount(count, 5, TWO_TIER.length))
  const total = shareTotal(ends)
  return {
    total,
    nodes: [
      { id: 'income', label: 'Income', column: 0, color: 'indigo' as const, value: total },
      ...ends.map((item) => ({ id: item.id, label: item.label, column: 1, color: item.color })),
    ],
    links: ends.map((item) => ({ source: 'income', target: item.id, value: item.value })),
  }
}

function threeTier(count?: number) {
  const keep = new Set(THREE_TIER_PRIORITY.slice(0, Math.max(3, Math.min(count ?? 7, THREE_TIER.length))))
  const ends = THREE_TIER.filter((item) => keep.has(item.id))
  const groups = THREE_GROUPS.filter((group) => ends.some((item) => item.group === group.id))
  const total = shareTotal(ends)
  return {
    total,
    nodes: [
      { id: 'income', label: 'Income', column: 0, color: 'indigo' as const, value: total },
      ...groups.map((group) => ({ id: group.id, label: group.label, column: 1, color: group.color })),
      ...ends.map((item) => ({ id: item.id, label: item.label, column: 2, color: item.color })),
    ],
    links: [
      ...groups.map((group) => ({
        source: 'income',
        target: group.id,
        value: shareTotal(ends.filter((item) => item.group === group.id)),
      })),
      ...ends.map((item) => ({ source: item.group, target: item.id, value: item.value })),
    ],
  }
}

function sankeyModel(tiers: ChartDemoTiers, flows?: number) {
  return tiers === 'three' ? threeTier(flows) : twoTier(flows)
}

export function ChartExample({
  kind,
  orientation = 'vertical',
  structured = false,
  center = 'largest',
  legend = true,
  line = 'unstructured',
  segments,
  flows,
  labels = true,
  tiers = 'two',
  total = true,
}: {
  kind: ChartDemoKind
  orientation?: 'vertical' | 'horizontal'
  structured?: boolean
  center?: ChartDemoCenter
  legend?: boolean
  line?: ChartDemoLine
  segments?: number
  flows?: number
  labels?: boolean
  tiers?: ChartDemoTiers
  total?: boolean
}) {
  if (kind === 'bar' && orientation === 'horizontal') {
    return (
      <BarChart
        categories={['Collected', 'Open', 'Overdue']}
        label="Invoices"
        orientation="horizontal"
        series={[{
          id: 'invoices',
          label: 'Invoices',
          color: 'blue',
          colors: ['green', 'blue', 'tomato'],
          values: [18400, 9200, 2100],
        }]}
        value="$9,200"
      />
    )
  }

  if (kind === 'bar') {
    return <BarChart {...CASH_FLOW} maximum={structured ? 8000 : undefined} structured={structured} />
  }

  if (kind === 'line' && (line === 'unstructured' || line === 'structured')) {
    return <NetWorth structured={line === 'structured'} />
  }

  if (kind === 'line' && line === 'sparkline') {
    return (
      <LineChart
        categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
        label="Balance"
        series={[{ id: 'balance', label: 'Balance', color: 'teal', fill: true, values: [4200, 4380, 4310, 4520, 4480, 4710, 4860] }]}
        sparkline
        value="$4,860"
      />
    )
  }

  if (kind === 'line') {
    return (
      <LineChart
        callout={{ title: 'Today, 21:42', value: '$2.42' }}
        categories={['00:00', '4:00', '8:00', '12:00', '16:00', '20:00', '24:00']}
        categoryLabels="ends"
        domain={{ min: 0, max: 3 }}
        label="Gross volume"
        series={[{ id: 'volume', label: 'Volume', color: 'violet', values: [0.4, 0.42, 0.38, 0.41, 0.4, 0.55, 2.42] }]}
        value="$2.42"
      />
    )
  }

  if (kind === 'donut') {
    const slices = spendingSlices(segments)
    const amount = shareTotal(slices)
    const lead = largestSlice(slices)
    return (
      <DonutChart
        centerLabel={center === 'off' ? undefined : center === 'total' ? 'Total' : lead.label}
        centerValue={center === 'off' ? undefined : center === 'total' ? formatCurrency(amount) : formatPercent(lead.value, amount)}
        label="Spending"
        legend={legend}
        slices={slices}
        value={total ? formatCurrency(amount) : undefined}
      />
    )
  }

  if (kind === 'pie') {
    const slices = assetSlices(segments)
    return (
      <PieChart
        label="Asset breakdown"
        legend={legend}
        slices={slices}
        value={total ? formatCurrency(shareTotal(slices)) : undefined}
      />
    )
  }

  const flow = sankeyModel(tiers, flows)
  return (
    <SankeyChart
      label="Spending flow"
      labels={labels}
      links={flow.links}
      nodes={flow.nodes}
      value={total ? formatCurrency(flow.total) : undefined}
    />
  )
}

function sliceCode(slices: readonly { id: string; label: string; value: number; color: string }[]) {
  return slices.map((slice) => `    { id: '${slice.id}', label: '${slice.label}', value: ${slice.value}, color: '${slice.color}' },`).join('\n')
}

function nodeCode(nodes: readonly { id: string; label: string; column: number; color: string; value?: number }[]) {
  return nodes.map((node) => `        { id: '${node.id}', label: '${node.label}', column: ${node.column}, color: '${node.color}'${node.value == null ? '' : `, value: ${node.value}`} },`).join('\n')
}

function linkCode(links: readonly { source: string; target: string; value: number }[]) {
  return links.map((link) => `        { source: '${link.source}', target: '${link.target}', value: ${link.value} },`).join('\n')
}

export function chartExampleCode({
  kind,
  orientation = 'vertical',
  structured = false,
  center = 'largest',
  legend = true,
  line = 'unstructured',
  segments,
  flows,
  labels = true,
  tiers = 'two',
  total = true,
}: {
  kind: ChartDemoKind
  orientation?: 'vertical' | 'horizontal'
  structured?: boolean
  center?: ChartDemoCenter
  legend?: boolean
  line?: ChartDemoLine
  segments?: number
  flows?: number
  labels?: boolean
  tiers?: ChartDemoTiers
  total?: boolean
}) {
  if (kind === 'bar' && orientation === 'horizontal') {
    return `import { BarChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <BarChart
      label="Invoices"
      value="$9,200"
      orientation="horizontal"
      categories={['Collected', 'Open', 'Overdue']}
      series={[{
        id: 'invoices',
        label: 'Invoices',
        color: 'blue',
        colors: ['green', 'blue', 'tomato'],
        values: [18400, 9200, 2100],
      }]}
    />
  )
}`
  }

  if (kind === 'bar') {
    return `import { BarChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <BarChart
      label="Cash flow"
      value="$6,420"
      categories={['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep']}
      series={[
        { id: 'income', label: 'Income', color: 'green', values: [3200, 4100, 3600, 6400, 4800, 8000] },
        { id: 'expenses', label: 'Expenses', color: 'tomato', values: [2400, 2700, 2900, 2600, 3300, 3100] },
      ]}${structured ? '\n      structured\n      maximum={8000}' : ''}
    />
  )
}`
  }

  if (kind === 'line' && line === 'structured') {
    return `import { LineChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <LineChart
      label="Net worth"
      value="$128,400"
      change="+18.9%"
      structured
      axis="right"
      grid="both"
      domain={{ min: 80000, max: 140000 }}
      tickCount={4}
      categories={['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep']}
      formatValue={(value) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)}
      series={[
        { id: 'current', label: 'This year', color: 'teal', fill: true, values: [87900, 94200, 104200, 112100, 122100, 128400] },
        { id: 'previous', label: 'Last year', color: 'indigo', values: [84200, 87900, 92100, 95800, 102100, 107900] },
      ]}
    />
  )
}`
  }

  if (kind === 'line' && line === 'sparkline') {
    return `import { LineChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <LineChart
      label="Balance"
      value="$4,860"
      sparkline
      categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
      series={[{ id: 'balance', label: 'Balance', color: 'teal', fill: true, values: [4200, 4380, 4310, 4520, 4480, 4710, 4860] }]}
    />
  )
}`
  }

  if (kind === 'line' && line === 'callout') {
    return `import { LineChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <LineChart
      label="Gross volume"
      value="$2.42"
      categoryLabels="ends"
      domain={{ min: 0, max: 3 }}
      callout={{ title: 'Today, 21:42', value: '$2.42' }}
      categories={['00:00', '4:00', '8:00', '12:00', '16:00', '20:00', '24:00']}
      series={[{ id: 'volume', label: 'Volume', color: 'violet', values: [0.4, 0.42, 0.38, 0.41, 0.4, 0.55, 2.42] }]}
    />
  )
}`
  }

  if (kind === 'line') {
    return `import { LineChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <LineChart
      label="Net worth"
      value="$128,400"
      change="+18.9%"
      categories={['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep']}
      series={[
        { id: 'current', label: 'This year', color: 'teal', fill: true, values: [87900, 94200, 104200, 112100, 122100, 128400] },
        { id: 'previous', label: 'Last year', color: 'indigo', values: [84200, 87900, 92100, 95800, 102100, 107900] },
      ]}
    />
  )
}`
  }

  if (kind === 'donut') {
    const slices = spendingSlices(segments)
    const amount = shareTotal(slices)
    const lead = largestSlice(slices)
    const centerAttrs = center === 'off'
      ? ''
      : center === 'total'
        ? `\n      centerLabel="Total"\n      centerValue="${formatCurrency(amount)}"`
        : `\n      centerLabel="${lead.label}"\n      centerValue="${formatPercent(lead.value, amount)}"`
    return `import { DonutChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <DonutChart
      label="Spending"${total ? `\n      value="${formatCurrency(amount)}"` : ''}${centerAttrs}${legend ? '' : '\n      legend={false}'}
      slices={[
${sliceCode(slices)}
      ]}
    />
  )
}`
  }

  if (kind === 'pie') {
    const slices = assetSlices(segments)
    return `import { PieChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <PieChart
      label="Asset breakdown"${total ? `\n      value="${formatCurrency(shareTotal(slices))}"` : ''}${legend ? '' : '\n      legend={false}'}
      slices={[
${sliceCode(slices)}
      ]}
    />
  )
}`
  }

  const flow = sankeyModel(tiers, flows)
  return `import { SankeyChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <SankeyChart
      label="Spending flow"${total ? `\n      value="${formatCurrency(flow.total)}"` : ''}${labels ? '' : '\n      labels={false}'}
      nodes={[
${nodeCode(flow.nodes)}
      ]}
      links={[
${linkCode(flow.links)}
      ]}
    />
  )
}`
}

export function ChartsStage() {
  return (
    <div className="lars-stage lars-stage--charts">
      <div className="lars-charts__stage">
        <BarChart {...CASH_FLOW} />
      </div>
    </div>
  )
}

export function ChartsGallery() {
  return (
    <div className="lars-charts">
      <section aria-labelledby="chart-colors-title" className="lars-charts__group">
        <h2 id="chart-colors-title">Colors</h2>
        <ChartScale />
      </section>

      <section aria-labelledby="chart-bars-title" className="lars-charts__group">
        <h2 id="chart-bars-title">Bars</h2>
        <div className="lars-charts__grid">
          <BarChart
            categories={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']}
            label="Revenue"
            series={[{ id: 'revenue', label: 'Revenue', color: 'blue', values: [18400, 16200, 21100, 19800, 24600, 22800] }]}
            value="$22,800"
          />
          <BarChart
            categories={['Collected', 'Open', 'Overdue']}
            label="Invoices"
            orientation="horizontal"
            series={[{
              id: 'invoices',
              label: 'Invoices',
              color: 'blue',
              colors: ['green', 'blue', 'tomato'],
              values: [18400, 9200, 2100],
            }]}
            value="$9,200"
          />
          <BarChart {...CASH_FLOW} />
          <BarChart {...CASH_FLOW} maximum={8000} structured />
        </div>
      </section>

      <section aria-labelledby="chart-lines-title" className="lars-charts__group">
        <h2 id="chart-lines-title">Lines</h2>
        <div className="lars-charts__grid">
          <NetWorth structured={false} />
          <div className="lars-charts__wide">
            <NetWorth structured />
          </div>
          <LineChart
            callout={{ title: 'Today, 21:42', value: '$2.42' }}
            categories={['00:00', '4:00', '8:00', '12:00', '16:00', '20:00', '24:00']}
            categoryLabels="ends"
            domain={{ min: 0, max: 3 }}
            label="Gross volume"
            series={[{ id: 'volume', label: 'Volume', color: 'violet', values: [0.4, 0.42, 0.38, 0.41, 0.4, 0.55, 2.42] }]}
            value="$2.42"
          />
          <LineChart
            categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
            label="Balance"
            series={[{ id: 'balance', label: 'Balance', color: 'teal', fill: true, values: [4200, 4380, 4310, 4520, 4480, 4710, 4860] }]}
            sparkline
            value="$4,860"
          />
        </div>
      </section>

      <section aria-labelledby="chart-shares-title" className="lars-charts__group">
        <h2 id="chart-shares-title">Shares</h2>
        <div className="lars-charts__grid">
          <DonutChart
            centerLabel="Housing"
            centerValue="32%"
            label="Spending"
            slices={[
              { id: 'housing', label: 'Housing', value: 2240, color: 'blue' },
              { id: 'food', label: 'Food', value: 1680, color: 'orange' },
              { id: 'transport', label: 'Transport', value: 1120, color: 'teal' },
              { id: 'shopping', label: 'Shopping', value: 1260, color: 'violet' },
              { id: 'other', label: 'Other', value: 700, color: 'neutral' },
            ]}
            value="$7,000"
          />
          <DonutChart
            label="Budget"
            slices={[
              { id: 'needs', label: 'Needs', value: 1680, color: 'blue' },
              { id: 'wants', label: 'Wants', value: 1092, color: 'jade' },
              { id: 'savings', label: 'Savings', value: 840, color: 'iris' },
              { id: 'left', label: 'Left', value: 588, color: 'pink' },
            ]}
            value="$4,200"
          />
          <PieChart
            label="Asset breakdown"
            slices={[
              { id: 'cash', label: 'Cash', value: 29240, color: 'blue' },
              { id: 'brokerage', label: 'Brokerage', value: 18920, color: 'violet' },
              { id: 'home', label: 'Home', value: 13760, color: 'iris' },
              { id: 'retirement', label: 'Retirement', value: 10320, color: 'jade' },
              { id: 'crypto', label: 'Crypto', value: 7740, color: 'tomato' },
              { id: 'other', label: 'Other', value: 6020, color: 'cyan' },
            ]}
            value="$86,000"
          />
          <PieChart
            label="Allocation"
            slices={[
              { id: 'stocks', label: 'Stocks', value: 62500, color: 'teal' },
              { id: 'bonds', label: 'Bonds', value: 62500, color: 'blue' },
              { id: 'cash', label: 'Cash', value: 62500, color: 'amber' },
              { id: 'real-estate', label: 'Real estate', value: 62500, color: 'violet' },
            ]}
            value="$250,000"
          />
        </div>
      </section>

      <section aria-labelledby="chart-flows-title" className="lars-charts__group">
        <h2 id="chart-flows-title">Flows</h2>
        <div className="lars-charts__grid">
          <div className="lars-charts__wide">
            <SankeyChart
              label="Spending flow"
              links={[
                { source: 'income', target: 'housing', value: 4700 },
                { source: 'income', target: 'food', value: 2700 },
                { source: 'income', target: 'transport', value: 1700 },
                { source: 'income', target: 'savings', value: 2000 },
                { source: 'income', target: 'other', value: 1300 },
              ]}
              nodes={[
                { id: 'income', label: 'Income', column: 0, color: 'indigo', value: 12400 },
                { id: 'housing', label: 'Housing', column: 1, color: 'indigo' },
                { id: 'food', label: 'Food', column: 1, color: 'orange' },
                { id: 'transport', label: 'Transport', column: 1, color: 'teal' },
                { id: 'savings', label: 'Savings', column: 1, color: 'green' },
                { id: 'other', label: 'Uncategorized', column: 1, color: 'neutral' },
              ]}
              value="$12,400"
            />
          </div>
          <div className="lars-charts__wide">
            <SankeyChart
              label="Spending flow"
              links={[
                { source: 'income', target: 'needs', value: 6400 },
                { source: 'income', target: 'wants', value: 4000 },
                { source: 'income', target: 'saved', value: 2000 },
                { source: 'needs', target: 'housing', value: 3600 },
                { source: 'needs', target: 'utilities', value: 1200 },
                { source: 'needs', target: 'transport', value: 1600 },
                { source: 'wants', target: 'food', value: 2500 },
                { source: 'wants', target: 'shopping', value: 1500 },
                { source: 'saved', target: 'emergency', value: 1200 },
                { source: 'saved', target: 'investments', value: 800 },
              ]}
              nodes={[
                { id: 'income', label: 'Income', column: 0, color: 'indigo', value: 12400 },
                { id: 'needs', label: 'Needs', column: 1, color: 'indigo' },
                { id: 'wants', label: 'Wants', column: 1, color: 'orange' },
                { id: 'saved', label: 'Saved', column: 1, color: 'green' },
                { id: 'housing', label: 'Housing', column: 2, color: 'indigo' },
                { id: 'utilities', label: 'Utilities', column: 2, color: 'blue' },
                { id: 'transport', label: 'Transport', column: 2, color: 'teal' },
                { id: 'food', label: 'Food', column: 2, color: 'orange' },
                { id: 'shopping', label: 'Shopping', column: 2, color: 'amber' },
                { id: 'emergency', label: 'Emergency', column: 2, color: 'green' },
                { id: 'investments', label: 'Investments', column: 2, color: 'jade' },
              ]}
              value="$12,400"
            />
          </div>
        </div>
      </section>
    </div>
  )
}
