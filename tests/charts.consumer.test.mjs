import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { JSDOM } from 'jsdom'

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true })
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLButtonElement', 'SVGElement', 'Element', 'Node', 'Document', 'DocumentFragment', 'MutationObserver', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] })
}
window.PointerEvent ??= class PointerEvent extends window.MouseEvent {
  constructor(type, init = {}) {
    super(type, init)
    this.pointerType = init.pointerType ?? ''
  }
}
globalThis.PointerEvent = window.PointerEvent
globalThis.getComputedStyle = window.getComputedStyle.bind(window)
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window)
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window)
globalThis.ResizeObserver = window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
window.HTMLElement.prototype.getAnimations ??= () => []
window.scrollTo = () => {}
window.matchMedia = () => ({ matches: true, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} })
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const { createElement: h, act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { BarChart, LineChart, DonutChart, PieChart, SankeyChart, SegmentedControl } = await import('../dist/index.js')

let host, root
beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => { await act(() => root.unmount()); host.remove() })
const render = (element) => act(() => root.render(element))
const mark = (id) => host.querySelector(`[data-hit="${id}"]`)
const tabStops = () => [...host.querySelectorAll('[data-hit][tabindex="0"]')].map((element) => element.dataset.hit)
const legend = (label) => [...host.querySelectorAll('.lars-chart__legend-item')].find((element) => element.textContent === label)
const center = () => [...host.querySelector('.lars-chart__center').children].map((element) => element.textContent)
const click = (element) => act(() => element.click())

const cashSeries = [
  { id: 'income', label: 'Income', color: 'green', values: [3000, 8000] },
  { id: 'expenses', label: 'Expenses', color: 'tomato', values: [2000, 3100] },
]
const shares = [
  { id: 'housing', label: 'Housing', value: 50, color: 'blue' },
  { id: 'food', label: 'Food', value: 30, color: 'orange' },
  { id: 'transport', label: 'Transport', value: 20, color: 'teal' },
]

test('structured bars share the grid baseline and recover a visible series when properties remove the last visible one', async () => {
  const props = { label: 'Cash flow', categories: ['Apr', 'May'], series: cashSeries, structured: true, maximum: 8000 }
  await render(h(BarChart, props))
  assert.equal(host.querySelector('.lars-chart__baseline').getAttribute('y1'), '152')
  assert.equal(host.querySelector('.lars-chart__columns').style.top, '8px')
  assert.equal(host.querySelector('.lars-chart__columns').style.height, '144px')
  assert.equal(mark('income:1').style.height, '100%')
  await click(legend('Income'))
  assert.deepEqual(tabStops(), ['expenses:0'])
  await render(h(BarChart, { ...props, series: cashSeries.slice(0, 1), grouped: false, barWidth: 'wide' }))
  assert.equal(host.querySelectorAll('.lars-chart__bar[data-hit]').length, 2)
  assert.equal(host.querySelector('.lars-chart__plot-row').dataset.barWidth, 'wide')
  assert.deepEqual(tabStops(), ['income:0'])
})

test('donut readouts reflect the active segment and the largest visible segment after filtering', async () => {
  await render(h(DonutChart, { label: 'Spending', slices: shares, center: 'largest' }))
  assert.deepEqual(center(), ['Housing', '50%'])
  await act(() => mark('housing').focus())
  await act(() => mark('housing').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })))
  assert.equal(document.activeElement, mark('food'))
  assert.deepEqual(center(), ['Food', '30%'])
  assert.deepEqual(tabStops(), ['food'])
  await act(() => mark('food').blur())
  assert.deepEqual(center(), ['Housing', '50%'])
  assert.deepEqual(tabStops(), ['food'])
  await click(legend('Housing'))
  assert.deepEqual(center(), ['Food', '60%'])
  await click(legend('Food'))
  await render(h(DonutChart, { label: 'Spending', slices: shares.slice(0, 2), center: 'largest' }))
  assert.equal(host.querySelectorAll('.lars-chart__slice').length, 1)
  assert.deepEqual(center(), ['Housing', '100%'])
  assert.deepEqual(tabStops(), ['housing'])
})

test('the donut supports hidden and total readouts, and zero-value shares have no invisible tab stops', async () => {
  const slices = [...shares, { id: 'empty', label: 'Empty', value: 0, color: 'neutral' }]
  await render(h(DonutChart, { label: 'Spending', slices, center: 'total' }))
  assert.deepEqual(center(), ['Total', '$100'])
  assert.equal(mark('empty'), null)
  await click(legend('Housing'))
  assert.deepEqual(center(), ['Total', '$50'])
  await render(h(DonutChart, { label: 'Spending', slices, center: 'off' }))
  assert.equal(host.querySelector('.lars-chart__center'), null)
  await render(h(PieChart, { label: 'Empty assets', slices: [{ ...slices[3] }] }))
  assert.equal(host.querySelectorAll('.lars-chart__slice').length, 0)
  assert.deepEqual(tabStops(), [])
})

