# Changelog

## Unreleased

Security
- Launcher: strict Content-Security-Policy, `X-Frame-Options`, COOP/CORP and Permissions-Policy headers; Host-header allowlist (DNS-rebinding defence, 421 otherwise); control characters in paths rejected; header/request/idle timeouts and a connection cap against slow-connection exhaustion.
- The hosted (GitHub Pages) build embeds the same CSP as a `<meta>` tag.
- Session history is capped at 5000 rows so local storage cannot grow without bound.

Performance
- Launcher: assets cached in memory, brotli/gzip compressed once, ETag/304, async I/O (about 2k -> 23k requests/s locally; main bundle 1.4 MB -> 0.4 MB on the wire).
- Vendor code split into long-lived chunks (app code is ~94 KB); charts stay lazy-loaded.
- Lesson lookups and unlock checks are O(1) (indexed once) instead of list scans on every render.
- Analytics is a single O(n) pass, memoized, with chart series limited to the latest 200 points.
- Saving a session no longer reloads the whole history from IndexedDB.
- Keystroke handling no longer re-splits the target text on every key.

## 1.2.0

- Online version on GitHub Pages: <https://jeffchen19910528.github.io/KeyFlow/>.
- One-click executables for Windows, Linux and macOS (no Node.js required), plus `start.bat`, `start.sh` and `start.command` for running from source.
- Internal code reorganization for easier maintenance; no change in behavior.

## 1.1.0

- Traditional Chinese (default) and English interface, switchable at any time and remembered between visits.
- Language-aware dates, numbers and charts.
- Documentation in Traditional Chinese.

## 1.0.0

- Dashboard, Keyboard Monitor, English typing, Zhuyin, Pinyin, Courses, Analytics and Settings.
- Simulated and system-IME practice for Zhuyin and Pinyin.
- Lessons unlock in order once the accuracy requirement is met.
- Practice data stored locally in the browser, with a one-click reset and light/dark themes.
