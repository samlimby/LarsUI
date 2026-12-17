import { Tooltip } from '../Tooltip'
import { formatCurrency, formatPercent } from './format'
import { ChartFrame, ChartLegend, ChartTable, useChartPointer, useSeriesVisibility } from './parts'
import type { ChartSlice } from './types'

export type ShareChartProps = {
  label: string
  value?: string
  slices: readonly ChartSlice[]
  kind?: 'pie' | 'donut'
  centerLabel?: string
  centerValue?: string
  legend?: boolean
  formatValue?: (value: number) => string
}

function polar(radius: number, angle: number) {
  const radians = ((angle - 90) * Math.PI) / 180
  return [50 + radius * Math.cos(radians), 50 + radius * Math.sin(radians)] as const
}

function slicePath(start: number, end: number, outer: number, inner: number) {
  const large = end - start > 180 ? 1 : 0
  const [x1, y1] = polar(outer, start)
  const [x2, y2] = polar(outer, end)
  if (inner <= 0) {
    return `M 50 50 L ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} Z`
  }
  const [ix1, iy1] = polar(inner, start)
  const [ix2, iy2] = polar(inner, end)
  return `M ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${inner} ${inner} 0 ${large} 0 ${ix1} ${iy1} Z`
}

export function ShareChart({
  label,
  value,
  slices,
  kind = 'pie',
  centerLabel,
  centerValue,
  legend = true,
  formatValue = formatCurrency,
}: ShareChartProps) {
  const { hidden, toggle } = useSeriesVisibility(slices.map((slice) => slice.id))
  const { plotRef, active, show, hide, onKeyDown } = useChartPointer()
  const visible = slices.filter((slice) => !hidden.has(slice.id))
  const total = visible.reduce((sum, slice) => sum + slice.value, 0)
  const outer = 50
  const inner = kind === 'donut' ? 31 : 0
  let cursor = 0
  const arcs = visible.map((slice) => {
    const sweep = total === 0 ? 0 : (slice.value / total) * 360
    const start = cursor
    cursor += sweep
    return { slice, start, end: cursor }
  })
  return (
    <ChartFrame
      label={label}
      legend={legend ? (
        <ChartLegend
          hidden={hidden}
          items={slices.map(({ id, label: sliceLabel, color }) => ({ id, label: sliceLabel, color }))}
          onToggle={toggle}
        />
      ) : undefined}
      table={(
        <ChartTable
          caption={`${label}, ${formatValue(slices.reduce((sum, slice) => sum + slice.value, 0))} in total.`}
          headers={['Category', 'Amount', 'Share']}
          rows={slices.map((slice) => [
            slice.label,
            formatValue(slice.value),
            formatPercent(slice.value, slices.reduce((sum, item) => sum + item.value, 0)),
          ])}
        />
      )}
      value={value}
    >
      <div className="lars-chart__share" data-active={active ? 'true' : undefined} ref={plotRef}>
        <svg aria-hidden="true" className="lars-chart__share-svg" viewBox="0 0 100 100">
          {arcs.map(({ slice, start, end }) => (
            <path
              className="lars-chart__slice"
              d={slicePath(start, Math.min(end, start + 359.99), outer, inner)}
              data-active={active === slice.id ? 'true' : undefined}
              data-color={slice.color}
              key={slice.id}
            />
          ))}
        </svg>
        {arcs.map(({ slice, start, end }) => {
          const mid = (start + end) / 2
          const [x, y] = polar((outer + inner) / 2, mid)
          const share = formatPercent(slice.value, total)
          return (
            <Tooltip
              anchor
              delay={0}
              description={`${slice.label} · ${share}`}
              key={slice.id}
              label={formatValue(slice.value)}
            >
              <button
                aria-label={`${slice.label}, ${formatValue(slice.value)}, ${share}`}
                className="lars-chart__share-hit"
                data-hit={slice.id}
                onBlur={hide}
                onFocus={() => show(slice.id)}
                onKeyDown={onKeyDown}
                onMouseEnter={() => show(slice.id)}
                onMouseLeave={hide}
                style={{ left: `${x}%`, top: `${y}%` }}
                tabIndex={slice.id === (active ?? arcs[0]?.slice.id) ? 0 : -1}
                type="button"
              />
            </Tooltip>
          )
        })}
        {(centerLabel || centerValue) && (
          <div className="lars-chart__center">
            {centerLabel && <span>{centerLabel}</span>}
            {centerValue && <strong>{centerValue}</strong>}
          </div>
        )}
      </div>
    </ChartFrame>
  )
}

export function PieChart(props: Omit<ShareChartProps, 'kind'>) {
  return <ShareChart kind="pie" {...props} />
}

export function DonutChart(props: Omit<ShareChartProps, 'kind'>) {
  return <ShareChart kind="donut" {...props} />
}
