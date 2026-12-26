import { Routes, Route } from 'react-router-dom'
import LandingPage from './src/pages/LandingPage'
import DashboardPage from './src/pages/DashboardPage'
import CirclesPage from './src/pages/CirclesPage'
import ContributionsPage from './src/pages/ContributionsPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/dashboard"
        element={<DashboardPage />}
      />

      <Route
        path="/dashboard/circles"
        element={<CirclesPage />}
      />

      <Route
        path="/dashboard/contributions"
        element={<ContributionsPage />}
      />
    </Routes>
  )
}

export default App