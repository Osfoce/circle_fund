
import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Users,
  ShieldCheck,
  ChartNoAxesCombined,
  Wallet,
  Wifi,
} from 'lucide-react'

const features = [
  {
    number: '01',
    title: 'Fund together',
    description:
      'Bring people together around a common purpose. Pool contributions and make shared goals easier to achieve.',
    detail: 'Shared goals. Shared progress.',
    icon: Users,
    color: '#1763C6',
  },
  {
    number: '02',
    title: 'Transparent contributions',
    description:
      'Give members a clear view of the funding journey and how contributions bring the circle closer to its goal.',
    detail: 'Every contribution matters.',
    icon: ChartNoAxesCombined,
    color: '#2478D4',
  },
  {
    number: '03',
    title: 'Community powered',
    description:
      'Create a circle around your idea, invite your community, and give everyone a way to participate.',
    detail: 'Built around people.',
    icon: Wallet,
    color: '#1455A5',
  },
  {
    number: '04',
    title: 'Built with security in mind',
    description:
      'Designed around wallet-based participation and blockchain technology for a more transparent funding experience.',
    detail: 'Wallet-based participation.',
    icon: ShieldCheck,
    color: '#347FCB',
  },
]

const cardBackGradients = [
  'linear-gradient(135deg, #DCEBFC, #B8D4F4)',
  'linear-gradient(135deg, #EAF3FF, #C8DDF5)',
  'linear-gradient(135deg, #D2E5FA, #A9C9EC)',
]

