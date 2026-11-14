import { useTranslation } from 'react-i18next'
import type { Exercise, Lesson } from '../engine/types'

/**
 * Lesson display text lives in the `lessons` namespace keyed by lesson id.
 * The lesson datasets (targets, answers, requirements) are not touched; only titles,
 * descriptions, instructions and a few descriptive exercise prompts are localized.
 */
export function useLessonText() {
  const { t } = useTranslation()
  return {
    title: (l: Lesson) => t(`lessons:${l.id}.title`, { defaultValue: l.title }),
    description: (l: Lesson) => t(`lessons:${l.id}.description`, { defaultValue: l.description }),
    instructions: (l: Lesson) => t(`lessons:${l.id}.instructions`, { defaultValue: l.instructions }),
    prompt: (e: Exercise) => t(`lessons:prompts.${e.id}`, { defaultValue: e.prompt }),
    hint: (e: Exercise) => (e.hint ? t(`lessons:hints.${e.id}`, { defaultValue: e.hint }) : undefined),
  }
}
