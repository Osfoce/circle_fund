import { useState } from 'react'
import {
  Activity,
  ArrowDownLeft,
  Users,
  PlusCircle,
  Target,
  Search,
  Wallet,
  Clock,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

const activities = [
  {
    id: 1,
    title: 'Contribution received',
    description: 'A new contribution was made to Community Business.',
    circle: 'Community Business',
    amount: '+$250',
    type: 'Contribution',
    date: 'Dec 26, 2026',
    time: '10:30 AM',
    icon: ArrowDownLeft,
  },
  {
    id: 2,
    title: 'Member joined',
    description: 'A new member joined Education Fund.',
    circle: 'Education Fund',
    amount: '',
    type: 'Member',
    date: 'Dec 26, 2026',
    time: '9:15 AM',
    icon: Users,
  },
  {
    id: 3,
    title: 'Funding milestone reached',
    description: 'Creative Project reached 80% of its funding goal.',
    circle: 'Creative Project',
    amount: '',
    type: 'Milestone',
    date: 'Dec 25, 2026',
    time: '4:45 PM',
    icon: Target,
  },
  {
    id: 4,
    title: 'Circle created',
    description: 'A new funding circle was created.',
    circle: 'Community Business',
    amount: '',
    type: 'Circle',
    date: 'Dec 25, 2026',
    time: '2:20 PM',
    icon: PlusCircle,
  },
  {
    id: 5,
    title: 'Contribution received',
    description: 'A new contribution was made to Education Fund.',
    circle: 'Education Fund',
    amount: '+$500',
    type: 'Contribution',
    date: 'Dec 24, 2026',
    time: '11:00 AM',
    icon: ArrowDownLeft,
  },
]

const filters = [
  'All',
  'Contribution',
  'Member',
  'Milestone',
  'Circle',
]

function ActivityPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const filteredActivities = activities.filter((item) => {
    const matchesFilter =
      filter === 'All' || item.type === filter

    const matchesSearch =
      `${item.title} ${item.circle} ${item.description}`
        .toLowerCase()
        .includes(search.toLowerCase())

    return matchesFilter && matchesSearch
  })

  const contributionCount = activities.filter(
    (item) => item.type === 'Contribution',
  ).length

  const memberCount = activities.filter(
    (item) => item.type === 'Member',
  ).length

  return (
    <DashboardLayout>
      <section className="space-y-6">

        {/* Page header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 p-6 text-white shadow-lg shadow-blue-600/15 md:p-8">

          <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full border-[24px] border-white/10" />

          <div className="pointer-events-none absolute -bottom-20 right-12 size-40 rounded-full border-[18px] border-white/10" />

          <div className="relative z-10">
            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <Activity size={26} />
            </div>

            <h1 className="text-3xl font-bold md:text-4xl">
              Activity
            </h1>

            <p className="mt-2 max-w-lg text-sm text-blue-100 md:text-base">
              Track contributions, member updates, and funding
              milestones across your circles.
            </p>
          </div>
        </div>

        {/* Activity statistics */}
        <div className="grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50">
              <Activity className="text-blue-600" size={22} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Total Activities
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              {activities.length}
            </p>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50">
              <Wallet className="text-blue-600" size={22} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Contributions
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              {contributionCount}
            </p>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50">
              <Users className="text-blue-600" size={22} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Member Updates
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              {memberCount}
            </p>
          </div>

        </div>

        {/* Activity history */}
        <div className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm md:p-7">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <h2 className="text-xl font-bold text-blue-900">
                Recent Activity
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your circle activity history.
              </p>
            </div>

            {/* Search */}
            <div className="relative">
              <Search
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search activity..."
                className="w-full rounded-xl border border-blue-200 bg-blue-50/40 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

          </div>

          {/* Filter buttons */}
          <div className="mt-6 flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                aria-pressed={filter === item}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  filter === item
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Activity list */}
          <div className="mt-6 divide-y divide-blue-100">

            {filteredActivities.length === 0 ? (
              <div className="py-12 text-center">
                <Activity
                  size={36}
                  className="mx-auto text-blue-300"
                />

                <h3 className="mt-3 font-semibold text-blue-900">
                  No activity found
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Try another search or filter.
                </p>
              </div>
            ) : (
              filteredActivities.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-4 py-5"
                  >

                    {/* Activity icon */}
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue-100">
                      <Icon
                        size={22}
                        className="text-blue-600"
                      />
                    </div>

                    {/* Activity information */}
                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-blue-900">
                          {item.title}
                        </h3>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {item.type}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-slate-600">
                        {item.description}
                      </p>

                      <p className="mt-2 text-sm font-medium text-blue-600">
                        {item.circle}
                      </p>

                      <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                        <Clock size={14} />
                        {item.date} · {item.time}
                      </div>

                    </div>

                    {/* Contribution amount */}
                    {item.amount && (
                      <span className="shrink-0 text-sm font-bold text-blue-600 md:text-lg">
                        {item.amount}
                      </span>
                    )}

                  </div>
                )
              })
            )}

          </div>

        </div>

      </section>
    </DashboardLayout>
  )
}

export default ActivityPage