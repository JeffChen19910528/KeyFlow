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
  writeFileSync(join(dir, 'assets', 'app-abc123.js'), 'console.log(1)')
  writeFileSync(join(dir, '..', 'keyflow-secret.txt'), 'outside dist')
  server = createServer(dir)
  const port = await listen(server, 5600)
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port ?? port}`
})

afterAll(() => {
  server.close()
  rmSync(dir, { recursive: true, force: true })
  rmSync(join(dir, '..', 'keyflow-secret.txt'), { force: true })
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
