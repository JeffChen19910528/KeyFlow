import { useCallback, useMemo, useState } from 'react'

/** Tracks which physical keys are currently held, for the on-screen keyboard. */
export function usePressedKeys() {
  const [pressed, setPressed] = useState<Set<string>>(new Set())
  // Returning the previous set when nothing changes lets React skip the render (auto-repeat, stray keyup).
  const down = useCallback((code: string) => setPressed((p) => (p.has(code) ? p : new Set(p).add(code))), [])
  const up = useCallback(
    (code: string) =>
      setPressed((p) => {
        if (!p.has(code)) return p
        const n = new Set(p)
        n.delete(code)
        return n
      }),
    [],
  )
  const clear = useCallback(() => setPressed((p) => (p.size ? new Set() : p)), [])
  return useMemo(() => ({ pressed, down, up, clear }), [pressed, down, up, clear])
}

export type PressedKeys = ReturnType<typeof usePressedKeys>
