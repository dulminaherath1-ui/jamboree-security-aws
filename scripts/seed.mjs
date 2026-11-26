import { demoCheckpoints } from '../apps/web/src/features/checkpoints/checkpoints.mock.ts'

// No Admin SDK or application-default credentials. Destinations cannot be
// overridden with an environment variable or command-line project argument.
const project = 'demo-jamboree-security'
const event = 'jamboree-2027-demo'
const authBase = 'http://127.0.0.1:9099'
const firestoreBase = `http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents`
if (process.argv.length !== 2) throw new Error('Seed accepts no project or host arguments.')
for (const [key, expected] of Object.entries({
  GCLOUD_PROJECT: project,
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
})) {
  if (process.env[key] && process.env[key] !== expected) throw new Error(`Refusing unexpected ${key}.`)
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(5000) })
  const body = await response.json()
  if (!response.ok) throw new Error(`Local seed failed (${response.status}): ${body.error?.message ?? 'unexpected response'}`)
  return body
}

function value(data) {
  if (typeof data === 'string') return { stringValue: data }
  if (typeof data === 'boolean') return { booleanValue: data }
  if (typeof data === 'number') return { integerValue: String(data) }
  if (Array.isArray(data)) return { arrayValue: { values: data.map(value) } }
  return { mapValue: { fields: fields(data) } }
}
function fields(data) { return Object.fromEntries(Object.entries(data).map(([key, item]) => [key, value(item)])) }
async function put(path, data) {
  await request(`${firestoreBase}/${path}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: fields(data) }),
  })
}

export const syntheticPassword = 'Synthetic-Only-2027!'
export const syntheticAccounts = ['admin', 'hq', 'leader', 'rover', 'disabled', 'unassigned']

export async function seed() {
  await request(`${authBase}/emulator/v1/projects/${project}/config`)
  // Confirm Firestore is listening before creating accounts.
  await request(`${firestoreBase}/events?pageSize=1`, { headers: { Authorization: 'Bearer owner' } })
  const users = {}
  for (const name of syntheticAccounts) {
    const credentials = { email: `${name}@example.test`, password: syntheticPassword, returnSecureToken: true }
    const signup = await fetch(`${authBase}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-local-key`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials), signal: AbortSignal.timeout(5000),
    })
    const created = await signup.json()
    if (!signup.ok && created.error?.message !== 'EMAIL_EXISTS') throw new Error('Unable to create synthetic Auth account.')
    const user = signup.ok ? created : await request(`${authBase}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-local-key`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
    })
    users[name] = user.localId
    if (name !== 'unassigned') {
      await put(`events/${event}/memberships/${user.localId}`, {
        role: name === 'disabled' ? 'rover' : name === 'admin' ? 'administrator' : name === 'hq' ? 'hq-operator' : name === 'leader' ? 'checkpoint-leader' : 'rover',
        enabled: name !== 'disabled', privateContactsRead: false,
        ...(name === 'rover' ? { roverId: 'demo-rover-001' } : {}),
        ...(name === 'leader' ? { checkpointIds: ['CP-01'] } : {}),
      })
    }
  }
  await put(`events/${event}`, {
    name: 'Synthetic Jamboree 2027', startDate: '2027-01-17', endDate: '2027-01-23',
    timezone: 'Asia/Colombo', status: 'planning', synthetic: true,
  })
  await put(`events/${event}/rovers/demo-rover-001`, {
    displayName: 'Synthetic Rover 001', displayCode: 'DEMO-001', team: 'Demo team',
    operationalStatus: 'active', accountUid: users.rover,
  })
  for (const checkpoint of demoCheckpoints) await put(`events/${event}/checkpoints/${checkpoint.id}`, { ...checkpoint, synthetic: true })
  return users
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  await seed()
  console.log('Seeded local-only synthetic event, 16 checkpoints, one Rover and six test accounts. All client database access remains denied.')
}
