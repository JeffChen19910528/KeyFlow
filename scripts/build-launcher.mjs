// Builds a single-file KeyFlow executable for the OS this script runs on, using Node's Single Executable
// Applications (SEA) feature. The production build (dist/) is embedded, so the result needs no Node install.
//
//   npm run package          -> release/KeyFlow-<platform>-<arch>[.exe]
//
// Node SEA binaries are platform-specific: run this on Windows, Linux and macOS (or use the GitHub Actions
// workflow in .github/workflows/package.yml) to get all three.
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const dist = join(root, 'dist')
const work = join(root, 'release', '.work')
const platform = process.platform
const exeName = `KeyFlow-${platform === 'win32' ? 'windows' : platform === 'darwin' ? 'macos' : platform}-${process.arch}${platform === 'win32' ? '.exe' : ''}`
const out = join(root, 'release', exeName)
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', cwd: root, shell: process.platform === 'win32' && cmd === 'npx', ...opts })

const [major] = process.versions.node.split('.').map(Number)
if (major < 20) throw new Error(`Node 20+ is required to build the launcher (found ${process.version}).`)

if (!process.argv.includes('--skip-build')) run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], { shell: process.platform === 'win32' })
if (!existsSync(join(dist, 'index.html'))) throw new Error('dist/index.html not found. Run `npm run build` first.')

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]))
const assets = Object.fromEntries(files(dist).map((f) => [relative(dist, f).split(sep).join('/'), f]))

rmSync(work, { recursive: true, force: true })
mkdirSync(work, { recursive: true })
const configPath = join(work, 'sea-config.json')
const blobPath = join(work, 'sea-prep.blob')
writeFileSync(configPath, JSON.stringify({ main: join(root, 'launcher', 'server.cjs'), output: blobPath, disableExperimentalSEAWarning: true, assets }, null, 2))
console.log(`Embedding ${Object.keys(assets).length} files from dist/`)

run(process.execPath, ['--experimental-sea-config', configPath])

mkdirSync(join(root, 'release'), { recursive: true })
copyFileSync(process.execPath, out)
if (platform !== 'win32') chmodSync(out, 0o755)
if (platform === 'darwin') run('codesign', ['--remove-signature', out])

run('npx', ['--yes', 'postject', out, 'NODE_SEA_BLOB', blobPath, '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2', ...(platform === 'darwin' ? ['--macho-segment-name', 'NODE_SEA'] : [])])

// macOS refuses to run unsigned binaries on Apple Silicon: ad-hoc sign after injection.
if (platform === 'darwin') run('codesign', ['--sign', '-', out])

rmSync(work, { recursive: true, force: true })
console.log(`\nBuilt ${out} (${(statSync(out).size / 1024 / 1024).toFixed(1)} MB)`)
