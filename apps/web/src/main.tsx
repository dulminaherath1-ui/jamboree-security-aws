import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import LocalBackendStatus from './features/development/LocalBackendStatus'
import { initializeLocalFirebase } from './infrastructure/firebase/client'
import { checkLocalEmulators } from './infrastructure/firebase/health'

const firebase = initializeLocalFirebase(import.meta.env)
const check = () => checkLocalEmulators(firebase.config)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocalBackendStatus check={check} />
    <App />
  </StrictMode>,
)
