import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  CirclePlus,
  Users,
  Wallet,
  Target,
} from 'lucide-react'

const stages = [
  {
    title: 'Create Circle',
    icon: CirclePlus,
    position: 'left-1/2 top-[8%]',
    path: '/dashboard/circles/create',
  },
  {
    title: 'Invite Members',
    icon: Users,
    position: 'left-[88%] top-1/2',
    path: '/dashboard/invite',
  },
  {
    title: 'Contribute',
    icon: Wallet,
    position: 'left-1/2 top-[92%]',
    path: '/dashboard/contributions',
  },
  {
    title: 'Reach Goal',
    icon: Target,
    position: 'left-[12%] top-1/2',
    path: '/dashboard/goals',
  },
]

function CircleDiagram() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[480px]">

      {/* Background glow */}
      <div className="pointer-events-none absolute inset-[15%] rounded-full bg-blue-100 blur-3xl" />

      {/* Animated outer ring */}
      <motion.div
        animate={reduceMotion ? {} : { rotate: 360 }}
        transition={{
          duration: 40,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="pointer-events-none absolute inset-[12%] rounded-full border-2 border-dashed border-blue-300"
      />

      {/* Inner ring */}
      <div className="pointer-events-none absolute inset-[22%] rounded-full border border-blue-200" />

      {/* Central CircleFund */}
      <Link
        to="/dashboard"
        className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-blue-200 bg-[#080d38] shadow-xl shadow-blue-200 transition-transform hover:scale-105 sm:h-36 sm:w-36"
      >
        <span className="text-lg font-bold text-white sm:text-xl">
          CircleFund
        </span>
      </Link>

      {/* Clickable navigation circles */}
      {stages.map((stage) => {
        const Icon = stage.icon

        return (
          <div
            key={stage.title}
            className={`absolute ${stage.position} -translate-x-1/2 -translate-y-1/2`}
          >
            <Link
              to={stage.path}
              className="group flex flex-col items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
            >
              <motion.div
                whileHover={reduceMotion ? {} : { scale: 1.15 }}
                whileTap={reduceMotion ? {} : { scale: 0.95 }}
                className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-blue-200 bg-white text-[#1763C6] shadow-lg shadow-blue-100 transition-colors duration-300 group-hover:border-blue-300 group-hover:bg-[#1763C6] group-hover:text-white sm:h-16 sm:w-16"
              >
                <Icon size={26} />
              </motion.div>

              <span className="whitespace-nowrap text-xs font-semibold text-[#080d38] transition-colors group-hover:text-[#1763C6] sm:text-sm">
                {stage.title}
              </span>
            </Link>
          </div>
        )
      })}
    </div>
  )
}

export default CircleDiagram
