import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { parseLocalFirebaseConfig } from './src/infrastructure/firebase/config.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  parseLocalFirebaseConfig(loadEnv(mode, import.meta.dirname, 'VITE_'))
  return { plugins: [react()], server: { host: '127.0.0.1', port: 5173, strictPort: true } }
})
