import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Wallet,
  CalendarDays,
  CheckCircle2,
  Search,
  ReceiptText,
  ArrowUpRight,
  CircleDollarSign,
  Clock,
  Filter,
  TrendingUp,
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

  const completedContributions = contributions.filter(
    (item) => item.status === 'Completed',
  )

  const total = completedContributions.reduce(
    (sum, item) => sum + item.amount,
    0,
  )

  const completed = completedContributions.length

  const pending = contributions.filter(
    (item) => item.status === 'Pending',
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
      label: 'Completed',
      value: completed,
      icon: CheckCircle2,
    },
    {
      label: 'Pending',
      value: pending,
      icon: Clock,
    },
    {
      label: 'Transactions',
      value: contributions.length,
      icon: ReceiptText,
    },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-8">

        {/* Page Header */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
            <Wallet size={16} />
            Funding Workspace
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#142B4A] sm:text-4xl">
            Contributions
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Monitor your funding activity and track contributions
            across your circles.
          </p>
        </motion.div>

        {/* Contribution Summary */}
        <div className="grid gap-5 xl:grid-cols-2">

          {/* Main Blue Card */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1763C6] via-[#2478D4] to-[#1455A5] p-6 text-white shadow-lg shadow-blue-600/15 sm:p-8"
          >
            {/* Decorative Circles */}
            <div className="pointer-events-none absolute -right-12 -top-16 size-48 rounded-full border-[30px] border-white/10" />

            <div className="pointer-events-none absolute -bottom-24 right-4 size-52 rounded-full border-[24px] border-white/10" />

            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                  <Wallet size={25} strokeWidth={1.8} />
                </div>

                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  Overview
                </span>
              </div>

              <p className="mt-7 text-sm font-medium text-blue-100">
                Total Contributed
              </p>

              <h2 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
                ${total.toLocaleString()}
              </h2>

              <div className="mt-6 flex items-center gap-2 text-sm text-blue-100">
                <TrendingUp size={17} />
                Across your funding circles
              </div>
            </div>
          </motion.div>

          {/* Statistics */}
          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            {stats.map(({ label, value, icon: Icon }, index) => (
              <motion.div
                key={label}
                initial={
                  reduceMotion ? false : { opacity: 0, x: 15 }
                }
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.35,
                  delay: index * 0.08,
                }}
                className="flex items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                    <Icon size={23} strokeWidth={1.8} />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {label}
                    </p>

                    <p className="mt-1 text-2xl font-bold text-[#142B4A]">
                      {value}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Contribution History */}
        <section className="overflow-hidden rounded-[26px] border border-blue-100 bg-white shadow-sm">

          {/* Section Header */}
          <div className="border-b border-blue-100 p-5 sm:p-6">

            <div className="flex items-center gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <ReceiptText size={24} strokeWidth={1.8} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#142B4A]">
                  Contribution History
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  View and manage your transaction records.
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-blue-100 bg-[#F7FAFF] px-4 py-3 focus-within:border-blue-500">
              <Search size={20} className="text-blue-500" />

              <input
                type="search"
                placeholder="Search by circle name..."
                aria-label="Search contributions"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full bg-transparent text-sm text-[#142B4A] outline-none placeholder:text-slate-400"
              />
            </div>

            {/* Filters */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Filter
                size={16}
                className="mr-1 text-slate-400"
              />

              {filters.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={filter === item}
                  onClick={() => setFilter(item)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                    filter === item
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'border border-blue-100 bg-white text-slate-600 hover:bg-blue-50 hover:text-blue-600'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Transaction List */}
          <div className="divide-y divide-blue-50">

            {filtered.map((item, index) => (
              <motion.div
                key={item.id}
                initial={
                  reduceMotion ? false : { opacity: 0, y: 10 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: index * 0.05,
                }}
                className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                {/* Circle Information */}
                <div className="flex items-center gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 text-blue-600">
                    <ArrowUpRight size={22} strokeWidth={2} />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#142B4A]">
                      {item.circle}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{item.id}</span>

                      <span>•</span>

                      <CalendarDays size={13} />

                      <span>{item.date}</span>
                    </div>
                  </div>
                </div>

                {/* Amount and Status */}
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <p className="text-xl font-bold text-[#142B4A]">
                    ${item.amount.toLocaleString()}
                  </p>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      item.status === 'Completed'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {item.status === 'Completed' ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <Clock size={14} />
                    )}

                    {item.status}
                  </span>
                </div>
              </motion.div>
            ))}

            {/* Empty State */}
            {filtered.length === 0 && (
              <div className="flex flex-col items-center px-6 py-14 text-center">

                <div className="flex size-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <CircleDollarSign size={30} />
                </div>

                <h3 className="mt-4 text-lg font-bold text-[#142B4A]">
                  No contributions found
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Try another search or change your filter.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setFilter('All')
                  }}
                  className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-blue-100 bg-[#F7FAFF] px-6 py-4">
            <p className="text-sm text-slate-500">
              Showing {filtered.length} of {contributions.length} transactions
            </p>
          </div>
        </section>

      </div>
    </DashboardLayout>
  )
}

export default ContributionsPage
