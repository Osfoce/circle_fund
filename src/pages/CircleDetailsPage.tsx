import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Users,
  Target,
  Wallet,
  UserPlus,
  CircleDollarSign,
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

function CircleDetailsPage() {
  const { id } = useParams()

  const circle = circles.find((item) => item.id === Number(id))

  if (!circle) {
    return (
      <DashboardLayout>
        <div className="rounded-3xl border border-blue-100 bg-white p-8">
          <h2 className="text-2xl font-bold text-blue-900">
            Circle not found
          </h2>

          <Link
            to="/dashboard/circles"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-blue-600"
          >
            <ArrowLeft size={18} />
            Back to My Circles
          </Link>
        </div>
      </DashboardLayout>
    )
  }

  const progress = Math.round(
    (circle.raised / circle.goal) * 100,
  )

  const remaining = Math.max(
    circle.goal - circle.raised,
    0,
  )

  return (
    <DashboardLayout>
      <section className="space-y-6">

        {/* Back button */}
        <Link
          to="/dashboard/circles"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-800"
        >
          <ArrowLeft size={18} />
          Back to My Circles
        </Link>

        {/* Circle header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-blue-600 to-blue-500 p-6 text-white shadow-lg shadow-blue-600/15 md:p-8">

          {/* Decorative circles */}
          <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full border-[25px] border-white/10" />

          <div className="pointer-events-none absolute -bottom-24 right-16 size-48 rounded-full border-[20px] border-white/10" />

          <div className="relative z-10">

            <span className="inline-flex rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-sm font-medium text-white">
              {circle.category}
            </span>

            <h1 className="mt-5 text-3xl font-bold md:text-4xl">
              {circle.name}
            </h1>

            <div className="mt-3 flex items-center gap-2 text-blue-100">
              <Users size={18} />
              {circle.members} members
            </div>

            <Link
              to={`/dashboard/invite?circleId=${circle.id}`}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-blue-600 transition-all hover:bg-blue-50 hover:shadow-md"
            >
              <UserPlus size={18} />
              Invite Members
            </Link>

          </div>
        </div>

        {/* Funding overview */}
        <div className="grid gap-5 md:grid-cols-3">

          {/* Amount raised */}
          <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition-all hover:shadow-md">

            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <Wallet className="text-blue-600" size={24} />
            </div>

            <p className="mt-4 text-sm font-medium text-slate-500">
              Amount Raised
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              ${circle.raised.toLocaleString()}
            </p>

          </div>

          {/* Funding goal */}
          <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition-all hover:shadow-md">

            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <Target className="text-blue-600" size={24} />
            </div>

            <p className="mt-4 text-sm font-medium text-slate-500">
              Funding Goal
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              ${circle.goal.toLocaleString()}
            </p>

          </div>

          {/* Remaining */}
          <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition-all hover:shadow-md">

            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <CircleDollarSign
                className="text-blue-600"
                size={24}
              />
            </div>

            <p className="mt-4 text-sm font-medium text-slate-500">
              Remaining
            </p>

            <p className="mt-1 text-3xl font-bold text-blue-600">
              ${remaining.toLocaleString()}
            </p>

          </div>

        </div>

        {/* Circular funding progress */}
        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8">

          <h2 className="text-xl font-bold text-blue-900">
            Funding Progress
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Track how close your circle is to reaching its goal.
          </p>

          <div className="flex flex-col items-center gap-5 py-8">

            {/* Progress circle */}
            <div
              className="flex size-48 items-center justify-center rounded-full shadow-lg shadow-blue-100"
              style={{
                background: `conic-gradient(
                  #2563eb ${Math.min(progress, 100)}%,
                  #dbeafe 0
                )`,
              }}
            >

              <div className="flex size-40 flex-col items-center justify-center rounded-full bg-white">

                <span className="text-5xl font-bold text-blue-600">
                  {progress}%
                </span>

                <span className="mt-1 text-sm font-medium text-slate-500">
                  Funded
                </span>

              </div>

            </div>

            <p className="text-center text-sm text-slate-500">
              <span className="font-semibold text-blue-600">
                ${circle.raised.toLocaleString()}
              </span>

              {' '}raised of{' '}

              <span className="font-semibold text-blue-600">
                ${circle.goal.toLocaleString()}
              </span>

              {' '}goal
            </p>

          </div>

        </div>

      </section>
    </DashboardLayout>
  )
}

export default CircleDetailsPage