function CardChip() {
  return (
    <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-md border border-yellow-200/70 bg-gradient-to-br from-[#FFE9A0] via-[#D7AD4E] to-[#A97822]">
      <div className="absolute inset-x-0 top-1/2 h-px bg-yellow-900/40" />
      <div className="absolute inset-y-0 left-1/3 w-px bg-yellow-900/40" />
      <div className="absolute inset-y-0 right-1/3 w-px bg-yellow-900/40" />
      <div className="absolute left-1/3 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-yellow-900/40" />
    </div>
  )
}

function Features() {
  const reduceMotion = useReducedMotion()

  const [cardOrder, setCardOrder] = useState([
    '01',
    '02',
    '03',
    '04',
  ])

  const moveToTop = (number: string) => {
    setCardOrder((current) => [
      number,
      ...current.filter((item) => item !== number),
    ])
  }

  return (
    <section
      id="features"
      className="relative overflow-hidden bg-transparent px-6 py-24 sm:py-28"
    >
      {/* Subtle blue atmosphere */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[450px] w-[700px] -translate-x-1/2 rounded-full bg-blue-200/15 blur-[110px]" />
        <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-blue-300/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-8">

        {/* LEFT: Text content */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -35 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
          className="max-w-xl text-left"
        >
          <span className="inline-flex rounded-full border border-blue-200/70 bg-blue-50/50 px-4 py-2 text-sm font-semibold text-blue-700">
            Why Circle Funding
          </span>

          <h2 className="mt-6 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-[54px] lg:leading-[1.12]">
            Everything starts with{' '}
            <span className="text-blue-600">community.</span>
          </h2>

          <p className="mt-6 max-w-lg text-base leading-8 text-slate-500 sm:text-lg">
            A simpler way to bring people together, pool resources,
            and turn shared goals into something meaningful.
          </p>

          <p className="mt-10 text-xs font-semibold tracking-[0.22em] text-slate-400">
            ONE COMMUNITY · MANY POSSIBILITIES
          </p>
        </motion.div>

        {/* RIGHT: Interactive ATM card deck */}
        <div className="w-full min-w-0">
          <div className="relative mx-auto h-[510px] w-full max-w-[650px] [perspective:1400px] sm:h-[570px]">

            {cardOrder.map((number, index) => {
              const feature = features.find(
                (item) => item.number === number,
              )!

              const Icon = feature.icon
              const isTop = index === 0

              return (
                <motion.button
                  key={feature.number}
                  type="button"
                  layout={!reduceMotion}
                  onClick={() => moveToTop(feature.number)}
                  initial={false}
                  animate={{
                    top: `${index * 49}px`,
                    left: `${index * 8}px`,
                    rotateZ: isTop ? -3 : index % 2 === 0 ? 3 : -2,
                    scale: 1 - index * 0.012,
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : {
                          type: 'spring',
                          stiffness: 100,
                          damping: 18,
                          mass: 0.9,
                        }
                  }
                  whileHover={
                    reduceMotion
                      ? undefined
                      : {
                          y: isTop ? -8 : -3,
                        }
                  }
                  whileTap={{ scale: 0.98 }}
                  style={{
                    zIndex: 10 - index,
                    transformStyle: 'preserve-3d',
                    background: isTop
                      ? `linear-gradient(135deg, ${feature.color}, #0B3472 90%)`
                      : cardBackGradients[index - 1],
                  }}
                  className={`absolute left-0 top-0 h-[300px] w-[calc(100%-16px)] overflow-hidden rounded-[24px] border text-left shadow-[0_25px_55px_rgba(15,65,130,0.20)] transition-shadow duration-300 hover:shadow-[0_30px_60px_rgba(15,65,130,0.28)] sm:h-[360px] ${
                    isTop
                      ? 'cursor-pointer border-white/30 text-white'
                      : 'cursor-pointer border-white/80 text-blue-950'
                  }`}
                  aria-label={`Bring ${feature.title} card to the top`}
                >
                  {/* Card decorative circles */}
                  <div
                    className={`pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[18px] ${
                      isTop ? 'border-white/[0.08]' : 'border-blue-700/[0.07]'
                    }`}
                  />

                  <div
                    className={`pointer-events-none absolute -right-5 -top-8 h-48 w-48 rounded-full border-[12px] ${
                      isTop ? 'border-white/[0.09]' : 'border-blue-700/[0.07]'
                    }`}
                  />

                  <div
                    className={`pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full border-[20px] ${
                      isTop ? 'border-white/[0.06]' : 'border-blue-700/[0.06]'
                    }`}
                  />

                  {/* Card shine */}
                  <div
                    className={`pointer-events-none absolute inset-0 ${
                      isTop
                        ? 'bg-gradient-to-br from-white/[0.16] via-transparent to-transparent'
                        : 'bg-gradient-to-br from-white/40 via-transparent to-blue-200/10'
                    }`}
                  />

                  {/* Card content */}
                  <div className="relative z-10 flex h-full flex-col p-6 sm:p-8">

                    {/* Branding */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold ${
                            isTop
                              ? 'border-white/80 text-white'
                              : 'border-blue-800/50 text-blue-900'
                          }`}
                        >
                          C
                        </div>

                        <span className="text-sm font-bold tracking-wide">
                          Circle Funding
                        </span>
                      </div>

                      <Wifi
                        size={25}
                        className={`shrink-0 rotate-90 ${
                          isTop ? 'text-white/70' : 'text-blue-800/60'
                        }`}
                      />
                    </div>

                    {/* Chip */}
                    <div className="mt-7 flex items-center justify-between gap-3">
                      <CardChip />

                      <span
                        className={`text-[10px] font-semibold tracking-[0.2em] ${
                          isTop ? 'text-white/60' : 'text-blue-800/60'
                        }`}
                      >
                        {feature.number} / 04
                      </span>
                    </div>

                    {/* Feature */}
                    <div className="mt-5 max-w-[430px]">
                      <span
                        className={`text-[9px] font-bold tracking-[0.23em] ${
                          isTop ? 'text-blue-100/70' : 'text-blue-800/60'
                        }`}
                      >
                        COMMUNITY / {feature.number}
                      </span>

                      <h3 className="mt-2 text-xl font-bold leading-tight sm:text-2xl">
                        {feature.title}
                      </h3>

                      <p
                        className={`mt-3 max-w-[390px] text-xs leading-6 sm:text-sm ${
                          isTop ? 'text-white/75' : 'text-blue-950/70'
                        }`}
                      >
                        {feature.description}
                      </p>
                    </div>

                    {/* Footer */}
                    <div
                      className={`mt-auto flex items-center justify-between gap-3 border-t pt-4 ${
                        isTop ? 'border-white/20' : 'border-blue-800/20'
                      }`}
                    >
                      <span
                        className={`text-[9px] font-semibold tracking-[0.2em] ${
                          isTop ? 'text-white/65' : 'text-blue-800/60'
                        }`}
                      >
                        CIRCLE FUNDING
                      </span>

                      <Icon
                        size={22}
                        className={
                          isTop ? 'text-white/85' : 'text-blue-800/65'
                        }
                        strokeWidth={1.6}
                      />
                    </div>
                  </div>

                  {/* Edge */}
                  <div
                    className={`pointer-events-none absolute inset-0 rounded-[24px] border ${
                      isTop ? 'border-white/10' : 'border-white/50'
                    }`}
                  />
                </motion.button>
              )
            })}
          </div>

          {/* Interaction hint */}
          <p className="mt-2 text-center text-sm font-medium text-slate-500">
            Click any card to bring it to the front.
          </p>
        </div>
      </div>
    </section>
  )
}

export default Features
