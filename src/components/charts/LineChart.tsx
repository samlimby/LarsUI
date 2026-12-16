import type { ReactNode } from 'react'
import { formatCurrency, niceMax } from './format'
import { ChartFrame, ChartLegend, ChartTable, ChartTooltip, useChartPointer, useSeriesVisibility } from './parts'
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
  axis?: 'left' | 'right'
  /** Vertical rules, as on a quote chart. */
  grid?: 'horizontal' | 'both'
  /** Show only the first and last category, for a 24-hour axis. */
  categoryLabels?: 'all' | 'ends'
  sparkline?: boolean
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
  axis = 'right',
  grid = 'horizontal',
  categoryLabels = 'all',
  sparkline = false,
  callout,
  toolbar,
  formatValue = formatCurrency,
  domain,
  tickCount = 5,
  seriesKey = 'line',
}: LineChartProps) {
  const { hidden, toggle } = useSeriesVisibility(series.map((item) => item.id))
  const { plotRef, active, point, show, hide, onKeyDown } = useChartPointer()
  const visible = series.filter((item) => !hidden.has(item.id))
  const values = visible.flatMap((item) => item.values)
  const peak = Math.max(1, ...values)
  const low = Math.min(...values)
  const max = domain?.max ?? (structured ? niceMax(peak) : peak)
  const min = domain?.min ?? (structured ? 0 : low - Math.max(peak - low, peak * 0.08) * 0.35)
  const ticks = Array.from({ length: tickCount }, (_, index) => (
    max - ((max - min) / Math.max(1, tickCount - 1)) * index
  ))
  const count = categories.length

  function pointAt(amount: number, index: number) {
    const x = count === 1 ? 50 : ((index + 0.5) / count) * 100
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
  const pinned = !active && callout
    ? { title: callout.title, value: callout.value, id: `${visible.at(-1)?.id ?? series[0]?.id}:${count - 1}` }
    : null
  const activeParts = (active ?? pinned?.id)?.split(':') ?? []
  const activeSeries = series.find((item) => item.id === activeParts[0])
  const activeIndex = Number(activeParts[1])
  const pinnedParts = pinned?.id.split(':') ?? []
  const pinnedSeries = series.find((item) => item.id === pinnedParts[0])
  const pinnedIndex = Number(pinnedParts[1])
  const pinnedPoint = pinned && pinnedSeries
    ? pointAt(pinnedSeries.values[pinnedIndex] ?? 0, pinnedIndex)
    : null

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
      table={(
        <ChartTable
          caption={`${label}. ${categories[0]} to ${categories[count - 1]}.`}
          headers={['Period', ...series.map((item) => item.label)]}
          rows={categories.map((category, index) => [
            category,
            ...series.map((item) => formatValue(item.values[index] ?? 0)),
          ])}
        />
      )}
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
                    strokeDasharray={baseline ? undefined : '4 4'}
                    x1="0"
                    x2="100"
                    y1={y}
                    y2={y}
                  />
                )
              })}
              {showAxis && grid === 'both' && categories.map((category, index) => {
                const x = ((index + 0.5) / count) * 100
                return <line className="lars-chart__rule" key={category} x1={x} x2={x} y1={TOP} y2={BOTTOM} />
              })}
              {series.map((item) => {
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
              const { x, y } = pointAt(item.values[index] ?? 0, index)
              return (
                <button
                  aria-label={`${category} ${item.label}, ${formatValue(item.values[index] ?? 0)}`}
                  className="lars-chart__point"
                  data-color={item.color}
                  data-hit={id}
                  key={id}
                  onBlur={hide}
                  onFocus={(event) => show(id, event.currentTarget)}
                  onKeyDown={onKeyDown}
                  onMouseEnter={(event) => show(id, event.currentTarget)}
                  onMouseLeave={hide}
                  style={{ left: `${x}%`, top: `${(y / PLOT) * 100}%` }}
                  tabIndex={id === (active ?? hits[0]) ? 0 : -1}
                  type="button"
                />
              )
            }))}
            {pinned && pinnedPoint && (
              <ChartTooltip
                open
                title={pinned.title}
                value={pinned.value}
                x={`${pinnedPoint.x}%`}
                y={`${(pinnedPoint.y / PLOT) * 100}%`}
              />
            )}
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
        {active && (
          <ChartTooltip
            open
            title={`${categories[activeIndex] ?? ''} · ${activeSeries?.label ?? ''}`}
            value={formatValue(activeSeries?.values[activeIndex] ?? 0)}
            x={point.x}
            y={point.y}
          />
        )}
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
