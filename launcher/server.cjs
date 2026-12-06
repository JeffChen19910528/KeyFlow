'use strict'
/**
 * KeyFlow launcher: a tiny, dependency-free static server for the built app.
 *
 *  - Inside a Node SEA executable it serves the files embedded at build time.
 *  - Otherwise (node launcher/server.cjs) it serves ./dist from disk.
 *
 * It listens on 127.0.0.1 only, so nothing is reachable from other machines, and it sends no data anywhere.
 * Flags: --no-open (don't launch a browser), --port <n> (or PORT env; default: first free port from 5174).
 */
const http = require('node:http')
const fsp = require('node:fs/promises')
const crypto = require('node:crypto')
const zlib = require('node:zlib')
const { promisify } = require('node:util')
const path = require('node:path')
const { spawn } = require('node:child_process')

const brotli = promisify(zlib.brotliCompress)
const gzip = promisify(zlib.gzip)

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.map': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
}

function embeddedSea() {
  try {
    const sea = require('node:sea')
    return sea.isSea() ? sea : null
  } catch {
    return null
  }
}

/** Returns an async function: urlPath -> { data, file, mtimeMs } | null, reading SEA assets or a dist directory. */
function createAssetReader(distDir) {
  const sea = embeddedSea()
  if (sea) {
    return async (rel) => {
      try {
        return { data: Buffer.from(sea.getAsset(rel)), file: null, mtimeMs: 0 }
      } catch {
        return null
      }
    }
  }
  const root = path.resolve(distDir)
  return async (rel) => {
    const file = path.resolve(root, rel)
    if (file !== root && !file.startsWith(root + path.sep)) return null // path traversal guard
    try {
      const st = await fsp.stat(file)
      if (!st.isFile()) return null
      return { data: await fsp.readFile(file), file, mtimeMs: st.mtimeMs }
    } catch {
      return null
    }
  }
}

/**
 * Strict CSP: the app loads nothing from other origins. 'unsafe-inline' is only for styles
 * (antd's CSS-in-JS injects <style> tags at runtime); scripts stay 'self'-only.
 */
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
  "font-src 'self' data:", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
  "frame-ancestors 'none'", "worker-src 'self'",
].join('; ')

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': CSP,
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
}

/** Only loopback names are served: a DNS-rebinding page (evil.com -> 127.0.0.1) sends a foreign Host and gets 421. */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/i

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.map', '.webmanifest'])
const MAX_CACHE_BYTES = 64 * 1024 * 1024

/**
 * In-memory asset cache: bytes, ETag and lazily built br/gzip variants (compressed once, not per request).
 * Fingerprinted assets and SEA assets never change; other disk files are revalidated against mtime.
 */
function createCache(read) {
  const entries = new Map()
  let bytes = 0

  const build = async (rel) => {
    const hit = await read(rel)
    if (!hit) return null
    const etag = '"' + crypto.createHash('sha1').update(hit.data).digest('base64url') + '"'
    const entry = { ...hit, etag, variants: new Map(), frozen: !hit.file || /^assets\//.test(rel) }
    const old = entries.get(rel)
    if (old) bytes -= old.data.length
    if (bytes + hit.data.length <= MAX_CACHE_BYTES) {
      entries.set(rel, entry)
      bytes += hit.data.length
    } else entries.delete(rel)
    return entry
  }

  return {
    async get(rel) {
      const cached = entries.get(rel)
      if (cached?.frozen) return cached
      if (cached) {
        try {
          if ((await fsp.stat(cached.file)).mtimeMs === cached.mtimeMs) return cached
        } catch { /* file vanished: rebuild below */ }
      }
      return build(rel)
    },
    /** Best encoding the client accepts; each variant is compressed once and shared by concurrent requests. */
    async encode(entry, ext, acceptEncoding) {
      if (!COMPRESSIBLE.has(ext) || entry.data.length < 1024) return { body: entry.data, encoding: null }
      const enc = /\bbr\b/.test(acceptEncoding) ? 'br' : /\bgzip\b/.test(acceptEncoding) ? 'gzip' : null
      if (!enc) return { body: entry.data, encoding: null }
      let pending = entry.variants.get(enc)
      if (!pending) {
        pending = enc === 'br'
          ? brotli(entry.data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } })
          : gzip(entry.data, { level: 9 })
        entry.variants.set(enc, pending)
      }
      return { body: await pending, encoding: enc }
    },
  }
}

