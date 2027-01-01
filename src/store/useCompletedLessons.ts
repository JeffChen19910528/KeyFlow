import { useMemo } from 'react'
import { completedSet, useApp } from './app'

/** Ids of completed lessons, rebuilt only when progress changes. */
export function useCompletedLessons(): Set<string> {
  const progress = useApp((s) => s.progress)
  return useMemo(() => completedSet(progress), [progress])
}
