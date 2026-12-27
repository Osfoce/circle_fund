import { Link } from 'react-router-dom'
import {
  Target,
  Wallet,
  CircleDollarSign,
  Trophy,
  Users,
  ArrowUpRight,
  UserPlus,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

const circles = [
  {
    id: 1,
    name: 'Community Business',
    category: 'Business',
    raised: 6500,
    goal: 10000,
    members: 24,
  },
  {
    id: 2,
    name: 'Education Fund',
    category: 'Education',
    raised: 4800,
    goal: 6000,
    members: 18,
  },
  {
    id: 3,
    name: 'Creative Project',
    category: 'Creative',
    raised: 4200,
    goal: 5000,
    members: 16,
  },
]

function GoalsPage() {
  const totalRaised = circles.reduce(
    (total, circle) => total + circle.raised,
    0,
  )

  const totalGoal = circles.reduce(
    (total, circle) => total + circle.goal,
    0,
  )

  const totalRemaining = Math.max(
    totalGoal - totalRaised,
    0,
  )

  const completedGoals = circles.filter(
    (circle) => circle.raised >= circle.goal,
  ).length

  return (
    <DashboardLayout>
      <section className="space-y-6">

        {/* Page header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 p-6 text-white shadow-lg shadow-blue-600/15 md:p-8">

          {/* Decorative circles */}
          <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full border-[24px] border-white/10" />

          <div className="pointer-events-none absolute -bottom-20 right-12 size-40 rounded-full border-[18px] border-white/10" />

          <div className="relative z-10">

            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <Target size={26} />
            </div>

            <h1 className="text-3xl font-bold md:text-4xl">
              Reach Your Goal
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-100 md:text-base">
              Track your funding goals, monitor circle progress,
              and celebrate milestones with your community.
            </p>

          </div>
        </div>

        {/* Goal statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {/* Total raised */}
          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">

            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <Wallet size={24} className="text-blue-600" />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Total Raised
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              ${totalRaised.toLocaleString()}
            </p>

          </div>

          {/* Total goal */}
          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">

            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <Target size={24} className="text-blue-600" />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Total Goal
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              ${totalGoal.toLocaleString()}
            </p>

          </div>

          {/* Remaining */}
          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">

            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <CircleDollarSign
                size={24}
                className="text-blue-600"
              />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Remaining
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              ${totalRemaining.toLocaleString()}
            </p>

          </div>

          {/* Completed goals */}
          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">

            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <Trophy size={24} className="text-blue-600" />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Goals Reached
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              {completedGoals}
              <span className="text-lg text-slate-400">
                {' '}/ {circles.length}
              </span>
            </p>

          </div>

        </div>

        {/* Circle goals */}
        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8">

          <div className="mb-6">

            <h2 className="text-2xl font-bold text-blue-900">
              Circle Funding Goals
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Monitor the funding progress of each circle.
            </p>

          </div>

          <div className="grid gap-6 lg:grid-cols-2">

            {circles.map((circle) => {
              const progress = Math.round(
                (circle.raised / circle.goal) * 100,
              )

              const remaining = Math.max(
                circle.goal - circle.raised,
                0,
              )

              const goalReached =
                circle.raised >= circle.goal

              return (
                <div
                  key={circle.id}
                  className="rounded-2xl border border-blue-100 bg-blue-50/30 p-5 transition-shadow hover:shadow-md"
                >

                  {/* Circle information */}
                  <div className="flex items-start justify-between gap-3">

                    <div>

                      <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                        {circle.category}
                      </span>

                      <h3 className="mt-3 text-xl font-bold text-blue-900">
                        {circle.name}
                      </h3>

                      <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                        <Users size={16} />
                        {circle.members} members
                      </div>

                    </div>

                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      {goalReached ? 'Goal Reached' : 'In Progress'}
                    </span>

                  </div>

                  {/* Circular progress */}
                  <div className="flex flex-col items-center gap-4 py-6">

                    <div
                      className="flex size-44 items-center justify-center rounded-full"
                      style={{
                        background: `conic-gradient(
                          #2563eb ${Math.min(progress, 100)}%,
                          #dbeafe 0
                        )`,
                      }}
                    >

                      <div className="flex size-36 flex-col items-center justify-center rounded-full bg-white">

                        <span className="text-4xl font-bold text-blue-600">
                          {progress}%
                        </span>

                        <span className="mt-1 text-sm text-slate-500">
                          Funded
                        </span>

                      </div>

                    </div>

                  </div>

                  {/* Funding information */}
                  <div className="space-y-3 rounded-xl bg-white p-4">

                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-slate-500">
                        Amount Raised
                      </span>

                      <span className="font-bold text-blue-600">
                        ${circle.raised.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-slate-500">
                        Funding Goal
                      </span>

                      <span className="font-semibold text-blue-900">
                        ${circle.goal.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3 border-t border-blue-100 pt-3 text-sm">
                      <span className="text-slate-500">
                        Remaining
                      </span>

                      <span className="font-semibold text-blue-600">
                        ${remaining.toLocaleString()}
                      </span>
                    </div>

                  </div>

                  {/* Action buttons */}
                  <div className="mt-5 flex flex-wrap gap-3">

                    <Link
                      to={`/dashboard/circles/${circle.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                      View Circle
                      <ArrowUpRight size={18} />
                    </Link>

                    <Link
                      to={`/dashboard/invite?circleId=${circle.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
                    >
                      <UserPlus size={18} />
                      Invite
                    </Link>

                  </div>

                </div>
              )
            })}

          </div>

        </div>

        {/* Milestone section */}
        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">

          <div className="flex items-start gap-4">

            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
              <Trophy size={24} className="text-blue-600" />
            </div>

            <div>

              <h2 className="text-xl font-bold text-blue-900">
                Funding Milestones
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your circles have completed{' '}
                <span className="font-semibold text-blue-600">
                  {completedGoals} of {circles.length}
                </span>{' '}
                funding goals.
              </p>

            </div>

          </div>

        </div>

      </section>
    </DashboardLayout>
  )
}

export default GoalsPage