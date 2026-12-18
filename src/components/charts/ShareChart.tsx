import { useId } from 'react'
import { ChartTooltip } from '../Tooltip'
import { formatCurrency, formatPercent } from './format'
import { ChartFrame, ChartLegend, chartTooltipSide, useChartPointer, useSeriesVisibility } from './parts'
import type { ChartSlice } from './types'

export type ShareChartProps = {
  label: string
  value?: string
  slices: readonly ChartSlice[]
  kind?: 'pie' | 'donut'
  /** Optional computed donut readout based on the visible segments. */
  center?: 'off' | 'largest' | 'total'
  /** Resting center readout. Donuts show the active slice's name and share while hovered or focused. */
  centerLabel?: string
  centerValue?: string
  legend?: boolean
  menu?: boolean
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
  if (end - start >= 360) {
    const [mx, my] = polar(outer, start + 180)
    const outline = `M ${x1} ${y1} A ${outer} ${outer} 0 0 1 ${mx} ${my} A ${outer} ${outer} 0 0 1 ${x1} ${y1} Z`
    if (inner <= 0) return outline
    const [ix, iy] = polar(inner, start)
    const [imx, imy] = polar(inner, start + 180)
    return `${outline} M ${ix} ${iy} A ${inner} ${inner} 0 0 0 ${imx} ${imy} A ${inner} ${inner} 0 0 0 ${ix} ${iy} Z`
  }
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
  center,
  centerLabel,
  centerValue,
  legend = true,
  menu,
  formatValue = formatCurrency,
}: ShareChartProps) {
  const chartId = useId()
  const drawable = slices.filter((slice) => slice.value > 0)
  const { hidden, toggle } = useSeriesVisibility(drawable.map((slice) => slice.id))
  const visible = drawable.filter((slice) => !hidden.has(slice.id))
  const { plotRef, active, tabStop, show, hide, focus, blur, onKeyDown } = useChartPointer(visible.map((slice) => slice.id))
  const total = visible.reduce((sum, slice) => sum + slice.value, 0)
  const activeSlice = visible.find((slice) => slice.id === active)
  const centerSlice = kind === 'donut' ? activeSlice : undefined
  const largest = visible.reduce<ChartSlice | undefined>((lead, slice) => !lead || slice.value > lead.value ? slice : lead, undefined)
  const restingLabel = center === 'total' ? 'Total' : center === 'largest' ? largest?.label : centerLabel
  const restingValue = center === 'total' ? formatValue(total) : center === 'largest' && largest ? formatPercent(largest.value, total) : centerValue
  const displayedCenterLabel = centerSlice?.label ?? restingLabel
  const displayedCenterValue = centerSlice ? formatPercent(centerSlice.value, total) : restingValue
  const showCenter = center !== 'off' && (Boolean(centerLabel || centerValue) || kind === 'donut' && center !== undefined)
  const fullTotal = slices.reduce((sum, slice) => sum + slice.value, 0)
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
      legend={legend && drawable.length > 0 ? (
        <ChartLegend
          hidden={hidden}
          items={drawable.map(({ id, label: sliceLabel, color }) => ({ id, label: sliceLabel, color }))}
          onToggle={toggle}
        />
      ) : undefined}
      menu={menu}
      table={{
        caption: `${label}, ${formatValue(fullTotal)} in total.`,
        headers: ['Category', 'Amount', 'Share'],
        rows: slices.map((slice) => [slice.label, formatValue(slice.value), formatPercent(slice.value, fullTotal)]),
      }}
      value={value}
    >
      <div className="lars-chart__share" data-active={activeSlice ? 'true' : undefined} ref={plotRef}>
        <svg className="lars-chart__share-svg" role="group" viewBox="0 0 100 100">
          <defs>
            <clipPath id={`${chartId}-outline`}>
              <path d={slicePath(0, 360, outer, inner)} />
            </clipPath>
          </defs>
          <g className="lars-chart__share-shape" clipPath={`url(#${chartId}-outline)`}>
            {arcs.map(({ slice, start, end }, index) => {
              const share = formatPercent(slice.value, total)
              const amount = formatValue(slice.value)
              const path = slicePath(start, Math.min(end, start + 360), outer, inner)
              const clipId = `${chartId}-slice-${index}`
              const [anchorX, anchorY] = polar(outer, (start + end) / 2)
              return (
                <g key={slice.id}>
                  <defs>
                    <clipPath id={clipId}><path d={path} /></clipPath>
                  </defs>
                  <ChartTooltip description={`${slice.label} · ${share}`} label={amount} side={chartTooltipSide(anchorX / 100, anchorY / 100)}>
                    <path
                      aria-label={`${slice.label}, ${amount}, ${share}`}
                      className="lars-chart__slice"
                      d={path}
                      data-active={active === slice.id ? 'true' : undefined}
                      data-color={slice.color}
                      data-hit={slice.id}
                      onBlur={() => blur(slice.id)}
                      onFocus={() => focus(slice.id)}
                      onKeyDown={onKeyDown}
                      onMouseEnter={() => show(slice.id)}
                      onMouseLeave={() => hide(slice.id)}
                      role="button"
                      tabIndex={slice.id === tabStop ? 0 : -1}
                    />
                  </ChartTooltip>
                  <g aria-hidden="true" className="lars-chart__slice-focus" clipPath={`url(#${clipId})`}>
                    <path className="lars-chart__slice-focus-contrast" d={path} />
                    <path className="lars-chart__slice-focus-ring" d={path} />
                  </g>
                </g>
              )
            })}
          </g>
        </svg>
        {showCenter && (
          <div className="lars-chart__center">
            {displayedCenterLabel && <span>{displayedCenterLabel}</span>}
            {displayedCenterValue && <strong>{displayedCenterValue}</strong>}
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
