import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import {
  Users,
  Plus,
  Search,
  Wallet,
  Target,
  Layers,
  ArrowUpRight,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

const circles = [
  {
    id: 1,
    name: 'Community Business',
    description: 'Supporting local business growth together.',
    raised: 7500,
    goal: 10000,
    members: 24,
    status: 'Active',
  },
  {
    id: 2,
    name: 'Education Fund',
    description: 'Pooling resources for educational opportunities.',
    raised: 4200,
    goal: 6000,
    members: 18,
    status: 'Active',
  },
  {
    id: 3,
    name: 'Creative Project',
    description: 'Funding innovative creative initiatives.',
    raised: 2800,
    goal: 5000,
    members: 12,
    status: 'Active',
  },
]

const filters = ['All', 'Active', 'Completed']

function CirclesPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const reduceMotion = useReducedMotion()

  const filteredCircles = circles.filter((circle) => {
    const matchesSearch = circle.name
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' || circle.status === filter

    return matchesSearch && matchesFilter
  })

  const totalRaised = circles.reduce(
    (total, circle) => total + circle.raised,
    0,
  )

  const stats = [
    {
      label: 'Total Circles',
      value: circles.length,
      icon: Layers,
    },
    {
      label: 'Total Raised',
      value: `$${totalRaised.toLocaleString()}`,
      icon: Wallet,
    },
    {
      label: 'Active Circles',
      value: circles.filter((c) => c.status === 'Active').length,
      icon: Target,
    },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-8">

        {/* Page header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#142B4A]">
              My Circles
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage and track your funding circles.
            </p>
          </div>

          <Link
            to="/dashboard/circles/create"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1763C6] px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus size={19} />
            Create Circle
          </Link>
        </div>

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {label}
                </p>

                <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon size={20} />
                </div>
              </div>

              <p className="mt-3 text-3xl font-bold text-[#142B4A]">
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* Search and filters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                aria-pressed={filter === item}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                  filter === item
                    ? 'bg-blue-600 text-white'
                    : 'border border-blue-100 bg-white text-slate-600 hover:bg-blue-50'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white px-4 py-3">
            <Search size={18} className="text-slate-400" />

            <input
              type="search"
              placeholder="Search circles..."
              aria-label="Search circles"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-40 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Clickable circle cards */}
        <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
          {filteredCircles.map((circle, index) => {
            const progress = Math.min(
              (circle.raised / circle.goal) * 100,
              100,
            )

            return (
              <motion.article
                key={circle.id}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 12 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: index * 0.08,
                }}
                className="group overflow-hidden rounded-[24px] border border-[#DFE8F5] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-100"
              >
                <Link
                  to={`/dashboard/circles/${circle.id}`}
                  className="block h-full cursor-pointer rounded-[24px] p-6 focus-visible:outline-2 focus-visible:outline-blue-600"
                >

                  {/* Circle header */}
                  <div className="flex items-center justify-between">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                      <Users size={24} />
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {circle.status}
                    </span>
                  </div>

                  {/* Circle information */}
                  <h2 className="mt-5 text-xl font-bold text-[#142B4A] transition-colors group-hover:text-blue-600">
                    {circle.name}
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    {circle.description}
                  </p>

                  {/* Funding progress */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-500">
                        Funding progress
                      </span>

                      <span className="font-bold text-blue-600">
                        {Math.round(progress)}%
                      </span>
                    </div>

                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-blue-100">
                      <motion.div
                        initial={false}
                        animate={{ width: `${progress}%` }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.6,
                        }}
                        className="h-full rounded-full bg-blue-600"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm">
                      <span className="font-semibold text-[#142B4A]">
                        ${circle.raised.toLocaleString()} raised
                      </span>

                      <span className="text-slate-500">
                        ${circle.goal.toLocaleString()} goal
                      </span>
                    </div>
                  </div>

                  {/* Card footer */}
                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Users size={17} />
                      {circle.members} members
                    </div>

                    <span className="flex items-center gap-1 text-sm font-semibold text-blue-600">
                      View Circle
                      <ArrowUpRight
                        size={16}
                        className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                      />
                    </span>
                  </div>

                </Link>
              </motion.article>
            )
          })}
        </div>

        {/* Empty state */}
        {filteredCircles.length === 0 && (
          <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center">
            <p className="font-semibold text-[#142B4A]">
              No circles found
            </p>

            <p className="mt-2 text-slate-500">
              Try another search or filter.
            </p>
          </div>
        )}

      </div>
    </DashboardLayout>
  )
}

export default CirclesPage