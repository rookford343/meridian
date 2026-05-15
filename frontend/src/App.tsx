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
import Team from './pages/Team.js'
import Delegation from './pages/Delegation.js'
import Energy from './pages/Energy.js'
import Shared from './pages/Shared.js'
import Review from './pages/Review.js'


function PrivateRoute() {
  const { isLoggedIn } = useAuth()
  if (!isLoggedIn) return <Navigate to="/login" replace />
  return <Outlet />
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/shared/:token" element={<Shared />} />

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
            <Route path="delegation" element={<Delegation />} />
            <Route path="energy" element={<Energy />} />
            <Route path="team" element={<Team />} />
            <Route path="review" element={<Review />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
