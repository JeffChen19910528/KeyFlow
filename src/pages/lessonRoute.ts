import type { Lesson, Method, PracticeMode } from '../engine/types'
import { hasSystemIme } from '../data'

/** The one place that knows how a practice page URL is written and read. */
export function lessonPath(lesson: Lesson, mode: PracticeMode = 'simulated'): string {
  return `/${lesson.method}?lesson=${lesson.id}&start=1${mode === 'ime' ? '&mode=ime' : ''}`
}

export function readLessonParams(params: URLSearchParams, method: Method) {
  return {
    lessonId: params.get('lesson'),
    started: params.get('start') === '1',
    mode: (params.get('mode') === 'ime' && hasSystemIme(method) ? 'ime' : 'simulated') as PracticeMode,
  }
}
