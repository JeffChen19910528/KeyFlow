/** Single source of truth for touch-typing finger assignments (US QWERTY physical key codes). */
export interface FingerDef {
  name: string // stable id; also the key under english:fingerGuide.fingers
  cssClass?: string // border colour class used by the on-screen keyboard
  codes: string[]
}

export const FINGERS: FingerDef[] = [
  { name: 'Left pinky', cssClass: 'f0', codes: ['Backquote', 'Digit1', 'KeyQ', 'KeyA', 'KeyZ'] },
  { name: 'Left ring', cssClass: 'f1', codes: ['Digit2', 'KeyW', 'KeyS', 'KeyX'] },
  { name: 'Left middle', cssClass: 'f2', codes: ['Digit3', 'KeyE', 'KeyD', 'KeyC'] },
  { name: 'Left index', cssClass: 'f3', codes: ['Digit4', 'Digit5', 'KeyR', 'KeyT', 'KeyF', 'KeyG', 'KeyV', 'KeyB'] },
  { name: 'Right index', cssClass: 'f4', codes: ['Digit6', 'Digit7', 'KeyY', 'KeyU', 'KeyH', 'KeyJ', 'KeyN', 'KeyM'] },
  { name: 'Right middle', cssClass: 'f5', codes: ['Digit8', 'KeyI', 'KeyK', 'Comma'] },
  { name: 'Right ring', cssClass: 'f6', codes: ['Digit9', 'KeyO', 'KeyL', 'Period'] },
  {
    name: 'Right pinky', cssClass: 'f7',
    codes: ['Digit0', 'Minus', 'Equal', 'KeyP', 'Semicolon', 'Slash', 'BracketLeft', 'BracketRight', 'Quote', 'Backslash'],
  },
  { name: 'Thumbs', codes: ['Space'] },
]

export const FINGER_BY_CODE: Record<string, string> = {}
export const FINGER_CLASS_BY_CODE: Record<string, string> = {}
for (const f of FINGERS) {
  for (const c of f.codes) {
    FINGER_BY_CODE[c] = f.name
    if (f.cssClass) FINGER_CLASS_BY_CODE[c] = f.cssClass
  }
}
