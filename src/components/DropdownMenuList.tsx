import { ScrollArea } from '@base-ui/react/scroll-area'
import { useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode, type RefObject } from 'react'
import { useDropdownGlide } from './useDropdownGlide'
import './Input.css'

const SCROLLBAR_IDLE_MS = 1000

/** Shows the menu scrollbar, then fades it out after the menu has been quiet. */
function useMenuScrollbar(rootRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const popup = root.closest('.lars-input__popup') ?? root
    const viewport = root.querySelector('.lars-input__scroll-viewport')
    let timer = 0
    const show = () => {
      root.dataset.scrollbarActive = ''
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        delete root.dataset.scrollbarActive
      }, SCROLLBAR_IDLE_MS)
    }
    show()
    popup.addEventListener('pointermove', show)
    popup.addEventListener('pointerdown', show)
    popup.addEventListener('wheel', show, { passive: true })
    popup.addEventListener('keydown', show)
    viewport?.addEventListener('scroll', show, { passive: true })
    return () => {
      window.clearTimeout(timer)
      popup.removeEventListener('pointermove', show)
      popup.removeEventListener('pointerdown', show)
      popup.removeEventListener('wheel', show)
      popup.removeEventListener('keydown', show)
      viewport?.removeEventListener('scroll', show)
    }
  }, [rootRef])
}

type ListProps = Pick<ComponentPropsWithRef<'div'>, 'ref' | 'className' | 'children'>

/** Shared presentation for selection dropdowns and action menus; Base UI owns their semantics. */
export function DropdownMenuList({
  children,
  items,
  itemRole = 'option',
  renderList = (props) => <div {...props} />,
}: {
  children: ReactNode
  items: readonly unknown[]
  itemRole?: 'option' | 'menuitem'
  renderList?: (props: ListProps) => ReactNode
}) {
  const { listRef, highlightRef } = useDropdownGlide(items, itemRole)
  const rootRef = useRef<HTMLDivElement>(null)
  useMenuScrollbar(rootRef)
  return <ScrollArea.Root ref={rootRef} className="lars-input__scroll">
    <ScrollArea.Viewport className="lars-input__scroll-viewport" tabIndex={-1}>
      <ScrollArea.Content>
        {renderList({
          ref: listRef,
          className: 'lars-input__list',
          children: <>
            <div ref={highlightRef} className="lars-input__option-glide" aria-hidden="true" />
            {children}
          </>,
        })}
      </ScrollArea.Content>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar className="lars-input__scrollbar">
      <ScrollArea.Thumb className="lars-input__scrollbar-thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
}
