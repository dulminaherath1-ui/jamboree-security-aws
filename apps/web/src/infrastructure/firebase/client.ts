import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserSessionPersistence,
  connectAuthEmulator,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  type Firestore,
} from 'firebase/firestore'
import { parseLocalFirebaseConfig, type LocalFirebaseConfig } from './config'

export interface LocalFirebaseClient {
  readonly app: FirebaseApp
  readonly auth: Auth
  readonly database: Firestore
  readonly config: LocalFirebaseConfig
}

let instance: LocalFirebaseClient | undefined

export function initializeLocalFirebase(values: Readonly<Record<string, unknown>>): LocalFirebaseClient {
  // Validate even on repeated calls, before returning an existing instance.
  const config = parseLocalFirebaseConfig(values)
  if (instance) return instance
  const name = 'jamboree-local-foundation'
  if (getApps().some((app) => app.name === name)) {
    throw new Error('Firebase initialization was interrupted. Reload the page before retrying.')
  }
  const app = initializeApp({ projectId: config.projectId, apiKey: 'demo-local-key' }, name)
  const auth = initializeAuth(app, { persistence: browserSessionPersistence })
  // Connect synchronously before any sign-in, restore, read or write operation.
  connectAuthEmulator(auth, config.authUrl)
  const database = initializeFirestore(app, { localCache: memoryLocalCache() }, config.databaseId)
  connectFirestoreEmulator(database, config.firestoreHost, config.firestorePort)
  instance = Object.freeze({ app, auth, database, config })
  return instance
}

// A full page reload disposes sessions/subscriptions and reconnects exactly once.
// Do not reconnect an initialized Auth instance during Vite module replacement.
if (import.meta.hot) import.meta.hot.accept(() => window.location.reload())
