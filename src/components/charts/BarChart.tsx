import { ChartTooltip } from '../Tooltip'
import { axisTicks, formatCurrency, niceMax } from './format'
import { ChartFrame, ChartLegend, useChartPointer, useSeriesVisibility } from './parts'
import type { ChartSeries } from './types'

const PLOT = 160
const PLOT_INSET = 8

export type BarChartProps = {
  label: string
  value?: string
  categories: readonly string[]
  series: readonly ChartSeries[]
  orientation?: 'vertical' | 'horizontal'
  /** Cluster the series within each vertical category. */
  grouped?: boolean
  /** The thickness of each bar. */
  barWidth?: 'narrow' | 'wide'
  menu?: boolean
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
  grouped = true,
  barWidth = 'narrow',
  menu,
  structured = false,
  formatValue = formatCurrency,
  maximum,
}: BarChartProps) {
  const { hidden, toggle } = useSeriesVisibility(series.map((item) => item.id))
  const visible = series.filter((item) => !hidden.has(item.id))
  const plottedSeries = orientation === 'vertical' ? visible : visible.slice(0, 1)
  const peak = Math.max(1, ...plottedSeries.flatMap((item) => categories.map((_, index) => item.values[index] ?? 0)))
  const max = maximum !== undefined && maximum > 0 ? maximum : structured ? niceMax(peak) : peak
  const ticks = axisTicks(max)
  const hits = categories.flatMap((_, index) => plottedSeries.map((item) => `${item.id}:${index}`))
  const { plotRef, active, tabStop, show, hide, focus, blur, onKeyDown } = useChartPointer(hits)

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
      menu={menu}
      table={{
        caption: `${label}. ${categories[0]} to ${categories[categories.length - 1]}.`,
        headers: ['Period', ...series.map((item) => item.label)],
        rows: categories.map((category, index) => [
          category,
          ...series.map((item) => formatValue(item.values[index] ?? 0)),
        ]),
      }}
      value={value}
    >
      <div
        className="lars-chart__plot-row"
        data-active={active ? 'true' : undefined}
        data-bar-width={barWidth}
        data-grouped={grouped}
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
                    const y = PLOT_INSET + index * ((PLOT - 2 * PLOT_INSET) / (ticks.length - 1))
                    const baseline = index === ticks.length - 1
                    return (
                      <line
                        key={tick}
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
              <div className="lars-chart__columns" style={structured ? { top: PLOT_INSET, height: PLOT - 2 * PLOT_INSET } : undefined}>
                {categories.map((category, index) => (
                  <div className="lars-chart__column" key={`${category}-${index}`}>
                    {series.map((item) => {
                      const id = `${item.id}:${index}`
                      const shown = !hidden.has(item.id)
                      const amount = item.values[index] ?? 0
                      return (
                        <ChartTooltip
                          description={series.length > 1 ? `${category} · ${item.label}` : category}
                          key={item.id}
                          label={formatValue(amount)}
                        >
                          <button
                            aria-hidden={shown ? undefined : true}
                            aria-label={`${category} ${item.label}, ${formatValue(amount)}`}
                            className="lars-chart__bar"
                            data-color={item.colors?.[index] ?? item.color}
                            data-hit={shown ? id : undefined}
                            data-active={active === id || undefined}
                            data-muted={shown ? undefined : 'true'}
                            onBlur={() => blur(id)}
                            onClick={() => show(id)}
                            onFocus={() => focus(id)}
                            onKeyDown={onKeyDown}
                            onMouseEnter={() => show(id)}
                            onMouseLeave={() => hide(id)}
                            style={{ height: `${Math.max(0, Math.min(1, amount / max)) * 100}%` }}
                            tabIndex={shown && id === tabStop ? 0 : -1}
                            type="button"
                          />
                        </ChartTooltip>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="lars-chart__hbars">
              {categories.map((category, index) => {
                const item = plottedSeries[0]
                if (!item) return null
                const amount = item.values[index] ?? 0
                const id = `${item.id}:${index}`
                return (
                  <div className="lars-chart__hbar" key={`${category}-${index}`}>
                    <span className="lars-chart__hbar-label">{category}</span>
                    <div className="lars-chart__hbar-track">
                      <ChartTooltip description={category} label={formatValue(amount)} side="right">
                        <button
                          aria-label={`${category}, ${formatValue(amount)}`}
                          className="lars-chart__hbar-fill"
                          data-color={item.colors?.[index] ?? item.color}
                          data-hit={id}
                          data-active={active === id || undefined}
                          onBlur={() => blur(id)}
                          onFocus={() => focus(id)}
                          onKeyDown={onKeyDown}
                          onMouseEnter={() => show(id)}
                          onMouseLeave={() => hide(id)}
                          style={{ width: `${Math.max(0, Math.min(1, amount / max)) * 100}%` }}
                          tabIndex={id === tabStop ? 0 : -1}
                          type="button"
                        />
                      </ChartTooltip>
                    </div>
                    <span className="lars-chart__amount">{formatValue(amount)}</span>
                  </div>
                )
              })}
            </div>
          )}
          {orientation === 'vertical' && (
            <div aria-hidden="true" className="lars-chart__categories lars-chart__categories--bars">
              {categories.map((category, index) => <span key={`${category}-${index}`}>{category}</span>)}
            </div>
          )}
        </div>
      </div>
    </ChartFrame>
  )
}
