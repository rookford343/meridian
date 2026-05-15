import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Compass, Sun, Target, Flag, Heart, Book,
  Lightbulb, Zap, Users, Battery, Share2, Settings, LogOut, ClipboardList,
} from 'lucide-react'
import { useAuth } from '../store/auth.js'
import { api } from '../api/client.js'

const navItems = [
  { to: '/north-star', icon: Compass, label: 'North Star' },
  { to: '/checkin', icon: Sun, label: 'Morning Brief' },
  { to: '/goals', icon: Target, label: 'Goals' },
  { to: '/priorities', icon: Flag, label: 'Priorities' },
  { to: '/non-negotiables', icon: Heart, label: 'Non-Negotiables' },
  { to: '/books', icon: Book, label: 'Books' },
  { to: '/insights', icon: Lightbulb, label: 'Insights' },
  { to: '/distractions', icon: Zap, label: 'Distractions' },
  { to: '/delegation', icon: Users, label: 'Delegation' },
  { to: '/energy', icon: Battery, label: 'Energy' },
  { to: '/team', icon: Share2, label: 'Team' },
  { to: '/review', icon: ClipboardList, label: 'Quarterly Review' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Layout() {
  const auth = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    api.auth.logout().catch(() => null)
    auth.logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col bg-gray-900 dark:bg-[#141720] border-r border-gray-800">
        {/* Logo */}
        <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-800">
          <Compass size={20} className="text-indigo-400" />
          <span className="text-white font-bold text-lg tracking-tight">Meridian</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                isActive
                  ? 'nav-link-active flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium'
                  : 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors'
              }
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-2 py-3 border-t border-gray-800">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100 transition-colors"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-[#181b22] p-6">
        {import.meta.env.VITE_DEMO_MODE === 'true' && (
          <div className="mb-6 px-4 py-2.5 rounded-lg bg-indigo-50 dark:bg-[#1a1e32] border border-indigo-200 dark:border-indigo-800 text-sm text-indigo-700 dark:text-indigo-300 flex items-center justify-between">
            <span><strong>Demo</strong> — exploring Alex Morgan's workspace. Changes reset on refresh.</span>
            <a
              href="https://github.com/rookford343/meridian"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-500 underline text-xs ml-4 flex-shrink-0"
            >
              Deploy your own →
            </a>
          </div>
        )}
        <Outlet />
      </main>
    </div>
  )
}
