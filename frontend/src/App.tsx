import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './store/auth.js'
import Layout from './components/Layout.js'
import Login from './pages/Login.js'
import Setup from './pages/Setup.js'
import DailyCheckin from './pages/DailyCheckin.js'
import NorthStar from './pages/NorthStar.js'
import NonNegotiables from './pages/NonNegotiables.js'
import Settings from './pages/Settings.js'
import Priorities from './pages/Priorities.js'
import Goals from './pages/Goals.js'
import Books from './pages/Books.js'
import Insights from './pages/Insights.js'
import Distractions from './pages/Distractions.js'

function ComingSoon({ name }: { name: string }) {
  return (
    <div className="card max-w-md">
      <h2 className="text-xl font-semibold mb-2">{name}</h2>
      <p className="text-gray-500 dark:text-gray-400">Coming in a future phase.</p>
    </div>
  )
}

function PrivateRoute() {
  const { isLoggedIn } = useAuth()
  if (!isLoggedIn) return <Navigate to="/login" replace />
  return <Outlet />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/setup" element={<Setup />} />

        <Route element={<PrivateRoute />}>
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/checkin" replace />} />
            <Route path="checkin" element={<DailyCheckin />} />
            <Route path="north-star" element={<NorthStar />} />
            <Route path="goals" element={<Goals />} />
            <Route path="priorities" element={<Priorities />} />
            <Route path="non-negotiables" element={<NonNegotiables />} />
            <Route path="books" element={<Books />} />
            <Route path="insights" element={<Insights />} />
            <Route path="distractions" element={<Distractions />} />
            <Route path="delegation" element={<ComingSoon name="Delegation" />} />
            <Route path="energy" element={<ComingSoon name="Energy Windows" />} />
            <Route path="team" element={<ComingSoon name="Team Sharing" />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
