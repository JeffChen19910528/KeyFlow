# KeyFlow — Multilingual Typing Academy

[繁體中文 → README.md](README.md)

KeyFlow is a no-install, no-signup typing trainer for **English**, **Traditional Chinese Zhuyin (注音)** and **Simplified Chinese Pinyin (拼音)**, with a live keyboard-event monitor. Everything runs in your browser and your practice data stays on your own device. The interface is available in **Traditional Chinese** and **English**.

**Use it online: <https://jeffchen19910528.github.io/KeyFlow/>**

## Features

- **Dashboard** — practice stats, continue-learning shortcuts, daily goal, recent sessions.
- **Keyboard Monitor** — live physical and logical keys, modifiers, held keys and event history, plus a separate log of IME composition events.
- **English typing** — letters, home row, words, sentences, paragraphs and a 60-second test; live right/wrong feedback, finger guidance, WPM and accuracy.
- **Zhuyin** — Taiwan Zhuyin keyboard layout and symbol reference, from single symbols to sentences.
- **Pinyin** — initials, finals, four tones and the neutral tone, from syllables to sentences.
- **Courses** — Beginner, Intermediate and Advanced lessons for every method; reach the accuracy requirement to unlock the next lesson.
- **Analytics** — practice time, average speed and accuracy, history charts, most frequent mistakes, progress per method.
- **Settings** — language, light/dark theme, on-screen keyboard and finger guidance, daily goal, one-click data reset.

## Getting started

**Option 1: open the online version** (easiest) — use the link above; nothing to install.

**Option 2: executable (offline, no Node.js needed)**

| OS | File | Start |
| --- | --- | --- |
| Windows | `KeyFlow-windows-x64.exe` | double-click |
| Linux | `KeyFlow-linux-x64` | `chmod +x`, then double-click or run in a terminal |
| macOS | `KeyFlow-macos-<arch>` | run in a terminal, or `chmod +x` then double-click |

Your default browser opens automatically; close the window or press Ctrl+C to quit. The program only accepts connections from your own computer. If the port is busy it moves to the next free one. Optional flags: `--no-open`, `--port <n>`.

- The Windows executable is not code-signed, so SmartScreen may warn ("More info → Run anyway").
- On macOS the first launch may need approval under System Settings → Privacy & Security. The macOS build has not been verified on real hardware.

**Option 3: from source** (needs Node.js 20+)

```bash
npm install
npm run package      # builds the executable into release/
```

Or double-click `start.bat` (Windows), `start.sh` (Linux) or `start.command` (macOS; run `chmod +x start.sh start.command` once). The first run installs and builds automatically. An executable must be packaged on its own operating system.

## English typing

Choose "English Typing", pick a lesson and press "Start lesson". Click the typing area and begin; the timer starts with your first key. Correct characters turn green, mistakes are highlighted in red, and Backspace corrects the last character. The on-screen keyboard marks the next key and which finger to use. Results show WPM, accuracy and the keys to practice.

## Zhuyin

*Simulated practice* needs no system IME. Press the key that carries each Zhuyin symbol on the Taiwan layout (shown on the on-screen keyboard; `1`=ㄅ, `q`=ㄆ, `a`=ㄇ). **Space types the first tone**; `3`=ˇ, `4`=ˋ, `6`=ˊ, `7`=˙. Keys are matched by physical position, so the active input method or keyboard language does not matter.

## Pinyin

*Simulated practice* uses the normal QWERTY keys. Type the syllable followed by a tone number: `ni3hao3` → nǐhǎo (`1`–`4`, `5` for neutral). Type `ü` as `v` (`nv3` → nǚ). Spaces are optional.

## System IME practice

Zhuyin and Pinyin can also be practiced with your own operating-system input method:

1. Install and enable a Traditional Chinese (Zhuyin) or Simplified Chinese (Pinyin) input method in your OS.
2. Click the practice input and switch to that IME.
3. Type the reading, choose a candidate and commit it. Enter submits a partial commit; the exercise advances automatically once the committed text reaches the target length.

KeyFlow compares only the **committed text** and shows the in-progress composition string; it **cannot** read the IME's candidate window. Candidate selection and commit keys depend on your OS and IME settings.

## Language

Use the selector at the top right, or **Settings → Language**: *繁體中文* or *English*. The whole interface updates immediately without a reload, and your choice is remembered. New users start in Traditional Chinese. English practice text, Zhuyin symbols and Pinyin content are intentionally not translated.

## Data and privacy

- Keyboard monitoring only happens inside the KeyFlow page while it is focused; it cannot see other applications.
- Keystrokes are never sent to any server, and there are no analytics or tracking services.
- Practice history, progress and preferences are stored in your browser's local database (IndexedDB) and survive refreshes; they are not synced between devices or browsers.
- Password fields are never monitored.
- You can stop monitoring at any time and erase everything in **Settings → Reset all data** (your language choice is kept).

## Known limitations

- Browsers only report keys while KeyFlow is focused; OS- or browser-reserved shortcuts (Alt+Tab, Win-key combos, Ctrl+W, …) may never reach the page.
- During IME composition, key events report `key: "Process"` and `code` may be unreliable.
- System IME practice depends on your operating system and IME configuration.
- Clearing your browser's site data also clears your practice history.
