import { demoCheckpoints } from './features/checkpoints/checkpoints.mock'
import Dashboard from './features/dashboard/Dashboard'
import './App.css'

function App() {
  return (
    <>
      <title>Jamboree Security HQ</title>
      <Dashboard checkpoints={demoCheckpoints} />
    </>
  )
}

export default App
