export interface LocalFirebaseConfig {
  readonly projectId: 'demo-jamboree-security'
  readonly databaseId: '(default)'
  readonly eventId: 'jamboree-2027-demo'
  readonly authUrl: 'http://127.0.0.1:9099'
  readonly firestoreHost: '127.0.0.1'
  readonly firestorePort: 8080
}

// Deliberately local-only. Live environments require a future reviewed adapter.
// No default values: missing flags must never select cloud endpoints.
export function parseLocalFirebaseConfig(
  values: Readonly<Record<string, unknown>>,
): LocalFirebaseConfig {
  const required = {
    VITE_APP_ENV: 'local',
    VITE_BACKEND_MODE: 'emulator',
    VITE_FIREBASE_PROJECT_ID: 'demo-jamboree-security',
    VITE_FIREBASE_DATABASE_ID: '(default)',
    VITE_AUTH_EMULATOR_URL: 'http://127.0.0.1:9099',
    VITE_FIRESTORE_EMULATOR_HOST: '127.0.0.1',
    VITE_FIRESTORE_EMULATOR_PORT: '8080',
    VITE_ACTIVE_EVENT_ID: 'jamboree-2027-demo',
  } as const
  for (const [key, expected] of Object.entries(required)) {
    if (values[key] !== expected) {
      throw new Error(
        `Invalid ${key}: this foundation accepts only the documented local emulator configuration. Copy apps/web/.env.example to apps/web/.env.local.`,
      )
    }
  }
  return Object.freeze({
    projectId: required.VITE_FIREBASE_PROJECT_ID,
    databaseId: required.VITE_FIREBASE_DATABASE_ID,
    eventId: required.VITE_ACTIVE_EVENT_ID,
    authUrl: required.VITE_AUTH_EMULATOR_URL,
    firestoreHost: required.VITE_FIRESTORE_EMULATOR_HOST,
    firestorePort: 8080,
  })
}
