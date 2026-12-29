import {
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Target,
  Activity,
} from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'

const activities = [
  {
    id: 1,
    title: 'Contribution received',
    circle: 'Community Business',
    amount: '+$250',
    date: 'Dec 25, 2026',
    icon: ArrowDownLeft,
    status: 'Completed',
  },
  {
    id: 2,
    title: 'Your contribution',
    circle: 'Education Fund',
    amount: '-$100',
    date: 'Dec 24, 2026',
    icon: ArrowUpRight,
    status: 'Completed',
  },
  {
    id: 3,
    title: 'New member joined',
    circle: 'Creative Project',
    amount: null,
    date: 'Dec 23, 2026',
    icon: Users,
    status: 'Joined',
  },
  {
    id: 4,
    title: 'Funding goal reached',
    circle: 'Community Business',
    amount: null,
    date: 'Dec 22, 2026',
    icon: Target,
    status: 'Achieved',
  },
]

function RecentActivity() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="overflow-hidden rounded-[28px] border border-[#DFE8F5] bg-white shadow-[0_8px_30px_rgba(30,64,175,0.04)]">

      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E8EEF7] px-6 py-6 sm:px-8">

        <div className="flex items-center gap-4">

          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAF2FF] text-[#2563EB]">
            <Activity size={23} strokeWidth={1.8} />
          </div>

          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#142B4A] sm:text-2xl">
              Recent Activity
            </h2>

            <p className="mt-1 text-sm text-[#71839C]">
              Latest updates across your circles.
            </p>
          </div>

        </div>

        <div className="hidden rounded-full border border-[#DFE8F5] bg-[#F5F9FF] px-3 py-1.5 text-xs font-semibold text-[#52719B] sm:block">
          Activity feed
        </div>

      </div>

      {/* Activity list */}
      <div className="px-4 py-3 sm:px-6">

        {activities.map(
          (
            {
              id,
              title,
              circle,
              amount,
              date,
              icon: Icon,
              status,
            },
            index,
          ) => (
            <motion.div
              key={id}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 12 }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.4,
                delay: index * 0.08,
              }}
              className="group relative flex items-start gap-4 rounded-2xl px-3 py-5 transition-all duration-300 hover:bg-[#F4F8FF] sm:items-center sm:px-4"
            >

              {/* Timeline icon */}
              <div className="relative flex shrink-0 items-center justify-center">

                <div className="flex size-12 items-center justify-center rounded-2xl border border-[#DCE8FC] bg-[#EAF2FF] text-[#2563EB] transition-transform duration-300 group-hover:scale-105">
                  <Icon size={22} strokeWidth={1.8} />
                </div>

              </div>

              {/* Activity information */}
              <div className="min-w-0 flex-1">

                <h3 className="text-[15px] font-semibold text-[#142B4A] sm:text-base">
                  {title}
                </h3>

                <p className="mt-1 text-sm text-[#71839C]">
                  {circle}
                </p>

                {/* Mobile date */}
                <p className="mt-1 text-xs text-[#8A9BB1] sm:hidden">
                  {date}
                </p>

              </div>

              {/* Transaction details */}
              <div className="flex shrink-0 flex-col items-end gap-1.5">

                {amount && (
                  <span
                    className={`text-base font-bold tabular-nums ${
                      amount.startsWith('+')
                        ? 'text-[#2563EB]'
                        : 'text-[#142B4A]'
                    }`}
                  >
                    {amount}
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE8FC] bg-[#EFF5FF] px-2.5 py-1 text-[11px] font-semibold text-[#3264A8]">

                  <span className="size-1.5 rounded-full bg-[#4C83D9]" />

                  {status}

                </span>

                <p className="hidden text-xs text-[#8A9BB1] sm:block">
                  {date}
                </p>

              </div>

              {/* Divider */}
              {index < activities.length - 1 && (
                <div className="absolute bottom-0 left-[76px] right-4 h-px bg-[#E8EEF7]" />
              )}

            </motion.div>
          ),
        )}

      </div>

    </section>
  )
}

export default RecentActivity
