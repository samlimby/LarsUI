import { ChartTooltip } from '../Tooltip'
import { formatCurrency, formatPercent } from './format'
import { ChartFrame, chartTooltipSide, useChartPointer } from './parts'
import type { ChartColor } from './types'

export type SankeyNodeInput = {
  id: string
  label: string
  column: number
  color: ChartColor
  value?: number
}

export type SankeyLinkInput = {
  source: string
  target: string
  value: number
  color?: ChartColor
}

export type SankeyChartProps = {
  label: string
  value?: string
  nodes: readonly SankeyNodeInput[]
  links: readonly SankeyLinkInput[]
  labels?: boolean
  menu?: boolean
  formatValue?: (value: number) => string
}

const HEIGHT = 420
const WIDTH = 760
const GAP = 12
const THIN = 14
const WIDE = 136
const LEFT = 132
const RIGHT = 176

type LaidNode = SankeyNodeInput & { value: number; x: number; y: number; w: number; h: number }
type LaidLink = SankeyLinkInput & { color: ChartColor; x1: number; x2: number; sy: number; ty: number; sh: number }

function layout(nodes: readonly SankeyNodeInput[], links: readonly SankeyLinkInput[]) {
  const incoming = new Map<string, number>()
  const outgoing = new Map<string, number>()
  for (const link of links) {
    incoming.set(link.target, (incoming.get(link.target) ?? 0) + link.value)
    outgoing.set(link.source, (outgoing.get(link.source) ?? 0) + link.value)
  }
  const valued = nodes.map((node) => ({
    ...node,
    value: node.value ?? Math.max(incoming.get(node.id) ?? 0, outgoing.get(node.id) ?? 0),
  }))
  const columnCount = Math.max(0, ...valued.map((node) => node.column)) + 1
  const width = WIDTH + Math.max(0, columnCount - 3) * 200
  const columns = Array.from({ length: columnCount }, (_, column) => valued.filter((node) => node.column === column))
  const widestGaps = Math.max(...columns.map((column) => Math.max(0, column.length - 1))) * GAP
  const heaviest = Math.max(...columns.map((column) => column.reduce((sum, node) => sum + node.value, 0)))
  const scale = heaviest > 0 ? Math.max(0, HEIGHT - widestGaps) / heaviest : 0
  const inner = width - LEFT - RIGHT
  const widths = columns.map((_, index) => (columnCount > 2 && index > 0 && index < columnCount - 1 ? WIDE : THIN))
  const ribbon = (inner - widths.reduce((sum, width) => sum + width, 0)) / Math.max(1, columnCount - 1)

  let x = LEFT
  const placed: LaidNode[] = []
  columns.forEach((column, index) => {
    const stack = column.reduce((sum, node) => sum + node.value * scale, 0) + Math.max(0, column.length - 1) * GAP
    let y = (HEIGHT - stack) / 2
    for (const node of column) {
      const h = node.value * scale
      placed.push({ ...node, x, y, w: widths[index], h })
      y += h + GAP
    }
    x += widths[index] + ribbon
  })

  const byId = new Map(placed.map((node) => [node.id, node]))
  const ribbons: LaidLink[] = []
  for (const node of placed) {
    const outs = links
      .filter((link) => link.source === node.id)
      .slice()
      .sort((a, b) => (byId.get(a.target)?.y ?? 0) - (byId.get(b.target)?.y ?? 0))
    let cursor = node.y
    for (const link of outs) {
      const target = byId.get(link.target)
      if (!target) continue
      ribbons.push({
        ...link,
        color: link.color ?? target.color,
        x1: node.x + node.w,
        x2: target.x,
        sy: cursor,
        ty: 0,
        sh: link.value * scale,
      })
      cursor += link.value * scale
    }
  }
  for (const node of placed) {
    const ins = ribbons
      .filter((link) => link.target === node.id)
      .sort((a, b) => a.sy - b.sy)
    let cursor = node.y
    for (const link of ins) {
      link.ty = cursor
      cursor += link.sh
    }
  }
  return { placed, ribbons, width, columnCount }
}

function ribbonPath(link: LaidLink) {
  const mid = (link.x1 + link.x2) / 2
  const y1 = link.sy
  const y2 = link.ty
  const h = link.sh
  return `M ${link.x1} ${y1} C ${mid} ${y1} ${mid} ${y2} ${link.x2} ${y2} L ${link.x2} ${y2 + h} C ${mid} ${y2 + h} ${mid} ${y1 + h} ${link.x1} ${y1 + h} Z`
}

