import { Menu } from '@base-ui/react/menu'
import { EllipsisVertical } from 'lucide-react'
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import '../Input.css'
import { Table, type TableColumn } from '../Table'
import type { ChartColor } from './types'
import type { TooltipProps } from '../Tooltip'

/** Prefer whichever side points away from the center of the plot. */
export function chartTooltipSide(x: number, y: number): NonNullable<TooltipProps['side']> {
  const dx = x - 0.5
  const dy = y - 0.5
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy > 0 ? 'bottom' : 'top'
}

export function ChartFrame({
  label,
  value,
  change,
  toolbar,
  children,
  legend,
  menu,
  plotMinWidth,
  table,
}: {
  label: string
  value?: string
  change?: string
  toolbar?: ReactNode
  children: ReactNode
  legend?: ReactNode
  menu?: boolean
  plotMinWidth?: number
  table: ChartTableData
}) {
  const titleId = useId()
  const [showData, setShowData] = useState(false)
  const showTable = Boolean(menu && showData)
  return (
    <figure
      className="lars-chart"
      aria-labelledby={titleId}
      style={plotMinWidth === undefined ? undefined : { '--chart-plot-min-width': `${plotMinWidth}px` } as CSSProperties}
    >
      <figcaption className="lars-chart__heading">
        <div className="lars-chart__header">
          <span className="lars-chart__kicker" id={titleId}>{label}</span>
          {value && (
            <span className="lars-chart__figure">
              <span className="lars-chart__value">{value}</span>
              {change && <span className="lars-chart__change">{change}</span>}
            </span>
          )}
        </div>
        {menu && (
          <Menu.Root modal={false}>
            <Menu.Trigger aria-label={`${label} options`} className="lars-chart__menu-trigger">
              <EllipsisVertical aria-hidden="true" size={16} />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner align="end" className="lars-chart__menu-positioner" side="bottom" sideOffset={4}>
                <Menu.Popup className="lars-input__popup">
                  <div className="lars-input__list">
                    <Menu.Item className="lars-input__option" onClick={() => setShowData((current) => !current)}>
                      {showTable ? 'Hide data table' : 'Show data table'}
                    </Menu.Item>
                  </div>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        )}
      </figcaption>
      {toolbar}
      {children}
      {legend}
      {showTable ? <ChartDataTable {...table} /> : (
        <div className="lars-chart__sr">
          <ChartTable {...table} />
        </div>
      )}
    </figure>
  )
}

export function ChartLegend({
  items,
  hidden,
  onToggle,
}: {
  items: readonly { id: string; label: string; color: ChartColor }[]
  hidden: ReadonlySet<string>
  onToggle: (id: string) => void
}) {
  return (
    <div className="lars-chart__legend" role="group" aria-label="Series">
      {items.map((item) => {
        const shown = !hidden.has(item.id)
        return (
          <button
            aria-disabled={shown && hidden.size === items.length - 1 || undefined}
            aria-pressed={shown}
            className="lars-chart__legend-item"
            key={item.id}
            onClick={() => onToggle(item.id)}
            type="button"
          >
            <span aria-hidden="true" className="lars-chart__swatch" data-color={item.color} data-off={shown ? undefined : 'true'} />
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

type ChartTableData = {
  caption: string
  headers: readonly string[]
  rows: readonly (readonly string[])[]
}

function ChartDataTable({ caption, headers, rows }: ChartTableData) {
  const data = rows.map((cells, index) => ({ id: String(index), cells }))
  const columns: TableColumn<(typeof data)[number]>[] = headers.map((header, index) => ({
    key: String(index),
    header,
    render: (row) => row.cells[index],
  }))

  return (
    <div className="lars-chart__table-detail">
      <p aria-hidden="true" className="lars-chart__table-caption">{caption}</p>
      <Table
        caption={caption}
        columns={columns}
        getRowId={(row) => row.id}
        rows={data}
        selectable={false}
        striped={false}
        variant="compact"
      />
    </div>
  )
}

function ChartTable({ caption, headers, rows }: ChartTableData) {
  return (
    <table className="lars-chart__table">
      <caption>{caption}</caption>
      <thead>
        <tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((cell, index) => (
              index === 0
                ? <th key={cell} scope="row">{cell}</th>
                : <td key={`${cell}-${index}`}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function useSeriesVisibility(ids: readonly string[]) {
  const [hiddenIds, setHidden] = useState<ReadonlySet<string>>(() => new Set())

  function availableHidden(current: ReadonlySet<string>) {
    const next = new Set(ids.filter((id) => current.has(id)))
    // A property change can remove the last visible series.
    if (ids.length && next.size === ids.length) next.delete(ids[0])
    return next
  }

  const hidden = availableHidden(hiddenIds)
  function toggle(id: string) {
    setHidden((current) => {
      const next = availableHidden(current)
      if (next.has(id)) next.delete(id)
      else if (next.size < ids.length - 1) next.add(id)
      return next
    })
  }
  return { hidden, toggle }
}

export function useChartPointer(hits: readonly string[]) {
  const plotRef = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const [lastFocused, setLastFocused] = useState<string | null>(null)
  const active = hovered && hits.includes(hovered)
    ? hovered
    : focused && hits.includes(focused) ? focused : null
  const tabStop = lastFocused && hits.includes(lastFocused) ? lastFocused : hits[0]

  useEffect(() => {
    if (hovered && !hits.includes(hovered)) setHovered(null)
    if (focused && (!hits.includes(focused) || plotRef.current?.querySelector('[data-hit]:focus')?.getAttribute('data-hit') !== focused)) {
      setFocused(null)
    }
  }, [hits, hovered, focused])

  function show(id: string) {
    setHovered(id)
  }

  function hide(id: string) {
    setHovered((current) => current === id ? null : current)
  }

  function focus(id: string) {
    setHovered(null)
    setFocused(id)
    setLastFocused(id)
  }

  function blur(id: string) {
    setFocused((current) => current === id ? null : current)
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement | SVGElement>) {
    const plot = plotRef.current
    if (!plot) return
    const key = event.key
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return
    const hits = [...plot.querySelectorAll<HTMLElement | SVGElement>('[data-hit]')]
    const index = hits.indexOf(event.currentTarget)
    if (index < 0) return
    event.preventDefault()
    const next = key === 'Home'
      ? 0
      : key === 'End'
        ? hits.length - 1
        : key === 'ArrowRight' || key === 'ArrowDown'
          ? (index + 1) % hits.length
          : (index - 1 + hits.length) % hits.length
    hits[next]?.focus()
  }

  return { plotRef, active, tabStop, show, hide, focus, blur, onKeyDown }
}
