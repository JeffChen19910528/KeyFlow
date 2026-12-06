// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
// @ts-expect-error CommonJS launcher module without type declarations
import { createServer, listen, parseArgs } from './server.cjs'

let dir: string
let server: ReturnType<typeof createServer>
let base: string

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'keyflow-dist-'))
  mkdirSync(join(dir, 'assets'))
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>KeyFlow</title>')
  writeFileSync(join(dir, 'assets', 'app-abc123.js'), 'console.log("keyflow");'.repeat(200))
  writeFileSync(join(dir, '..', 'keyflow-secret.txt'), 'outside dist')
  server = createServer(dir)
  const port = await listen(server, 0)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port ?? port}`
})

afterAll(() => {
  server.close()
  rmSync(dir, { recursive: true, force: true })
  rmSync(join(dir, '..', 'keyflow-secret.txt'), { force: true })
})

describe('launcher hardening', () => {
  it('sends a strict CSP and anti-framing / isolation headers', async () => {
    const h = (await fetch(base + '/')).headers
    expect(h.get('content-security-policy')).toContain("default-src 'self'")
    expect(h.get('content-security-policy')).toContain("frame-ancestors 'none'")
    expect(h.get('content-security-policy')).not.toMatch(/script-src[^;]*unsafe/)
    expect(h.get('x-frame-options')).toBe('DENY')
    expect(h.get('cross-origin-opener-policy')).toBe('same-origin')
  })

  it('rejects foreign Host headers (DNS rebinding) but accepts loopback names', async () => {
    expect((await rawStatus(base, '/', 'evil.example.com')).status).toBe(421)
    expect((await rawStatus(base, '/', 'localhost:5174')).status).toBe(200)
    expect((await rawStatus(base, '/', '127.0.0.1')).status).toBe(200)
    expect((await rawStatus(base, '/', 'localhost.evil.com')).status).toBe(421)
  })

  it('rejects control characters in the path', async () => {
    expect((await rawGet(base, '/%0d%0aX-Injected:1')).status).toBe(400)
  })

  it('compresses with brotli/gzip, revalidates with ETag and keeps bytes identical', async () => {
    const raw = await rawStatus(base, '/assets/app-abc123.js', '127.0.0.1', 'br')
    expect(raw.headers['content-encoding']).toBe('br')
    expect(Number(raw.headers['content-length'])).toBeLessThan(5000)
    const plain = await fetch(`${base}/assets/app-abc123.js`) // fetch negotiates and decodes transparently
    expect(await plain.text()).toBe('console.log("keyflow");'.repeat(200))
    const etag = plain.headers.get('etag') as string
    expect(etag).toBeTruthy()
    expect((await rawStatus(base, '/assets/app-abc123.js', '127.0.0.1', 'br', etag)).status).toBe(304)
    expect((await rawStatus(base, '/assets/app-abc123.js', '127.0.0.1', 'identity')).headers['content-encoding']).toBeUndefined()
  })

  it('survives a burst of concurrent requests', async () => {
    const rs = await Promise.all(Array.from({ length: 150 }, () => fetch(base + '/courses')))
    expect(rs.every((r) => r.status === 200)).toBe(true)
  })
})

describe('launcher static server', () => {
  it('serves index.html at / and for client-side routes (SPA fallback)', async () => {
    for (const p of ['/', '/courses', '/settings?x=1']) {
      const r = await fetch(base + p)
      expect(r.status).toBe(200)
      expect(r.headers.get('content-type')).toContain('text/html')
      expect(await r.text()).toContain('KeyFlow')
    }
  })

  it('serves fingerprinted assets with the right type and long-lived caching', async () => {
    const r = await fetch(`${base}/assets/app-abc123.js`)
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toContain('text/javascript')
    expect(r.headers.get('cache-control')).toContain('immutable')
    expect((await fetch(base + '/')).headers.get('cache-control')).toBe('no-cache')
  })

  it('returns 404 for missing files with an extension', async () => {
    expect((await fetch(`${base}/missing.js`)).status).toBe(404)
  })

  it('blocks path traversal and non-GET methods', async () => {
    // fetch() normalizes ".." away, so send the raw request path ourselves.
    for (const raw of ['/../keyflow-secret.txt', '/%2e%2e/keyflow-secret.txt', '/assets/..%2f..%2fkeyflow-secret.txt']) {
      const { status, body } = await rawGet(base, raw)
      expect([400, 404, 200]).toContain(status)
      expect(body).not.toContain('outside dist') // never the file outside dist
    }
    expect((await fetch(base + '/', { method: 'POST' })).status).toBe(405)
    expect((await fetch(base + '/', { method: 'HEAD' })).status).toBe(200)
  })

  it('moves to the next port when one is busy and parses CLI flags', async () => {
    const second = createServer(dir)
    const used = (server.address() as AddressInfo).port
    const port = await listen(second, used)
    expect(port).toBe(used + 1)
    second.close()
    expect(parseArgs(['--no-open', '--port', '6000'])).toEqual({ open: false, port: 6000 })
    expect(parseArgs([]).open).toBe(true)
  })
})

function rawGet(b: string, path: string): Promise<{ status: number; body: string }> {
  const sock = new URL(b)
  return new Promise((resolve) => {
    request({ host: sock.hostname, port: sock.port, path }, (r) => {
      let body = ''
      r.on('data', (c) => (body += c))
      r.on('end', () => resolve({ status: r.statusCode ?? 0, body }))
    }).end()
  })
}

function rawStatus(b: string, path: string, host: string, enc = 'identity', inm?: string): Promise<{ status: number; headers: Record<string, string> }> {
  const sock = new URL(b)
  return new Promise((resolve) => {
    const headers: Record<string, string> = { host, 'accept-encoding': enc }
    if (inm) headers['if-none-match'] = inm
    request({ host: sock.hostname, port: sock.port, path, headers }, (r) => {
      r.resume()
      r.on('end', () => resolve({ status: r.statusCode ?? 0, headers: r.headers as Record<string, string> }))
    }).end()
  })
}
