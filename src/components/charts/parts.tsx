import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { ChartColor } from './types'

export function ChartFrame({
  label,
  value,
  change,
  toolbar,
  children,
  legend,
  table,
}: {
  label: string
  value?: string
  change?: string
  toolbar?: ReactNode
  children: ReactNode
  legend?: ReactNode
  table?: ReactNode
}) {
  const titleId = useId()
  return (
    <figure className="lars-chart" aria-labelledby={titleId}>
      <figcaption className="lars-chart__header">
        <span className="lars-chart__kicker" id={titleId}>{label}</span>
        {value && (
          <span className="lars-chart__figure">
            <span className="lars-chart__value">{value}</span>
            {change && <span className="lars-chart__change">{change}</span>}
          </span>
        )}
      </figcaption>
      {toolbar}
      {children}
      {legend}
      {table}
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

export function ChartTable({
  caption,
  headers,
  rows,
}: {
  caption: string
  headers: readonly string[]
  rows: readonly (readonly string[])[]
}) {
  return (
    <table className="lars-chart__table">
      <caption>{caption}</caption>
      <thead>
        <tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.join('|')}>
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

export function ChartTooltip({
  open,
  x,
  y,
  title,
  value,
}: {
  open: boolean
  x: number | string
  y: number | string
  title: string
  value: string
}) {
  return (
    <div
      aria-hidden="true"
      className="lars-chart__tooltip"
      data-open={open ? 'true' : 'false'}
      style={{ left: x, top: y }}
    >
      <div className="lars-chart__tooltip-bubble">
        <span>{title}</span>
        <strong>{value}</strong>
      </div>
    </div>
  )
}

export function useSeriesVisibility(ids: readonly string[]) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set())
  function toggle(id: string) {
    setHidden((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else if (next.size < ids.length - 1) next.add(id)
      return next
    })
  }
  return { hidden, toggle }
}

export function useChartPointer() {
  const plotRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<string | null>(null)
  const [point, setPoint] = useState({ x: 0, y: 0 })

  function show(id: string, target: Element) {
    const plot = plotRef.current
    if (!plot) return
    const item = target.getBoundingClientRect()
    const box = plot.getBoundingClientRect()
    setActive(id)
    setPoint({
      x: item.left - box.left + item.width / 2,
      y: item.top - box.top,
    })
  }

  function hide() {
    setActive(null)
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const plot = plotRef.current
    if (!plot) return
    const key = event.key
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return
    const hits = [...plot.querySelectorAll<HTMLElement>('[data-hit]')]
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

  return { plotRef, active, point, show, hide, onKeyDown }
}
