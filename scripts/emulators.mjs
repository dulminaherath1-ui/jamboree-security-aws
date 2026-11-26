import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const cache = fileURLToPath(new URL('../.cache/firebase/emulators/', import.meta.url))
mkdirSync(cache, { recursive: true })
const mode = process.argv[2]
if (!['start', 'test'].includes(mode) || process.argv.length !== 3) {
  throw new Error('Use npm run emulators or npm run test:emulators. Arbitrary CLI arguments are not accepted.')
}
const args = [
  fileURLToPath(new URL('../apps/web/node_modules/firebase-tools/lib/bin/firebase.js', import.meta.url)),
  mode === 'test' ? 'emulators:exec' : 'emulators:start',
  '--project', 'demo-jamboree-security', '--config', `${root}firebase.json`,
  '--only', mode === 'test' ? 'auth,firestore' : 'auth,firestore,hosting',
]
if (mode === 'test') args.push('npm --prefix apps/web run test:integration')
const child = spawn(process.execPath, args, {
  cwd: root, stdio: 'inherit',
  env: {
    ...process.env,
    FIREBASE_EMULATORS_PATH: cache,
    XDG_CONFIG_HOME: `${root}.cache/firebase/config`,
    FIREBASE_CLI_DISABLE_UPDATE_CHECK: 'true',
    GCLOUD_PROJECT: 'demo-jamboree-security',
  },
})
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal))
}
child.on('error', (error) => { console.error(error.message); process.exitCode = 1 })
child.on('exit', (code) => { process.exitCode = code ?? 1 })
