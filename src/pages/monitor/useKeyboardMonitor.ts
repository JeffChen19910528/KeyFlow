import { useEffect, useRef, useState } from 'react'
import { attachKeyboard, createState, reduceKeyEvent, type MonitorState } from '../../engine/keyboard'

/**
 * Physical key monitoring, bound to one panel element only (focus-scoped, never window-wide).
 * Listeners are attached while `active` and removed on stop or unmount.
 */
export function useKeyboardMonitor(active: boolean) {
  const [state, setState] = useState<MonitorState>(createState)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = panelRef.current
    if (!active || !el) return
    const { detach } = attachKeyboard(el, (e) => {
      if (e.type === 'keydown' && !e.metaKey && e.code !== 'Tab' && e.code !== 'F5' && e.code !== 'F12') e.preventDefault()
      setState((p) => reduceKeyEvent(p, e))
    })
    const release = () => setState((p) => ({ ...p, active: new Set() }))
    el.addEventListener('blur', release)
    return () => {
      detach()
      el.removeEventListener('blur', release)
    }
  }, [active])

  return { state, panelRef, reset: () => setState(createState()), focusPanel: () => panelRef.current?.focus() }
}