function createServer(distDir = path.join(__dirname, '..', 'dist')) {
  const cache = createCache(createAssetReader(distDir))

  const server = http.createServer(async (req, res) => {
    const send = (code, body, headers = {}) => {
      res.writeHead(code, { ...SECURITY_HEADERS, ...headers })
      res.end(req.method === 'HEAD' ? undefined : body)
    }
    const TEXT = { 'Content-Type': 'text/plain; charset=utf-8' }
    try {
      if (!LOCAL_HOST.test(req.headers.host || '')) return send(421, 'Misdirected Request', TEXT)
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method Not Allowed', { Allow: 'GET, HEAD' })

      let rel
      try {
        rel = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0])
      } catch {
        return send(400, 'Bad Request')
      }
      // eslint-disable-next-line no-control-regex
      if (/[\x00-\x1f\x7f]/.test(rel) || rel.split(/[\\/]/).includes('..')) return send(400, 'Bad Request')
      rel = rel.replace(/^\/+/, '') || 'index.html'

      let entry = await cache.get(rel)
      let ext = path.extname(rel).toLowerCase()
      if (!entry) {
        // Missing file with an extension is a real 404; extensionless routes are client-side routes (SPA fallback).
        if (ext) return send(404, 'Not Found', TEXT)
        entry = await cache.get('index.html')
        ext = '.html'
        if (!entry) return send(500, 'KeyFlow build output (index.html) is missing', TEXT)
      }
      const cacheControl = /^assets\//.test(rel) ? 'public, max-age=31536000, immutable' : 'no-cache'
      if (req.headers['if-none-match'] === entry.etag) return send(304, undefined, { ETag: entry.etag, 'Cache-Control': cacheControl })

      const { body, encoding } = await cache.encode(entry, ext, String(req.headers['accept-encoding'] || ''))
      send(200, body, {
        'Content-Type': TYPES[ext] || 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': cacheControl,
        ETag: entry.etag,
        Vary: 'Accept-Encoding',
        ...(encoding ? { 'Content-Encoding': encoding } : {}),
      })
    } catch {
      if (!res.headersSent) send(500, 'Internal Server Error', TEXT)
      else res.destroy()
    }
  })

  // Slowloris / connection-exhaustion limits: this is a single-user local server, so be strict.
  server.headersTimeout = 10_000
  server.requestTimeout = 15_000
  server.keepAliveTimeout = 5_000
  server.maxRequestsPerSocket = 1000
  server.maxConnections = 256
  server.on('clientError', (_err, socket) => {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')
    else socket.destroy()
  })
  return server
}

/** Try ports start..start+n until one is free. */
function listen(server, start, host = '127.0.0.1', tries = 50) {
  return new Promise((resolve, reject) => {
    let port = start
    const attempt = () => {
      const onError = (err) => {
        server.removeListener('listening', onListening)
        if (err.code === 'EADDRINUSE' && port < start + tries) {
          port += 1
          attempt()
        } else reject(err)
      }
      const onListening = () => {
        server.removeListener('error', onError)
        resolve(port)
      }
      server.once('error', onError)
      server.once('listening', onListening)
      server.listen(port, host)
    }
    attempt()
  })
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]]
      : process.platform === 'darwin' ? ['open', [url]]
        : ['xdg-open', [url]]
  try {
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true, windowsVerbatimArguments: process.platform === 'win32' })
    child.on('error', () => console.log(`Could not open a browser automatically. Open ${url} manually.`))
    child.unref()
  } catch {
    console.log(`Could not open a browser automatically. Open ${url} manually.`)
  }
}

function parseArgs(argv) {
  const opts = { open: true, port: Number(process.env.PORT) || 5174 }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--no-open') opts.open = false
    else if (argv[i] === '--port' && argv[i + 1]) opts.port = Number(argv[++i]) || opts.port
  }
  return opts
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const server = createServer()
  let port
  try {
    port = await listen(server, opts.port)
  } catch (err) {
    console.error('KeyFlow could not start a local server:', err.message)
    process.exitCode = 1
    return
  }
  const url = `http://localhost:${port}/`
  console.log('KeyFlow is running.')
  console.log(`  ${url}`)
  console.log('Your data stays in this browser; nothing is sent anywhere.')
  console.log('Close this window or press Ctrl+C to stop KeyFlow.')
  if (opts.open) openBrowser(url)
  const stop = () => server.close(() => process.exit(0))
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
}

module.exports = { createServer, listen, parseArgs }

if (require.main === module || embeddedSea()) void main()
