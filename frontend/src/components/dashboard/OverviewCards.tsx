import {
  Wallet,
  Users,
  CircleDollarSign,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'

const metrics = [
  {
    title: 'Active Circles',
    value: '04',
    description: 'Participating circles',
    icon: Users,
  },
  {
    title: 'Total Raised',
    value: '$18,750',
    description: 'Community funding',
    icon: CircleDollarSign,
  },
  {
    title: 'Funding Progress',
    value: '78%',
    description: 'Average goal progress',
    icon: TrendingUp,
  },
]

function OverviewCards() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="grid gap-5 xl:grid-cols-[1.1fr_1.9fr]">

      {/* Featured Contribution Card */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="
          relative isolate overflow-hidden rounded-3xl
          bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900
          p-7 text-white shadow-lg shadow-blue-600/15
        "
      >
        {/* Decorative Circles */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute -right-16 -top-16
            size-48 rounded-full border-[24px] border-white/10
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute -bottom-24 -right-10
            size-56 rounded-full border-[28px] border-white/5
          "
        />

        <div className="relative z-10 flex h-full flex-col">

          <div className="flex items-center justify-between gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl border border-white/20 bg-white/15">
              <Wallet size={23} strokeWidth={1.8} />
            </div>

            <ArrowUpRight
              size={22}
              className="text-blue-200"
            />
          </div>

          <p className="mt-7 text-sm font-medium text-blue-100">
            Total Contributed
          </p>

          <h2 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
            $2,450
          </h2>

          <div className="mt-5 flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-200" />

            <p className="text-sm text-blue-100">
              Across all your circles
            </p>
          </div>

        </div>
      </motion.div>

      {/* Community Metrics */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="
          rounded-3xl border border-slate-200
          bg-white p-6 shadow-sm sm:p-7
        "
      >
        <div className="mb-6 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            Community Overview
          </h2>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Summary
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-3 sm:gap-0">

          {metrics.map(({ title, value, description, icon: Icon }, index) => (
            <div
              key={title}
              className={`
                flex flex-col
                ${
                  index > 0
                    ? 'border-t border-slate-100 pt-5 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0'
                    : ''
                }
                ${index < metrics.length - 1 ? 'sm:pr-5' : ''}
              `}
            >
              <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon size={20} strokeWidth={1.8} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                {title}
              </p>

              <h3 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {value}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {description}
              </p>

              {title === 'Funding Progress' && (
                <div
                  role="progressbar"
                  aria-label="Average funding progress"
                  aria-valuenow={78}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-4 h-2 overflow-hidden rounded-full bg-blue-100"
                >
                  <motion.div
                    initial={reduceMotion ? false : { width: 0 }}
                    animate={{ width: '78%' }}
                    transition={{ duration: 1, delay: 0.3 }}
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-700"
                  />
                </div>
              )}
            </div>
          ))}

        </div>
      </motion.div>

    </section>
  )
}

export default OverviewCards
