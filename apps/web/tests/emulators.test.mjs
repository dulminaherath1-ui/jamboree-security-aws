import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing'
import { initializeApp, deleteApp } from 'firebase/app'
import { initializeAuth, connectAuthEmulator, inMemoryPersistence, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { seed, syntheticPassword } from '../../../scripts/seed.mjs'
import { parseLocalFirebaseConfig } from '../src/infrastructure/firebase/config.ts'
import { checkLocalEmulators } from '../src/infrastructure/firebase/health.ts'

test('emulators, repeatable synthetic seed and deny-by-default Rules', async () => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
  assert.equal(process.env.GCLOUD_PROJECT, 'demo-jamboree-security')
  const users = await seed()
  assert.deepEqual(await seed(), users)
  const env = await initializeTestEnvironment({
    projectId: 'demo-jamboree-security',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync(new URL('../../../firebase/firestore.rules', import.meta.url), 'utf8') },
  })
  const app = initializeApp({ projectId: 'demo-jamboree-security', apiKey: 'demo-local-key' }, 'auth-test')
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  connectAuthEmulator(auth, 'http://127.0.0.1:9099')
  try {
    const signedIn = await signInWithEmailAndPassword(auth, 'rover@example.test', syntheticPassword)
    assert.equal(signedIn.user.uid, users.rover)
    await signOut(auth)
    for (const context of [env.unauthenticatedContext(), ...Object.values(users).map((uid) => env.authenticatedContext(uid))]) {
      const db = context.firestore()
      await assertFails(getDoc(doc(db, 'events/jamboree-2027-demo/checkpoints/CP-01')))
      await assertFails(setDoc(doc(db, 'events/jamboree-2027-demo/checkpoints/forbidden'), { name: 'Synthetic denied write' }))
      await assertFails(getDoc(doc(db, 'events/other-event')))
    }
    await env.withSecurityRulesDisabled(async (context) => {
      assert.equal((await getDoc(doc(context.firestore(), 'events/jamboree-2027-demo/checkpoints/CP-01'))).data().synthetic, true)
    })
    const values = Object.fromEntries(readFileSync(new URL('../.env.example', import.meta.url), 'utf8').trim().split('\n').map((line) => line.split('=')))
    assert.equal((await checkLocalEmulators(parseLocalFirebaseConfig(values))).available, true)
  } finally { await env.cleanup(); await deleteApp(app) }
})
