import { useRef, type MouseEvent, type PointerEvent } from 'react'
import { useDragControls } from 'motion/react'

/**
 * What a sheet is dragged by, buttons and all. A drag that springs back is no tap on the button it began on, but a mouse
 * clicks it all the same, and so it closed the sheet.
 */
export function useGrab() {
  const controls = useDragControls()
  const dragged = useRef(false)
  return {
    controls,
    onDragStart: () => void (dragged.current = true),
    grab: {
      onPointerDown(e: PointerEvent) {
        dragged.current = false
        controls.start(e)
      },
      onClickCapture(e: MouseEvent) {
        // the keyboard clicks, too, but presses nothing
        if (dragged.current && e.detail > 0) e.stopPropagation()
        dragged.current = false
      },
    },
  }
}
