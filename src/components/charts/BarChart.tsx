import { axisTicks, formatCurrency, niceMax } from './format'
import { ChartFrame, ChartLegend, ChartTable, ChartTooltip, useChartPointer, useSeriesVisibility } from './parts'
import type { ChartSeries } from './types'

const PLOT = 160

export type BarChartProps = {
  label: string
  value?: string
  categories: readonly string[]
  series: readonly ChartSeries[]
  orientation?: 'vertical' | 'horizontal'
  /** Draws a value axis and rules. Horizontal charts stay as labeled rows. */
  structured?: boolean
  formatValue?: (value: number) => string
  /** Top of a structured axis. Defaults to a rounded ceiling above the data. */
  maximum?: number
}

export function BarChart({
  label,
  value,
  categories,
  series,
  orientation = 'vertical',
  structured = false,
  formatValue = formatCurrency,
  maximum,
}: BarChartProps) {
  const { hidden, toggle } = useSeriesVisibility(series.map((item) => item.id))
  const { plotRef, active, point, show, hide, onKeyDown } = useChartPointer()
  const visible = series.filter((item) => !hidden.has(item.id))
  const peak = Math.max(1, ...visible.flatMap((item) => item.values))
  const max = maximum ?? (structured ? niceMax(peak) : peak)
  const ticks = axisTicks(max)
  const activeParts = active?.split(':') ?? []
  const activeSeries = series.find((item) => item.id === activeParts[0])
  const activeIndex = Number(activeParts[1])
  const activeValue = activeSeries?.values[activeIndex]

  const hits = categories.flatMap((_, index) => visible.map((item) => `${item.id}:${index}`))

  return (
    <ChartFrame
      label={label}
      legend={series.length > 1 ? (
        <ChartLegend
          hidden={hidden}
          items={series.map(({ id, label: seriesLabel, color }) => ({ id, label: seriesLabel, color }))}
          onToggle={toggle}
        />
      ) : null}
      table={(
        <ChartTable
          caption={`${label}. ${categories[0]} to ${categories[categories.length - 1]}.`}
          headers={['Period', ...series.map((item) => item.label)]}
          rows={categories.map((category, index) => [
            category,
            ...series.map((item) => formatValue(item.values[index] ?? 0)),
          ])}
        />
      )}
      value={value}
    >
      <div
        className="lars-chart__plot-row"
        data-active={active ? 'true' : undefined}
        ref={plotRef}
      >
        {structured && orientation === 'vertical' && (
          <div aria-hidden="true" className="lars-chart__axis">
            {ticks.map((tick) => <span key={tick}>{formatValue(tick)}</span>)}
          </div>
        )}
        <div className="lars-chart__plot-column">
          {orientation === 'vertical' ? (
            <div className="lars-chart__plot" style={{ height: PLOT }}>
              {structured && (
                <svg aria-hidden="true" className="lars-chart__grid" preserveAspectRatio="none" viewBox={`0 0 100 ${PLOT}`}>
                  {ticks.map((tick, index) => {
                    const y = 8 + index * ((PLOT - 16) / (ticks.length - 1))
                    const baseline = index === ticks.length - 1
                    return (
                      <line
                        key={tick}
                        strokeDasharray={baseline ? undefined : '4 4'}
                        x1="0"
                        x2="100"
                        y1={y}
                        y2={y}
                        className={baseline ? 'lars-chart__baseline' : 'lars-chart__rule'}
                      />
                    )
                  })}
                </svg>
              )}
              <div className="lars-chart__columns">
                {categories.map((category, index) => (
                  <div className="lars-chart__column" key={category}>
                    {series.map((item) => {
                      const id = `${item.id}:${index}`
                      const shown = !hidden.has(item.id)
                      const amount = item.values[index] ?? 0
                      return (
                        <button
                          aria-hidden={shown ? undefined : true}
                          aria-label={`${category} ${item.label}, ${formatValue(amount)}`}
                          className="lars-chart__bar"
                          data-color={item.colors?.[index] ?? item.color}
                          data-hit={shown ? id : undefined}
                          data-muted={shown ? undefined : 'true'}
                          key={item.id}
                          onBlur={hide}
                          onClick={(event) => show(id, event.currentTarget)}
                          onFocus={(event) => show(id, event.currentTarget)}
                          onKeyDown={onKeyDown}
                          onMouseEnter={(event) => show(id, event.currentTarget)}
                          onMouseLeave={hide}
                          style={{ height: `${(amount / max) * 100}%` }}
                          tabIndex={shown && id === (active ?? hits[0]) ? 0 : -1}
                          type="button"
                        />
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="lars-chart__hbars">
              {categories.map((category, index) => {
                const item = visible[0] ?? series[0]
                if (!item) return null
                const amount = item.values[index] ?? 0
                const id = `${item.id}:${index}`
                return (
                  <div className="lars-chart__hbar" key={category}>
                    <span className="lars-chart__hbar-label">{category}</span>
                    <div className="lars-chart__hbar-track">
                      <button
                        aria-label={`${category}, ${formatValue(amount)}`}
                        className="lars-chart__hbar-fill"
                        data-color={item.colors?.[index] ?? item.color}
                        data-hit={id}
                        onBlur={hide}
                        onFocus={(event) => show(id, event.currentTarget)}
                        onKeyDown={onKeyDown}
                        onMouseEnter={(event) => show(id, event.currentTarget)}
                        onMouseLeave={hide}
                        style={{ width: `${(amount / max) * 100}%` }}
                        tabIndex={id === (active ?? `${item.id}:0`) ? 0 : -1}
                        type="button"
                      />
                    </div>
                    <span className="lars-chart__amount">{formatValue(amount)}</span>
                  </div>
                )
              })}
            </div>
          )}
          {orientation === 'vertical' && (
            <div aria-hidden="true" className="lars-chart__categories">
              {categories.map((category) => <span key={category}>{category}</span>)}
            </div>
          )}
        </div>
        <ChartTooltip
          open={activeValue !== undefined && activeSeries !== undefined}
          title={orientation === 'vertical'
            ? `${categories[activeIndex] ?? ''} · ${activeSeries?.label ?? ''}`
            : categories[activeIndex] ?? ''}
          value={activeValue === undefined ? '' : formatValue(activeValue)}
          x={point.x}
          y={point.y}
        />
      </div>
    </ChartFrame>
  )
}
