import { useEffect, useState } from 'react'
import type { EmulatorHealth } from '../../infrastructure/firebase/health'
import './local-backend-status.css'

interface Props {
  check: () => Promise<EmulatorHealth>
}

// The UI receives a plain health service; it never imports or calls the SDK.
export default function LocalBackendStatus({ check }: Props) {
  const [health, setHealth] = useState<EmulatorHealth>()
  const [checking, setChecking] = useState(true)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    void check().then((result) => {
      if (active) { setHealth(result); setChecking(false) }
    })
    return () => { active = false }
  }, [check, attempt])
  return (
    <aside className="local-backend-status" aria-label="Local development backend">
      <p role="status">{checking ? 'Checking local Firebase emulators…' : health?.message}</p>
      <button type="button" disabled={checking} onClick={() => {
        setChecking(true)
        setAttempt((value) => value + 1)
      }}>Check connection</button>
    </aside>
  )
}
