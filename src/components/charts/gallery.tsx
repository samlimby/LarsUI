import { useState } from 'react'
import { SegmentedControl, type SegmentedControlType } from '../SegmentedControl'
import { BarChart } from './BarChart'
import { formatCurrency, niceDomain } from './format'
import './Charts.css'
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

function netWorthDomain(range: keyof typeof NET_WORTH) {
  const data = NET_WORTH[range]
  return range === 'YTD'
    ? { min: 80000, max: 140000, tickCount: 4 }
    : paddedDomain([...data.current, ...data.previous])
}

const axisNumberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

function axisFigures(value: number) {
  return axisNumberFormat.format(value)
}

function NetWorth({ axis = 'left', menu, rangeAppearance = 'square', structured }: {
  axis?: 'left' | 'right'
  menu?: boolean
  rangeAppearance?: SegmentedControlType | 'off'
  structured: boolean
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]['value']>('YTD')
  const data = NET_WORTH[range]
  const domain = netWorthDomain(range)

  return (
    <LineChart
      axis={axis}
      categories={data.categories}
      change={data.change}
      domain={structured ? domain : undefined}
      formatValue={structured ? axisFigures : undefined}
      grid={structured ? 'both' : 'horizontal'}
      label="Net worth"
      menu={menu}
      series={[
        { id: 'current', label: 'This year', color: 'teal', fill: true, values: data.current },
        { id: 'previous', label: 'Last year', color: 'indigo', values: data.previous },
      ]}
      seriesKey={range}
      structured={structured}
      tickCount={domain.tickCount}
      toolbar={structured && rangeAppearance !== 'off' ? (
        <SegmentedControl
          label="Range"
          onValueChange={(next) => setRange(next as typeof range)}
          options={RANGES}
          type={rangeAppearance}
          value={range}
        />
      ) : undefined}
      value="$128,400"
    />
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
export type ChartDemoTiers = 'two' | 'three' | 'four' | 'five'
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
  { id: 'needs', label: 'Needs', color: 'indigo' as const, account: 'expenses' },
  { id: 'wants', label: 'Wants', color: 'orange' as const, account: 'expenses' },
  { id: 'saved', label: 'Saved', color: 'green' as const, account: 'saving' },
]

const SPENDING_ACCOUNTS = [
  { id: 'expenses', label: 'Expenses', color: 'indigo' as const },
  { id: 'saving', label: 'Savings', color: 'green' as const },
]

const SPENDING_SUBGROUPS = [
  { id: 'household', label: 'Household', color: 'indigo' as const, group: 'needs', ends: ['housing', 'utilities'] },
  { id: 'mobility', label: 'Mobility', color: 'teal' as const, group: 'needs', ends: ['transport'] },
  { id: 'daily', label: 'Daily', color: 'orange' as const, group: 'wants', ends: ['food'] },
  { id: 'personal', label: 'Personal', color: 'amber' as const, group: 'wants', ends: ['shopping'] },
  { id: 'reserve', label: 'Reserve', color: 'green' as const, group: 'saved', ends: ['emergency', 'investments'] },
]

const THREE_TIER_PRIORITY = ['housing', 'food', 'emergency', 'utilities', 'shopping', 'transport', 'investments']

function sliceCount(count: number | undefined, fallback: number, max: number) {
  return Math.max(2, Math.min(count ?? fallback, max))
}

function shareTotal(slices: readonly { value: number }[]) {
  return slices.reduce((sum, slice) => sum + slice.value, 0)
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

function layeredSpending(tiers: Exclude<ChartDemoTiers, 'two'>, count?: number) {
  const keep = new Set(THREE_TIER_PRIORITY.slice(0, Math.max(3, Math.min(count ?? 7, THREE_TIER.length))))
  const ends = THREE_TIER.filter((item) => keep.has(item.id))
  const groups = THREE_GROUPS.filter((group) => ends.some((item) => item.group === group.id))
  const subgroups = tiers === 'three' ? [] : SPENDING_SUBGROUPS.filter((group) => group.ends.some((id) => keep.has(id)))
  const accounts = tiers === 'five' ? SPENDING_ACCOUNTS.filter((account) => groups.some((group) => group.account === account.id)) : []
  const groupColumn = tiers === 'five' ? 2 : 1
  const endColumn = groupColumn + (tiers === 'three' ? 1 : 2)
  const total = shareTotal(ends)
  return {
    total,
    nodes: [
      { id: 'income', label: 'Income', column: 0, color: 'indigo' as const, value: total },
      ...accounts.map((account) => ({ ...account, column: 1 })),
      ...groups.map((group) => ({ id: group.id, label: group.label, column: groupColumn, color: group.color })),
      ...subgroups.map((group) => ({ id: group.id, label: group.label, column: groupColumn + 1, color: group.color })),
      ...ends.map((item) => ({ id: item.id, label: item.label, column: endColumn, color: item.color })),
    ],
    links: [
      ...accounts.map((account) => ({
        source: 'income',
        target: account.id,
        value: shareTotal(ends.filter((item) => groups.some((group) => group.id === item.group && group.account === account.id))),
      })),
      ...groups.map((group) => ({
        source: tiers === 'five' ? group.account : 'income',
        target: group.id,
        value: shareTotal(ends.filter((item) => item.group === group.id)),
      })),
      ...subgroups.map((group) => ({
        source: group.group,
        target: group.id,
        value: shareTotal(ends.filter((item) => group.ends.includes(item.id))),
      })),
      ...ends.map((item) => ({
        source: subgroups.find((group) => group.ends.includes(item.id))?.id ?? item.group,
        target: item.id,
        value: item.value,
      })),
    ],
  }
}

function sankeyModel(tiers: ChartDemoTiers, flows?: number) {
  return tiers === 'two' ? twoTier(flows) : layeredSpending(tiers, flows)
}

type ChartDemoConfig = {
  kind: ChartDemoKind
  orientation?: 'vertical' | 'horizontal'
  grouped?: boolean
  barWidth?: 'narrow' | 'wide'
  structured?: boolean
  center?: ChartDemoCenter
  legend?: boolean
  line?: ChartDemoLine
  axis?: 'left' | 'right'
  rangeAppearance?: SegmentedControlType | 'off'
  menu?: boolean
  segments?: number
  flows?: number
  labels?: boolean
  tiers?: ChartDemoTiers
  total?: boolean
}

export function ChartExample({
  kind,
  orientation = 'vertical',
  grouped = true,
  barWidth = 'narrow',
  structured = false,
  center = 'largest',
  legend = true,
  line = 'unstructured',
  axis = 'left',
  rangeAppearance = 'square',
  menu,
  segments,
  flows,
  labels = true,
  tiers = 'two',
  total = true,
}: ChartDemoConfig) {
  if (kind === 'bar' && orientation === 'horizontal') {
    return (
      <BarChart
        barWidth={barWidth}
        categories={['Collected', 'Open', 'Overdue']}
        label="Invoices"
        menu={menu}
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
    return (
      <BarChart
        {...CASH_FLOW}
        barWidth={barWidth}
        grouped={grouped}
        maximum={structured ? 8000 : undefined}
        menu={menu}
        series={grouped ? CASH_FLOW.series : CASH_FLOW.series.slice(0, 1)}
        structured={structured}
      />
    )
  }

  if (kind === 'line' && (line === 'unstructured' || line === 'structured')) {
    return <NetWorth axis={axis} menu={menu} rangeAppearance={rangeAppearance} structured={line === 'structured'} />
  }

  if (kind === 'line' && line === 'sparkline') {
    return (
      <LineChart
        categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
        label="Balance"
        menu={menu}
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
        menu={menu}
        series={[{ id: 'volume', label: 'Volume', color: 'violet', values: [0.4, 0.42, 0.38, 0.41, 0.4, 0.55, 2.42] }]}
        value="$2.42"
      />
    )
  }

  if (kind === 'donut') {
    const slices = spendingSlices(segments)
    const amount = shareTotal(slices)
    return (
      <DonutChart
        center={center}
        label="Spending"
        legend={legend}
        menu={menu}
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
        menu={menu}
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
      menu={menu}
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
  grouped = true,
  barWidth = 'narrow',
  structured = false,
  center = 'largest',
  legend = true,
  line = 'unstructured',
  axis = 'left',
  rangeAppearance = 'square',
  menu,
  segments,
  flows,
  labels = true,
  tiers = 'two',
  total = true,
}: ChartDemoConfig) {
  const menuAttribute = menu ? '\n      menu' : ''
  const widthAttribute = barWidth === 'wide' ? '\n      barWidth="wide"' : ''

  if (kind === 'bar' && orientation === 'horizontal') {
    return `import { BarChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <BarChart
      label="Invoices"${menuAttribute}${widthAttribute}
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
      label="Cash flow"${menuAttribute}${widthAttribute}${grouped ? '' : '\n      grouped={false}'}
      value="$6,420"
      categories={['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep']}
      series={[
        { id: 'income', label: 'Income', color: 'green', values: [3200, 4100, 3600, 6400, 4800, 8000] },${grouped ? "\n        { id: 'expenses', label: 'Expenses', color: 'tomato', values: [2400, 2700, 2900, 2600, 3300, 3100] }," : ''}
      ]}${structured ? '\n      structured\n      maximum={8000}' : ''}
    />
  )
}`
  }

  if (kind === 'line' && line === 'structured') {
    const showRange = rangeAppearance !== 'off'
    const ranges = showRange ? RANGES : RANGES.filter(({ value }) => value === 'YTD')
    const rangeData = ranges.map(({ value }) => {
      const data = NET_WORTH[value]
      return `  '${value}': {
    categories: ${JSON.stringify(data.categories)},
    current: ${JSON.stringify(data.current)},
    previous: ${JSON.stringify(data.previous)},
    change: '${data.change}',
    domain: ${JSON.stringify(netWorthDomain(value))},
  },`
    }).join('\n')
    const rangeImport = showRange ? "import { useState } from 'react'\n" : ''
    const rangeSelector = showRange ? `
      toolbar={
        <SegmentedControl
          label="Range"
          options={Object.keys(RANGE_DATA).map(value => ({ value, label: value }))}
          value={range}
          onValueChange={(next) => setRange(next as keyof typeof RANGE_DATA)}
          type="${rangeAppearance}"
        />
      }` : ''
    return `${rangeImport}import { LineChart${showRange ? ', SegmentedControl' : ''} } from 'larsui'
import 'larsui/style.css'

const RANGE_DATA = {
${rangeData}
}

export function Example() {
  ${showRange ? "const [range, setRange] = useState<keyof typeof RANGE_DATA>('YTD')" : "const range = 'YTD'"}
  const data = RANGE_DATA[range]
  return (
    <LineChart
      label="Net worth"${menuAttribute}
      value="$128,400"
      change={data.change}
      structured
      axis="${axis}"
      grid="both"
      domain={data.domain}
      tickCount={data.domain.tickCount}
      categories={data.categories}
      formatValue={(value) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)}
      seriesKey={range}
      series={[
        { id: 'current', label: 'This year', color: 'teal', fill: true, values: data.current },
        { id: 'previous', label: 'Last year', color: 'indigo', values: data.previous },
      ]}${rangeSelector}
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
      label="Balance"${menuAttribute}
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
      label="Gross volume"${menuAttribute}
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
      label="Net worth"${menuAttribute}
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
    const centerAttrs = `\n      center="${center}"`
    return `import { DonutChart } from 'larsui'
import 'larsui/style.css'

export function Example() {
  return (
    <DonutChart
      label="Spending"${menuAttribute}${total ? `\n      value="${formatCurrency(amount)}"` : ''}${centerAttrs}${legend ? '' : '\n      legend={false}'}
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
      label="Asset breakdown"${menuAttribute}${total ? `\n      value="${formatCurrency(shareTotal(slices))}"` : ''}${legend ? '' : '\n      legend={false}'}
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
      label="Spending flow"${menuAttribute}${total ? `\n      value="${formatCurrency(flow.total)}"` : ''}${labels ? '' : '\n      labels={false}'}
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
