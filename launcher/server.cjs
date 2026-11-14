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
const fs = require('node:fs')
const path = require('node:path')
const { spawn } = require('node:child_process')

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

/** Returns a function: urlPath -> Buffer | null, reading from SEA assets or from a dist directory. */
function createAssetReader(distDir) {
  const sea = embeddedSea()
  if (sea) {
    return (rel) => {
      try {
        return Buffer.from(sea.getAsset(rel))
      } catch {
        return null
      }
    }
  }
  const root = path.resolve(distDir)
  return (rel) => {
    const file = path.resolve(root, rel)
    if (file !== root && !file.startsWith(root + path.sep)) return null // path traversal guard
    try {
      return fs.statSync(file).isFile() ? fs.readFileSync(file) : null
    } catch {
      return null
    }
  }
}

function createServer(distDir = path.join(__dirname, '..', 'dist')) {
  const read = createAssetReader(distDir)

  return http.createServer((req, res) => {
    const send = (code, body, headers = {}) => {
      res.writeHead(code, {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        ...headers,
      })
      res.end(req.method === 'HEAD' ? undefined : body)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method Not Allowed', { Allow: 'GET, HEAD' })

    let rel
    try {
      rel = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0])
    } catch {
      return send(400, 'Bad Request')
    }
    if (rel.includes('\0') || rel.split(/[\\/]/).includes('..')) return send(400, 'Bad Request')
    rel = rel.replace(/^\/+/, '') || 'index.html'

    let data = read(rel)
    let ext = path.extname(rel).toLowerCase()
    if (!data) {
      // Missing file with an extension is a real 404; extensionless routes are client-side routes (SPA fallback).
      if (ext) return send(404, 'Not Found', { 'Content-Type': 'text/plain; charset=utf-8' })
      data = read('index.html')
      ext = '.html'
      if (!data) return send(500, 'KeyFlow build output (index.html) is missing', { 'Content-Type': 'text/plain; charset=utf-8' })
    }
    const hashed = /^assets\//.test(rel) // Vite fingerprints these files
    send(200, data, {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
  })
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
