
import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  PlayCircle,
  UserRound,
  Users,
} from 'lucide-react'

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

function FlowBackground() {
  const reduceMotion = useReducedMotion()
  const [hovered, setHovered] = useState(false)
  const [pointer, setPointer] = useState({ x: 50, y: 50 })

  const nodes = [
    [0, 20], [13, 8], [25, 27], [38, 12],
    [52, 25], [67, 8], [81, 23], [95, 10],
    [8, 58], [22, 43], [37, 65], [51, 47],
    [66, 66], [80, 48], [96, 65], [2, 91],
    [17, 79], [32, 94], [48, 80], [63, 94],
    [78, 78], [91, 94],
  ]

  const connections = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [4, 5], [5, 6], [6, 7],
    [0, 8], [1, 9], [2, 9], [2, 10],
    [3, 11], [4, 11], [4, 12], [5, 12],
    [6, 13], [7, 14], [8, 9], [8, 15],
    [9, 10], [9, 11], [10, 11], [10, 16],
    [10, 17], [11, 12], [11, 18],
    [12, 13], [12, 18], [12, 19],
    [13, 14], [13, 20], [14, 21],
    [15, 16], [16, 17], [16, 18],
    [17, 18], [18, 19], [18, 20],
    [19, 20], [20, 21],
  ]

  function handlePointerMove(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()

    setPointer({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    })
  }

  return (
    <div
      aria-hidden="true"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handlePointerMove}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-white"
    >
      {/* Existing soft blue lighting */}
      <div className="absolute -right-32 top-1/4 h-[550px] w-[550px] rounded-full bg-blue-200/30 blur-[120px]" />

      <div className="absolute -bottom-40 -left-32 h-[450px] w-[450px] rounded-full bg-blue-100/40 blur-[100px]" />

      {/* Subtle mouse-following shine */}
      <motion.div
        className="absolute inset-0"
        animate={{
          background: hovered
            ? `radial-gradient(360px circle at ${pointer.x}% ${pointer.y}%, rgba(59,130,246,0.10), transparent 75%)`
            : 'radial-gradient(360px circle at 50% 50%, rgba(59,130,246,0), transparent 75%)',
        }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />

      {/* Animated network flow */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="network-glow">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Connecting lines */}
        {connections.map(([start, end], index) => (
          <motion.line
            key={`line-${index}`}
            x1={nodes[start][0]}
            y1={nodes[start][1]}
            x2={nodes[end][0]}
            y2={nodes[end][1]}
            stroke="#2563eb"
            strokeWidth="0.12"
            initial={{ opacity: 0.09 }}
            animate={
              reduceMotion
                ? { opacity: hovered ? 0.2 : 0.09 }
                : {
                    opacity: hovered
                      ? [0.14, 0.34, 0.14]
                      : [0.045, 0.15, 0.045],
                  }
            }
            transition={{
              duration: hovered ? 3 : 5 + (index % 5),
              repeat: reduceMotion ? 0 : Infinity,
              ease: 'easeInOut',
              delay: (index % 7) * 0.3,
            }}
          />
        ))}

        {/* Network nodes */}
        {nodes.map(([x, y], index) => (
          <g key={`node-${index}`}>
            <motion.circle
              cx={x}
              cy={y}
              r="0.8"
              fill="url(#network-glow)"
              animate={
                reduceMotion
                  ? { opacity: hovered ? 0.65 : 0.25 }
                  : {
                      opacity: hovered
                        ? [0.3, 0.85, 0.3]
                        : [0.08, 0.4, 0.08],
                    }
              }
              transition={{
                duration: 3 + (index % 4),
                repeat: reduceMotion ? 0 : Infinity,
                ease: 'easeInOut',
                delay: (index % 6) * 0.35,
              }}
            />

            <motion.circle
              cx={x}
              cy={y}
              r="0.2"
              fill="#2563eb"
              animate={
                reduceMotion
                  ? { opacity: hovered ? 0.8 : 0.35 }
                  : {
                      opacity: hovered
                        ? [0.5, 1, 0.5]
                        : [0.15, 0.55, 0.15],
                    }
              }
              transition={{
                duration: 2.5 + (index % 3),
                repeat: reduceMotion ? 0 : Infinity,
                ease: 'easeInOut',
                delay: (index % 5) * 0.3,
              }}
            />
          </g>
        ))}
      </svg>
    </div>
  )
}

function FundingCircle() {
  const reduceMotion = useReducedMotion()
  const [funding, setFunding] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFunding((current) => {
        if (current >= FUNDING_GOAL) {
          return 0
        }

        return Math.min(current + FUNDING_STEP, FUNDING_GOAL)
      })
    }, FUNDING_INTERVAL)

    return () => window.clearInterval(timer)
  }, [])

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
                  <UserRound className="h-[55%] w-[55%]" strokeWidth={1.8} />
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

function Hero() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="home"
      className="relative isolate flex min-h-[calc(100svh-88px)] w-full items-center overflow-hidden bg-white text-slate-950"
    >
      <FlowBackground />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:gap-8 lg:px-10">
        {/* Left content */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-xl"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            Community-powered funding
          </div>

          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
            Fund together.
            <span className="mt-2 block text-blue-600">
              Grow together.
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Circle Funding brings communities together to pool
            resources, support projects, and unlock new
            opportunities through decentralized funding.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <motion.a
              href="#features"
              whileHover={reduceMotion ? undefined : { y: -3 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              className="inline-flex items-center gap-3 rounded-full bg-blue-600 px-7 py-4 font-semibold text-white shadow-lg shadow-blue-600/25 transition-colors hover:bg-blue-700"
            >
              Explore features
              <ArrowRight size={19} />
            </motion.a>

            <motion.a
              href="#how-it-works"
              whileHover={reduceMotion ? undefined : { y: -3 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-7 py-4 font-semibold text-slate-900 transition-colors hover:bg-blue-50"
            >
              <PlayCircle size={20} className="text-blue-600" />
              How it works
            </motion.a>
          </div>
        </motion.div>

        {/* Right community circle */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="w-full px-4 pb-8 sm:px-8 lg:px-0"
        >
          <FundingCircle />
        </motion.div>
      </div>
    </section>
  )
}

export default Hero
