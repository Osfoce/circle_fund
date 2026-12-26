import { Users, ArrowUpRight, Plus } from 'lucide-react'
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
    <section>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            My Circles
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Track your community funding goals.
          </p>
        </div>

        <button
          type="button"
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
        >
          <Plus size={18} />
          Create Circle
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {circles.map((circle, index) => {
          const progress = Math.round(
            (circle.raised / circle.goal) * 100,
          )

          return (
            <motion.article
              key={circle.id}
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {circle.category}
                </span>

                <ArrowUpRight size={20} className="text-slate-400" />
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                {circle.name}
              </h3>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">Amount raised</p>
                  <p className="text-2xl font-bold text-blue-600">
                    ${circle.raised.toLocaleString()}
                  </p>
                </div>

                <p className="text-sm text-slate-500">
                  of ${circle.goal.toLocaleString()}
                </p>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-blue-100">
                <motion.div
                  initial={reduceMotion ? false : { width: 0 }}
                  animate={{ width: `${Math.min(progress, 100)}%` }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                  className="h-full rounded-full bg-blue-600"
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="font-semibold text-blue-600">
                  {progress}% funded
                </span>

                <span className="flex items-center gap-2 text-slate-500">
                  <Users size={16} />
                  {circle.members} members
                </span>
              </div>
            </motion.article>
          )
        })}
      </div>
    </section>
  )
}

export default CircleList