const ON_LIGHT = new Set<ChartColor>(['blue', 'cyan', 'teal', 'jade', 'green', 'amber', 'orange', 'tomato', 'pink', 'neutral'])

export function SankeyChart({
  label,
  value,
  nodes,
  links,
  labels = true,
  menu,
  formatValue = formatCurrency,
}: SankeyChartProps) {
  const { placed, ribbons, width, columnCount } = layout(nodes, links)
  const drawable = placed.filter((node) => node.h > 0)
  const { plotRef, active, tabStop, show, hide, focus, blur, onKeyDown } = useChartPointer(drawable.map((node) => node.id))
  const total = placed.filter((node) => node.column === 0).reduce((sum, node) => sum + node.value, 0)
  const wide = columnCount > 3
  const plotMinWidth = wide ? width * 0.8 : undefined

  return (
    <ChartFrame
      label={label}
      menu={menu}
      plotMinWidth={plotMinWidth}
      table={{
        caption: `${label}. Flows from ${placed.filter((node) => node.column === 0).map((node) => node.label).join(', ')}.`,
        headers: ['From', 'To', 'Amount', 'Share'],
        rows: links.map((link) => {
          const source = nodes.find((node) => node.id === link.source)
          const target = nodes.find((node) => node.id === link.target)
          return [
            source?.label ?? link.source,
            target?.label ?? link.target,
            formatValue(link.value),
            formatPercent(link.value, total),
          ]
        }),
      }}
      value={value}
    >
      <div className="lars-sankey__viewport" data-wide={wide || undefined}>
        <div className="lars-sankey" ref={plotRef} style={{ height: HEIGHT, minWidth: plotMinWidth }}>
          <svg aria-hidden="true" className="lars-sankey__svg" preserveAspectRatio="none" viewBox={`0 0 ${width} ${HEIGHT}`}>
            {ribbons.map((link, index) => {
              const connected = !active || link.source === active || link.target === active
              return (
                <path
                  className="lars-sankey__ribbon"
                  d={ribbonPath(link)}
                  data-color={link.color}
                  data-muted={connected ? undefined : 'true'}
                  key={`${link.source}-${link.target}-${index}`}
                />
              )
            })}
          </svg>
          {drawable.map((node) => {
            const middle = columnCount > 2 && node.column > 0 && node.column < columnCount - 1
            const share = formatPercent(node.value, total)
            return (
              <ChartTooltip
                description={`${node.label} · ${share}`}
                key={node.id}
                label={formatValue(node.value)}
                side={chartTooltipSide((node.x + node.w / 2) / width, (node.y + node.h / 2) / HEIGHT)}
              >
                <button
                  aria-label={`${node.label}, ${formatValue(node.value)}, ${share}`}
                  className="lars-sankey__node"
                  data-color={node.color}
                  data-hit={node.id}
                  data-middle={middle ? 'true' : undefined}
                  data-on-light={ON_LIGHT.has(node.color) ? 'true' : undefined}
                  onBlur={() => blur(node.id)}
                  onFocus={() => focus(node.id)}
                  onKeyDown={onKeyDown}
                  onMouseEnter={() => show(node.id)}
                  onMouseLeave={() => hide(node.id)}
                  style={{
                    left: `${(node.x / width) * 100}%`,
                    top: `${(node.y / HEIGHT) * 100}%`,
                    width: `${(node.w / width) * 100}%`,
                    height: `${(node.h / HEIGHT) * 100}%`,
                  }}
                  tabIndex={node.id === tabStop ? 0 : -1}
                  type="button"
                >
                  {middle && labels && (
                    <>
                      <span>{node.label}</span>
                      <span>{formatValue(node.value)}</span>
                    </>
                  )}
                </button>
              </ChartTooltip>
            )
          })}
          {labels && drawable.filter((node) => node.column === 0 || node.column === columnCount - 1).map((node) => (
            <span
              aria-hidden="true"
              className="lars-sankey__label"
              data-side={node.column === 0 ? 'start' : 'end'}
              key={`${node.id}-label`}
              style={{
                top: `${((node.y + node.h / 2) / HEIGHT) * 100}%`,
                left: node.column === 0 ? 0 : undefined,
                right: node.column === 0 ? undefined : 0,
                width: node.column === 0 ? `${(LEFT / width) * 100}%` : `${(RIGHT / width) * 100}%`,
              }}
            >
              <span>{node.label}</span>
              <span>{formatValue(node.value)}</span>
            </span>
          ))}
        </div>
      </div>
    </ChartFrame>
  )
}
