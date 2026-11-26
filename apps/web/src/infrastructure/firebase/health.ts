import type { LocalFirebaseConfig } from './config'

export interface EmulatorHealth {
  readonly available: boolean
  readonly message: string
}

export async function checkLocalEmulators(config: LocalFirebaseConfig): Promise<EmulatorHealth> {
  try {
    const [auth, firestore] = await Promise.all([
      fetch(`${config.authUrl}/emulator/v1/projects/${config.projectId}/config`, {
        signal: AbortSignal.timeout(3000), cache: 'no-store',
      }),
      fetch(`http://${config.firestoreHost}:${config.firestorePort}/v1/projects/${config.projectId}/databases/${config.databaseId}/documents/__foundation_health__/probe`, {
        signal: AbortSignal.timeout(3000), cache: 'no-store',
      }),
    ])
    // Default-deny Firestore is healthy when its unauthenticated probe is denied.
    const authBody = await auth.json() as { signIn?: unknown }
    const databaseBody = await firestore.json() as { error?: { status?: string } }
    if (!auth.ok || !('signIn' in authBody) || firestore.status !== 403 || databaseBody.error?.status !== 'PERMISSION_DENIED') {
      throw new Error('Unexpected emulator response')
    }
    return { available: true, message: 'Local Auth and Firestore emulators are reachable. Dashboard remains synthetic.' }
  } catch {
    return { available: false, message: 'Local Firebase is unavailable or returned unexpected responses. Run npm run emulators from the repository root, then retry. No cloud fallback is enabled; the synthetic dashboard still works.' }
  }
}
