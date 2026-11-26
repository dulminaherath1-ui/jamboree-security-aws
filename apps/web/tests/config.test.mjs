import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseLocalFirebaseConfig } from '../src/infrastructure/firebase/config.ts'

const valid = Object.fromEntries(readFileSync(new URL('../.env.example', import.meta.url), 'utf8').trim().split('\n').map((line) => line.split('=')))
test('documented environment matches the fixed emulator configuration', () => {
  const result = parseLocalFirebaseConfig(valid)
  const cli = JSON.parse(readFileSync(new URL('../../../firebase.json', import.meta.url), 'utf8'))
  assert.equal(result.firestorePort, cli.emulators.firestore.port)
  assert.equal(result.firestoreHost, cli.emulators.firestore.host)
  assert.equal(result.authUrl, `http://${cli.emulators.auth.host}:${cli.emulators.auth.port}`)
  assert.equal(Object.isFrozen(result), true)
})
for (const key of Object.keys(valid)) {
  test(`missing or invalid ${key} fails closed without echoing values`, () => {
    const missing = { ...valid }; delete missing[key]
    assert.throws(() => parseLocalFirebaseConfig(missing), new RegExp(key))
    assert.throws(() => parseLocalFirebaseConfig({ ...valid, [key]: 'private-invalid-value' }), (error) => error.message.includes(key) && !error.message.includes('private-invalid-value'))
  })
}
