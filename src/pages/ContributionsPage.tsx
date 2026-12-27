import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  Wallet,
  CalendarDays,
  ArrowUpRight,
  Search,
  ReceiptText,
  CheckCircle2,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

const contributions = [
  {
    id: 'CF-001',
    circle: 'Community Business',
    amount: 250,
    date: 'Dec 25, 2026',
    status: 'Completed',
  },
  {
    id: 'CF-002',
    circle: 'Education Fund',
    amount: 100,
    date: 'Dec 24, 2026',
    status: 'Completed',
  },
  {
    id: 'CF-003',
    circle: 'Creative Project',
    amount: 150,
    date: 'Dec 20, 2026',
    status: 'Completed',
  },
  {
    id: 'CF-004',
    circle: 'Community Business',
    amount: 200,
    date: 'Dec 18, 2026',
    status: 'Completed',
  },
]

const filters = ['All', 'Completed', 'Pending']

function ContributionsPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const reduceMotion = useReducedMotion()

  const total = contributions.reduce(
    (sum, item) => sum + item.amount,
    0,
  )

  const completed = contributions.filter(
    (item) => item.status === 'Completed',
  ).length

  const filtered = contributions.filter((item) => {
    const matchesSearch = item.circle
      .toLowerCase()
      .includes(search.trim().toLowerCase())

    const matchesFilter =
      filter === 'All' || item.status === filter

    return matchesSearch && matchesFilter
  })

  const stats = [
    {
      label: 'Total contributed',
      value: `$${total.toLocaleString()}`,
      icon: Wallet,
    },
    {
      label: 'December contributions',
      value: `$${total.toLocaleString()}`,
      icon: CalendarDays,
    },
    {
      label: 'Completed transactions',
      value: completed,
      icon: CheckCircle2,
    },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Page header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#142B4A]">
            Contributions
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track your contributions across all your circles.
          </p>
        </div>

        {/* Summary cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon }, index) => (
            <motion.div
              key={label}
              initial={
                reduceMotion ? false : { opacity: 0, y: 12 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.08 }}
              className="rounded-2xl border border-[#DFE8F5] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-500">
                  {label}
                </p>

                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon size={21} strokeWidth={1.8} />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold tracking-tight text-[#142B4A]">
                {value}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Contribution history */}
        <section className="overflow-hidden rounded-[24px] border border-[#DFE8F5] bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ReceiptText size={22} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#142B4A]">
                  Contribution History
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Your latest contribution records.
                </p>
              </div>
            </div>

            {/* Search and filters */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {filters.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilter(item)}
                    aria-pressed={filter === item}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      filter === item
                        ? 'bg-blue-600 text-white'
                        : 'border border-blue-100 bg-white text-slate-600 hover:bg-blue-50'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 focus-within:border-blue-500">
                <Search size={18} className="text-slate-400" />

                <input
                  type="search"
                  aria-label="Search contributions"
                  placeholder="Search circles..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-36 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Transaction rows */}
          <div className="divide-y divide-slate-100">
            {filtered.map((item, index) => (
              <motion.div
                key={item.id}
                initial={
                  reduceMotion ? false : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: index * 0.05,
                }}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-blue-50/40"
              >
                <div className="flex items-center gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                    <ArrowUpRight size={22} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#142B4A]">
                      {item.circle}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {item.id} · {item.date}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-[#142B4A]">
                    ${item.amount.toLocaleString()}
                  </span>

                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {item.status}
                  </span>
                </div>
              </motion.div>
            ))}

            {filtered.length === 0 && (
              <div className="px-6 py-12 text-center">
                <p className="font-semibold text-[#142B4A]">
                  No contributions found
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Try a different search or filter.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}

export default ContributionsPage