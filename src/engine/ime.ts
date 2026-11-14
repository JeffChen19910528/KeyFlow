/**
 * IME composition tracker. Separates in-progress composition from committed text
 * and prevents the same commit being processed twice (compositionend + input).
 * The browser never exposes the OS candidate window; only the composition string
 * and the committed text are observable.
 */
export interface ImeState {
  composing: boolean
  preedit: string
  committed: string
}

export function createImeState(): ImeState {
  return { composing: false, preedit: '', committed: '' }
}

export type ImeEvent =
  | { type: 'compositionstart' }
  | { type: 'compositionupdate'; data: string }
  | { type: 'compositionend'; data: string }
  | { type: 'input'; isComposing: boolean; value: string }

export function reduceIme(state: ImeState, ev: ImeEvent): ImeState {
  switch (ev.type) {
    case 'compositionstart':
      return { ...state, composing: true, preedit: '' }
    case 'compositionupdate':
      return { ...state, composing: true, preedit: ev.data }
    case 'compositionend':
      // Commit is read from the field value on input; clear preedit so it is not mistaken for committed text.
      return { ...state, composing: false, preedit: '' }
    case 'input':
      if (ev.isComposing || state.composing) return state // intermediate input during composition
      if (ev.value === state.committed) return state // duplicate
      return { ...state, committed: ev.value }
  }
}
