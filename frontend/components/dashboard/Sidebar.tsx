import { Link, NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  UserPlus,
  PlusCircle,
  ArrowLeftRight,
  Activity,
  Settings,
  ArrowLeft,
  Target,
} from 'lucide-react'

import circlefundlogo from '../../assets/circle.png'

const navigation = [
  {
    label: 'Overview',
    icon: LayoutDashboard,
    path: '/dashboard',
  },
  {
    label: 'My Circles',
    icon: Users,
    path: '/dashboard/circles',
  },
  {
    label: 'Create Circle',
    icon: PlusCircle,
    path: '/dashboard/circles/create',
  },
  {
    label: 'Invite Members',
    icon: UserPlus,
    path: '/dashboard/invite',
  },
  {
    label: 'Reach Goal',
    icon: Target,
    path: '/dashboard/goals',
  },
  {
    label: 'Contributions',
    icon: ArrowLeftRight,
    path: '/dashboard/contributions',
  },
  {
    label: 'Activity',
    icon: Activity,
    path: '/dashboard/activity',
  },
  {
    label: 'Settings',
    icon: Settings,
    path: '/dashboard/settings',
  },
]

function Sidebar() {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-blue-100 bg-white">

      {/* Brand */}
      <Link
        to="/"
        className="flex items-center gap-2 border-b border-blue-100 px-6 py-5"
      >
        <img
          src={circlefundlogo}
          alt="Circle Funding logo"
          className="size-14 object-contain"
        />

        <span className="flex flex-col text-xl font-extrabold leading-[0.95] tracking-tight">
          <span className="text-blue-900">Circle</span>
          <span className="text-blue-600">Funding</span>
        </span>
      </Link>

      {/* Navigation */}
      <div className="flex-1 px-4 py-8">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
          Workspace
        </p>

        <nav className="space-y-2">
          {navigation.map(({ label, icon: Icon, path }) => (
            <NavLink
              key={label}
              to={path}
              end
              className={({ isActive }) => `
                flex items-center gap-3 rounded-xl px-4 py-3
                text-sm font-semibold transition-all duration-200
                ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600'
                }
              `}
            >
              <Icon size={20} strokeWidth={1.8} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Back to Home */}
      <div className="border-t border-blue-100 p-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>
      </div>

    </aside>
  )
}

export default Sidebar