// GitHub Pages answers unknown paths (e.g. a refresh on /KeyFlow/courses) with 404.html.
// Serving the app shell as 404.html lets the client-side router take over on those URLs.
import { copyFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'))
writeFileSync(join(dist, '.nojekyll'), '')
console.log('Created dist/404.html and dist/.nojekyll')
