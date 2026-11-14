export interface KeyDef {
  code: string
  label: string
  w?: number // width in units (1 = standard key)
  shifted?: string
  spacer?: boolean
}

const k = (code: string, label: string, w = 1, shifted?: string): KeyDef => ({ code, label, w, shifted })
const gap = (w: number): KeyDef => ({ code: `gap${w}-${Math.random()}`, label: '', w, spacer: true })

const letters = (s: string): KeyDef[] => s.split('').map((c) => k('Key' + c.toUpperCase(), c.toUpperCase()))

/** Full-size ANSI layout (without numpad): function row, number row, QWERTY, modifiers, space, arrows. */
export const KEYBOARD_ROWS: KeyDef[][] = [
  [
    k('Escape', 'Esc'), gap(1),
    ...[1, 2, 3, 4].map((n) => k('F' + n, 'F' + n)), gap(0.5),
    ...[5, 6, 7, 8].map((n) => k('F' + n, 'F' + n)), gap(0.5),
    ...[9, 10, 11, 12].map((n) => k('F' + n, 'F' + n)),
  ],
  [
    k('Backquote', '`', 1, '~'),
    ...'1234567890'.split('').map((c, i) => k('Digit' + c, c, 1, '!@#$%^&*()'[i])),
    k('Minus', '-', 1, '_'), k('Equal', '=', 1, '+'), k('Backspace', 'Backspace', 2),
  ],
  [k('Tab', 'Tab', 1.5), ...letters('qwertyuiop'), k('BracketLeft', '[', 1, '{'), k('BracketRight', ']', 1, '}'), k('Backslash', '\\', 1.5, '|')],
  [k('CapsLock', 'Caps', 1.75), ...letters('asdfghjkl'), k('Semicolon', ';', 1, ':'), k('Quote', "'", 1, '"'), k('Enter', 'Enter', 2.25)],
  [k('ShiftLeft', 'Shift', 2.25), ...letters('zxcvbnm'), k('Comma', ',', 1, '<'), k('Period', '.', 1, '>'), k('Slash', '/', 1, '?'), k('ShiftRight', 'Shift', 2.75)],
  [
    k('ControlLeft', 'Ctrl', 1.25), k('MetaLeft', 'Win', 1.25), k('AltLeft', 'Alt', 1.25),
    k('Space', 'Space', 6.25),
    k('AltRight', 'Alt', 1.25), k('MetaRight', 'Win', 1.25), k('ContextMenu', 'Menu', 1.25), k('ControlRight', 'Ctrl', 1.25),
  ],
]

/** Arrow cluster rendered next to the main block. */
export const ARROW_KEYS: KeyDef[][] = [
  [gap(1), k('ArrowUp', '↑'), gap(1)],
  [k('ArrowLeft', '←'), k('ArrowDown', '↓'), k('ArrowRight', '→')],
]
