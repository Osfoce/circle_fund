import {
  Users,
  ArrowUpRight,
  Plus,
  Target,
  Wallet,
  CircleDollarSign,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'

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

function CircleList() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="w-full">

      {/* Section Header */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">

        <div>
          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-[#1763C6]">
              <Users size={23} />
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#080d38]">
              My Circles
            </h2>

          </div>

          <p className="mt-2 text-sm text-slate-500">
            Manage your circles and track funding progress.
          </p>
        </div>

        {/* Create Circle Button */}
        <Link
          to="/dashboard/circles/create"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1763C6] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition-all hover:-translate-y-0.5 hover:bg-[#1455A5] hover:shadow-lg"
        >
          <Plus size={19} />
          Create Circle
        </Link>

      </div>

      {/* Circle Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">

        {circles.map((circle, index) => {
          const progress = Math.round(
            (circle.raised / circle.goal) * 100,
          )

          return (
            <motion.article
              key={circle.id}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 20 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: index * 0.1,
              }}
              whileHover={
                reduceMotion ? {} : { y: -5 }
              }
              className="group overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm transition-shadow hover:shadow-xl hover:shadow-blue-100"
            >

              <Link
                to={`/dashboard/circles/${circle.id}`}
                className="block h-full rounded-3xl p-6 focus-visible:outline-2 focus-visible:outline-blue-600"
              >

                {/* Card Header */}
                <div className="flex items-center justify-between">

                  <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1763C6]">
                    {circle.category}
                  </span>

                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-[#1763C6] transition-all group-hover:bg-[#1763C6] group-hover:text-white">
                    <ArrowUpRight size={18} />
                  </div>

                </div>

                {/* Circle Name */}
                <h3 className="mt-5 text-xl font-bold tracking-tight text-[#080d38]">
                  {circle.name}
                </h3>

                {/* Members */}
                <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                  <Users size={16} />
                  {circle.members} members
                </div>

                {/* Funding Amount */}
                <div className="mt-6 rounded-2xl bg-[#F1F7FF] p-4">

                  <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                    <Wallet size={17} />
                    Amount raised
                  </div>

                  <p className="mt-2 text-3xl font-bold tracking-tight text-[#1763C6]">
                    ${circle.raised.toLocaleString()}
                  </p>

                  <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                    <Target size={16} />
                    Goal: ${circle.goal.toLocaleString()}
                  </div>

                </div>

                {/* Funding Progress */}
                <div className="mt-5">

                  <div className="mb-2 flex items-center justify-between">

                    <span className="text-sm font-medium text-slate-600">
                      Funding progress
                    </span>

                    <span className="text-sm font-bold text-[#1763C6]">
                      {progress}%
                    </span>

                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-blue-100">

                    <motion.div
                      initial={
                        reduceMotion
                          ? false
                          : { width: 0 }
                      }
                      animate={{
                        width: `${Math.min(progress, 100)}%`,
                      }}
                      transition={{
                        duration: 0.9,
                        delay: 0.2,
                      }}
                      className="h-full rounded-full bg-gradient-to-r from-[#1763C6] to-[#54A5FF]"
                    />

                  </div>

                </div>

                {/* Card Footer */}
                <div className="mt-5 flex items-center justify-between border-t border-blue-100 pt-4">

                  <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <CircleDollarSign size={16} />
                    Active circle
                  </span>

                  <span className="flex items-center gap-1 text-sm font-semibold text-[#1763C6]">
                    View circle
                    <ArrowUpRight size={15} />
                  </span>

                </div>

              </Link>

            </motion.article>
          )
        })}

      </div>

    </section>
  )
}

export default CircleList