test('sparkline geometry reaches both plot edges and matches the keyboard targets; structured lines honor either axis', async () => {
  const props = { label: 'Balance', categories: ['Mon', 'Tue', 'Wed'], series: [{ id: 'balance', label: 'Balance', color: 'teal', values: [100, 150, 200], fill: true }] }
  await render(h(LineChart, { ...props, sparkline: true }))
  assert.match(host.querySelector('.lars-chart__line').getAttribute('d'), /^M0\.00 .* L100\.00 /)
  assert.match(host.querySelector('.lars-chart__area').getAttribute('d'), /L100\.00 152 L0\.00 152 Z$/)
  assert.equal(mark('balance:0').style.left, '0%')
  assert.equal(mark('balance:2').style.left, '100%')
  await act(() => mark('balance:2').focus())
  await render(h(LineChart, { ...props, structured: true, categories: ['Mon'] }))
  assert.ok(host.querySelector('.lars-chart__axis--left'))
  assert.deepEqual(tabStops(), ['balance:0'])
  assert.equal(mark('balance:0').style.left, '50%')
  await render(h(LineChart, { ...props, structured: true, axis: 'right', tickCount: 1 }))
  assert.ok(host.querySelector('.lars-chart__axis--right'))
  assert.equal(host.querySelectorAll('.lars-chart__axis span').length, 2)
  assert.doesNotMatch(host.querySelector('.lars-chart__grid').innerHTML, /NaN|Infinity/)
})

test('a line callout pins the last point and yields to the reader’s active mark', async () => {
  await render(h(LineChart, {
    label: 'Balance', categories: ['Mon', 'Tue'], series: cashSeries.slice(0, 1),
    callout: { title: 'Latest balance', value: '$8,000' },
  }))
  assert.equal(mark('income:1').dataset.pinned, 'true')
  assert.match(document.querySelector('.lars-tooltip__popup[data-open]')?.textContent ?? '', /Latest balance/)
  await act(() => mark('income:0').focus())
  assert.equal(mark('income:1').hasAttribute('data-pinned'), false)
  await act(() => mark('income:0').blur())
  assert.equal(mark('income:1').dataset.pinned, 'true')
})

test('the shared square range control supports all seven choices', async () => {
  const ranges = ['1D', '5D', '1M', '3M', 'YTD', '1Y', '5Y']
  await render(h(SegmentedControl, { label: 'Range', type: 'square', defaultValue: 'YTD', options: ranges.map(value => ({ value, label: value })) }))
  assert.equal(host.querySelectorAll('input[type="radio"]').length, 7)
  assert.equal(host.querySelector('input:checked').value, 'YTD')
  await click(host.querySelector('input[value="5Y"]'))
  assert.equal(host.querySelector('input:checked').value, '5Y')
})

const flowNodes = [
  { id: 'a', label: 'Income A', column: 0, color: 'indigo' },
  { id: 'b', label: 'Income B', column: 0, color: 'green' },
  { id: 'group', label: 'Group', column: 1, color: 'blue' },
  { id: 'category', label: 'Category', column: 2, color: 'teal' },
  { id: 'subgroup', label: 'Subgroup', column: 3, color: 'orange' },
  { id: 'end', label: 'Destination', column: 4, color: 'jade' },
]
const flowLinks = [
  { source: 'a', target: 'group', value: 60 },
  { source: 'b', target: 'group', value: 40 },
  { source: 'group', target: 'category', value: 100 },
  { source: 'category', target: 'subgroup', value: 100 },
  { source: 'subgroup', target: 'end', value: 100 },
]

test('five-tier Sankey shares include every root and disabling labels also hides middle labels', async () => {
  await render(h(SankeyChart, { label: 'Flow', nodes: flowNodes, links: flowLinks, labels: false }))
  assert.equal(host.querySelector('.lars-sankey').style.minWidth, '928px')
  assert.match(mark('a').getAttribute('aria-label'), /60%$/)
  assert.match(mark('b').getAttribute('aria-label'), /40%$/)
  assert.match(mark('end').getAttribute('aria-label'), /100%$/)
  assert.equal(host.querySelectorAll('.lars-sankey__label, .lars-sankey__node span').length, 0)
  assert.equal(host.querySelectorAll('.lars-sankey__ribbon').length, 5)
  assert.doesNotMatch(host.querySelector('.lars-sankey').innerHTML, /NaN|Infinity/)
  await render(h(SankeyChart, { label: 'Empty flow', nodes: flowNodes, links: [] }))
  assert.doesNotMatch(host.querySelector('.lars-sankey').innerHTML, /NaN|Infinity/)
  assert.deepEqual(tabStops(), [])
})

for (const [name, Component, props, rowCount] of [
  ['bar', BarChart, { label: 'Cash flow', categories: ['Apr', 'May'], series: cashSeries }, 2],
  ['line', LineChart, { label: 'Cash flow', categories: ['Apr', 'May'], series: cashSeries }, 2],
  ['donut', DonutChart, { label: 'Spending', slices: shares }, 3],
  ['pie', PieChart, { label: 'Assets', slices: shares }, 3],
  ['Sankey', SankeyChart, { label: 'Flow', nodes: flowNodes, links: flowLinks }, 5],
]) {
  test(`the ${name} chart exposes its data table and uses the compact LarsUI table when the menu opens it`, async () => {
    await render(h(Component, { ...props, menu: true }))
    assert.equal(host.querySelectorAll('.lars-chart__sr table tbody tr').length, rowCount)
    await click(host.querySelector('.lars-chart__menu-trigger'))
    const item = document.querySelector('[role="menuitem"]')
    assert.equal(item?.textContent, 'Show data table')
    await click(item)
    await act(() => new Promise(resolve => setTimeout(resolve, 30)))
    assert.equal(host.querySelector('.lars-table')?.dataset.variant, 'compact')
    assert.equal(host.querySelectorAll('.lars-table tbody tr').length, rowCount)
    assert.equal(host.querySelector('.lars-chart__sr table'), null)
    await render(h(Component, { ...props, menu: false }))
    assert.equal(host.querySelector('.lars-table'), null)
    assert.equal(host.querySelectorAll('.lars-chart__sr table tbody tr').length, rowCount)
  })
}
