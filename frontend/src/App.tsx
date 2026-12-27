import { Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import DashboardPage from './pages/DashboardPage'
import CirclesPage from './pages/CirclesPage'
import ContributionsPage from './pages/ContributionsPage'
import CircleDetailsPage from './pages/CircleDetailsPage'
import InvitePage from './pages/InvitePage'
import CreateCirclePage from './pages/CreateCirclePage'
import ActivityPage from './pages/ActivityPage'
import SettingsPage from './pages/SettingsPage'
import GoalsPage from './pages/GoalsPage'
import DocsPage from './pages/DocsPage'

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


      <Route
        path="/dashboard/circles/:id"
        element={<CircleDetailsPage />}
      />


      <Route
        path="/dashboard/invite"
        element={<InvitePage />}
      />


      <Route
        path="/dashboard/circles/create"
        element={<CreateCirclePage />}
      />


<Route
  path="/dashboard/activity"
  element={<ActivityPage />}
/>


<Route
  path="/dashboard/settings"
  element={<SettingsPage />}
/>



<Route
  path="/dashboard/goals"
  element={<GoalsPage />}
/>


<Route 
path="/docs" 
element={<DocsPage />} 
/>

    </Routes>
  )
}

export default App