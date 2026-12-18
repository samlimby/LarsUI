import type { ReactNode } from 'react'
import { ChartTooltip } from '../Tooltip'
import { formatCurrency, niceMax } from './format'
import { ChartFrame, ChartLegend, chartTooltipSide, useChartPointer, useSeriesVisibility } from './parts'
import type { ChartSeries } from './types'

const PLOT = 160
const TOP = 8
const BOTTOM = 152

export type LineChartProps = {
  label: string
  value?: string
  change?: string
  categories: readonly string[]
  series: readonly (ChartSeries & { fill?: boolean })[]
  structured?: boolean
  /** Side of the Y-axis in structured charts. Defaults to left. */
  axis?: 'left' | 'right'
  /** Vertical rules, as on a quote chart. */
  grid?: 'horizontal' | 'both'
  /** Show only the first and last category, for a 24-hour axis. */
  categoryLabels?: 'all' | 'ends'
  sparkline?: boolean
  menu?: boolean
  /** Keep a readout on the last point until the reader chooses another. */
  callout?: { title: string; value: string }
  toolbar?: ReactNode
  formatValue?: (value: number) => string
  domain?: { min: number; max: number }
  tickCount?: number
  seriesKey?: string
}

export function LineChart({
  label,
  value,
  change,
  categories,
  series,
  structured = false,
  axis = 'left',
  grid = 'horizontal',
  categoryLabels = 'all',
  sparkline = false,
  menu,
  callout,
  toolbar,
  formatValue = formatCurrency,
  domain,
  tickCount = 5,
  seriesKey = 'line',
}: LineChartProps) {
  const { hidden, toggle } = useSeriesVisibility(series.map((item) => item.id))
  const plottedSeries = series.map((item) => ({ ...item, values: categories.map((_, index) => item.values[index] ?? 0) }))
  const visible = plottedSeries.filter((item) => !hidden.has(item.id))
  const values = visible.flatMap((item) => item.values)
  const peak = Math.max(1, ...values)
  const low = values.length ? Math.min(...values) : 0
  const max = domain?.max ?? (structured ? niceMax(peak) : peak)
  const structuredMin = low < 0 ? -niceMax(-low) : 0
  const min = domain?.min ?? (structured ? structuredMin : low - Math.max(peak - low, peak * 0.08) * 0.35)
  const tickIntervals = Number.isFinite(tickCount) ? Math.max(1, Math.floor(tickCount) - 1) : 4
  const ticks = Array.from({ length: tickIntervals + 1 }, (_, index) => (
    max - ((max - min) / tickIntervals) * index
  ))
  const count = categories.length

  function pointAt(amount: number, index: number) {
    const offset = sparkline ? 0 : 0.5
    const intervals = sparkline ? count - 1 : count
    const x = count <= 1 ? 50 : ((index + offset) / intervals) * 100
    const span = max - min || 1
    const y = BOTTOM - ((amount - min) / span) * (BOTTOM - TOP)
    return { x, y }
  }

  function linePath(values: readonly number[]) {
    return values.map((amount, index) => {
      const { x, y } = pointAt(amount, index)
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`
    }).join(' ')
  }

  function areaPath(values: readonly number[]) {
    if (values.length === 0) return ''
    const first = pointAt(values[0], 0)
    const last = pointAt(values[values.length - 1], values.length - 1)
    return `${linePath(values)} L${last.x.toFixed(2)} ${BOTTOM} L${first.x.toFixed(2)} ${BOTTOM} Z`
  }

  const hits = categories.flatMap((_, index) => visible.map((item) => `${item.id}:${index}`))
  const { plotRef, active, tabStop, show, hide, focus, blur, onKeyDown } = useChartPointer(hits)
  const calloutId = callout ? `${visible.at(-1)?.id ?? series[0]?.id}:${count - 1}` : null

  const showAxis = structured && !sparkline
  const showLegend = series.length > 1
  const plotHeight = sparkline ? 64 : PLOT

  return (
    <ChartFrame
      label={label}
      legend={showLegend ? (
        <ChartLegend
          hidden={hidden}
          items={series.map(({ id, label: seriesLabel, color }) => ({ id, label: seriesLabel, color }))}
          onToggle={toggle}
        />
      ) : null}
      menu={menu}
      table={{
        caption: `${label}. ${categories[0]} to ${categories[count - 1]}.`,
        headers: ['Period', ...series.map((item) => item.label)],
        rows: categories.map((category, index) => [
          category,
          ...series.map((item) => formatValue(item.values[index] ?? 0)),
        ]),
      }}
      toolbar={toolbar}
      value={value}
      change={change}
    >
      <div className="lars-chart__plot-row" data-active={active ? 'true' : undefined} ref={plotRef}>
        {showAxis && axis === 'left' && <Axis formatValue={formatValue} side="left" ticks={ticks} />}
        <div className="lars-chart__plot-column">
          <div className="lars-chart__plot" style={{ height: plotHeight }}>
            <svg
              aria-hidden="true"
              className="lars-chart__grid"
              key={seriesKey}
              preserveAspectRatio="none"
              viewBox={`0 0 100 ${PLOT}`}
            >
              {showAxis && ticks.map((tick, index) => {
                const y = TOP + index * ((BOTTOM - TOP) / (ticks.length - 1))
                const baseline = index === ticks.length - 1
                return (
                  <line
                    className={baseline ? 'lars-chart__baseline' : 'lars-chart__rule'}
                    key={tick}
                    x1="0"
                    x2="100"
                    y1={y}
                    y2={y}
                  />
                )
              })}
              {showAxis && grid === 'both' && categories.map((category, index) => {
                const x = ((index + 0.5) / count) * 100
                return <line className="lars-chart__rule" key={`${category}-${index}`} x1={x} x2={x} y1={TOP} y2={BOTTOM} />
              })}
              {plottedSeries.map((item) => {
                const shown = !hidden.has(item.id)
                return (
                  <g data-active={active?.startsWith(`${item.id}:`) ? 'true' : undefined} data-muted={shown ? undefined : 'true'} key={item.id}>
                    {item.fill && <path className="lars-chart__area" d={areaPath(item.values)} data-color={item.color} />}
                    <path
                      className="lars-chart__line"
                      d={linePath(item.values)}
                      data-color={item.color}
                    />
                  </g>
                )
              })}
            </svg>
            {categories.map((category, index) => visible.map((item) => {
              const id = `${item.id}:${index}`
              const amount = item.values[index] ?? 0
              const { x, y } = pointAt(amount, index)
              const pinned = id === calloutId
              const pointSpacing = count <= 1 ? 100 : 100 / (sparkline ? count - 1 : count)
              const nearestSeries = Math.min(PLOT, ...visible
                .filter((other) => other.id !== item.id)
                .map((other) => Math.abs(pointAt(other.values[index], index).y - y)))
              return (
                <ChartTooltip
                  description={pinned && callout ? callout.title : `${category} · ${item.label}`}
                  key={id}
                  label={pinned && callout ? callout.value : formatValue(amount)}
                  pinned={pinned && (active === null || active === id)}
                  side={pinned ? 'top' : chartTooltipSide(x / 100, y / PLOT)}
                >
                  <button
                    aria-label={pinned && callout
                      ? `${callout.title}, ${callout.value}`
                      : `${category} ${item.label}, ${formatValue(amount)}`}
                    className="lars-chart__point"
                    data-color={item.color}
                    data-hit={id}
                    data-pinned={pinned && (active === null || active === id) || undefined}
                    onBlur={() => blur(id)}
                    onFocus={() => focus(id)}
                    onKeyDown={onKeyDown}
                    onMouseEnter={() => show(id)}
                    onMouseLeave={() => hide(id)}
                    style={{
                      left: `${x}%`,
                      top: `${(y / PLOT) * 100}%`,
                      width: `min(44px, ${pointSpacing}%)`,
                      height: `min(44px, max(8px, ${(nearestSeries / PLOT) * 100}%))`,
                    }}
                    tabIndex={id === tabStop ? 0 : -1}
                    type="button"
                  />
                </ChartTooltip>
              )
            }))}
          </div>
          {!sparkline && (
            <div aria-hidden="true" className="lars-chart__categories">
              {categories.map((category, index) => {
                const text = categoryLabels === 'ends' && index !== 0 && index !== count - 1 ? '' : category
                return <span key={`${category}-${index}`}>{text}</span>
              })}
            </div>
          )}
        </div>
        {showAxis && axis === 'right' && <Axis formatValue={formatValue} side="right" ticks={ticks} />}
      </div>
    </ChartFrame>
  )
}

function Axis({
  ticks,
  formatValue,
  side,
}: {
  ticks: readonly number[]
  formatValue: (value: number) => string
  side: 'left' | 'right'
}) {
  return (
    <div aria-hidden="true" className={`lars-chart__axis lars-chart__axis--${side}`}>
      {ticks.map((tick) => <span key={tick}>{formatValue(tick)}</span>)}
    </div>
  )
}
