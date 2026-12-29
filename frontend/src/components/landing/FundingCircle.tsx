
import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { UserRound, Users } from 'lucide-react'

const FUNDING_GOAL = 10000
const FUNDING_STEP = 25
const FUNDING_INTERVAL = 100

const rings = [
  {
    radius: 48,
    duration: 55,
    reverse: false,
    angles: [15, 85, 155, 225, 295],
    size: 48,
  },
  {
    radius: 73,
    duration: 75,
    reverse: true,
    angles: [0, 45, 90, 135, 180, 225, 270, 315],
    size: 44,
  },
  {
    radius: 96,
    duration: 95,
    reverse: false,
    angles: [20, 65, 110, 155, 200, 245, 290, 335],
    size: 40,
  },
]

function FundingCircle() {
  const reduceMotion = useReducedMotion()
  const [funding, setFunding] = useState(0)

  useEffect(() => {
    if (reduceMotion) {
      setFunding(FUNDING_GOAL)
      return
    }

    const timer = window.setInterval(() => {
      setFunding((current) => {
        if (current >= FUNDING_GOAL) {
          return 0
        }

        return Math.min(current + FUNDING_STEP, FUNDING_GOAL)
      })
    }, FUNDING_INTERVAL)

    return () => window.clearInterval(timer)
  }, [reduceMotion])

  const progress = (funding / FUNDING_GOAL) * 100

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[540px]">
      {/* Ambient blue glow */}
      <div
        aria-hidden="true"
        className="absolute inset-[15%] rounded-full bg-blue-400/20 blur-[80px]"
      />

      {/* Concentric circles */}
      {rings.map((ring, index) => (
        <div
          key={ring.radius}
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-300/60"
          style={{
            width: `${ring.radius}%`,
            height: `${ring.radius}%`,
            background:
              index === 0
                ? 'rgba(37, 99, 235, 0.08)'
                : 'rgba(37, 99, 235, 0.025)',
          }}
        />
      ))}

      {/* Rotating community avatars */}
      {rings.map((ring, ringIndex) => (
        <motion.div
          key={ring.radius}
          aria-hidden="true"
          className="absolute inset-0"
          animate={{
            rotate: reduceMotion ? 0 : ring.reverse ? -360 : 360,
          }}
          transition={{
            duration: ring.duration,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          {ring.angles.map((angle, index) => {
            const radians = (angle * Math.PI) / 180
            const radius = ring.radius / 2

            const x = 50 + radius * Math.cos(radians)
            const y = 50 + radius * Math.sin(radians)
            const highlighted = (index + ringIndex) % 3 === 0

            return (
              <div
                key={angle}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                }}
              >
                <motion.div
                  animate={{
                    rotate: reduceMotion ? 0 : ring.reverse ? 360 : -360,
                  }}
                  transition={{
                    duration: ring.duration,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="flex items-center justify-center rounded-full border-2 border-white shadow-md shadow-blue-200/60"
                  style={{
                    width: `clamp(26px, 4vw, ${ring.size}px)`,
                    height: `clamp(26px, 4vw, ${ring.size}px)`,
                    background: highlighted
                      ? 'linear-gradient(135deg, #2563eb, #1d4ed8)'
                      : '#ffffff',
                    color: highlighted ? '#ffffff' : '#2563eb',
                  }}
                >
                  <UserRound
                    className="h-[55%] w-[55%]"
                    strokeWidth={1.8}
                  />
                </motion.div>
              </div>
            )
          })}
        </motion.div>
      ))}

      {/* Centre funding pool */}
      <div className="absolute left-1/2 top-1/2 flex aspect-square w-[34%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-blue-500 via-blue-600 to-blue-800 text-center text-white shadow-[0_0_45px_rgba(37,99,235,0.3)]">
        <Users
          className="mb-1 h-5 w-5 sm:mb-2 sm:h-8 sm:w-8"
          strokeWidth={1.7}
        />

        <span className="text-[10px] font-medium text-blue-100 sm:text-sm">
          Community
        </span>

        <span className="mt-1 text-lg font-extrabold tabular-nums sm:text-3xl">
          ${funding.toLocaleString('en-US')}
        </span>

        <div className="mt-2 h-1.5 w-[65%] overflow-hidden rounded-full bg-white/25 sm:mt-3">
          <motion.div
            className="h-full rounded-full bg-white"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.1, ease: 'linear' }}
          />
        </div>

        <span className="mt-1 text-[9px] text-blue-100 sm:text-xs">
          {Math.floor(progress)}% funded
        </span>
      </div>

      {/* Demo label */}
      <p className="absolute -bottom-8 left-0 w-full text-center text-xs text-slate-500">
        Live funding simulation · $10,000 goal
      </p>
    </div>
  )
}

export default FundingCircle
