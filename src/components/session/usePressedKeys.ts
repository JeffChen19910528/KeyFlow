import { useCallback, useMemo, useState } from 'react'

/** Tracks which physical keys are currently held, for the on-screen keyboard. */
export function usePressedKeys() {
  const [pressed, setPressed] = useState<Set<string>>(new Set())
  const down = useCallback((code: string) => setPressed((p) => new Set(p).add(code)), [])
  const up = useCallback(
    (code: string) =>
      setPressed((p) => {
        const n = new Set(p)
        n.delete(code)
        return n
      }),
    [],
  )
  const clear = useCallback(() => setPressed(new Set()), [])
  return useMemo(() => ({ pressed, down, up, clear }), [pressed, down, up, clear])
}

export type PressedKeys = ReturnType<typeof usePressedKeys>
