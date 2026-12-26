
import { useRef } from 'react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react'
import {
  ArrowUpRight,
  CheckCircle2,
  Users,
  Target,
} from 'lucide-react'

import createCircleImage from '../../assets/images/circlefund-create-circle.png'
import inviteCommunityImage from '../../assets/images/circlefund-invite-community.png'
import goalReachedImage from '../../assets/images/circlefund-goal-reached.png'

const steps = [
  {
    number: '01',
    title: 'Create your circle',
    description:
      'Turn your idea into a shared goal. Set your funding target, explain what you are raising for, and create your circle in minutes.',
    image: createCircleImage,
    alt: 'Create a Circle funding form on a laptop',
    icon: Target,
    points: ['Set your funding goal', 'Give your circle a purpose'],
  },
  {
    number: '02',
    title: 'Invite your community',
    description:
      'Bring your people together. Invite friends, family, and supporters to join your circle and contribute towards the same goal.',
    image: inviteCommunityImage,
    alt: 'Community members connected around a plus symbol',
    icon: Users,
    points: ['Share your circle', 'Grow your community'],
  },
  {
    number: '03',
    title: 'Reach your shared goal',
    description:
      'Watch contributions come together. Follow your progress and celebrate what your community can achieve together.',
    image: goalReachedImage,
    alt: 'Completed funding goal with blue coins and checkmark',
    icon: CheckCircle2,
    points: ['Track contributions', 'Celebrate your progress'],
  },
]

function StepCard({
  step,
  index,
  reduceMotion,
}: {
  step: (typeof steps)[number]
  index: number
  reduceMotion: boolean
}) {
  const cardRef = useRef<HTMLDivElement>(null)

  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'start start'],
  })

  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    [1, 0.96]
  )

  const Icon = step.icon

  return (
    <div
      ref={cardRef}
      className="sticky top-24 flex min-h-[80vh] items-start justify-center pb-10"
      style={{ zIndex: index + 1 }}
    >
      <motion.div
        style={reduceMotion ? undefined : { scale }}
        className="grid w-full max-w-6xl items-center gap-8 overflow-hidden rounded-[2rem] border border-blue-100/80 bg-white p-6 shadow-[0_20px_70px_rgba(37,99,235,0.10)] sm:p-10 lg:min-h-[540px] lg:grid-cols-2 lg:gap-12 lg:p-12"
      >
        {/* Illustration */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="relative flex items-center justify-center"
        >
          <div className="absolute inset-12 rounded-full bg-blue-100/60 blur-3xl" />

          <motion.img
            src={step.image}
            alt={step.alt}
            loading="lazy"
            animate={
              reduceMotion ? undefined : { y: [0, -7, 0] }
            }
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: index * 0.5,
            }}
            className="relative z-10 mx-auto w-full max-w-[460px] object-contain"
          />
        </motion.div>

        {/* Text */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: 25 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="max-w-xl"
        >
          <div className="flex items-center gap-4">
            <span className="text-sm font-bold tracking-[0.2em] text-blue-600">
              STEP {step.number}
            </span>

            <span className="h-px w-12 bg-blue-200" />

            <Icon className="h-5 w-5 text-blue-600" />
          </div>

          <h3 className="mt-6 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            {step.title}
          </h3>

          <p className="mt-5 text-base leading-8 text-slate-500 sm:text-lg">
            {step.description}
          </p>

          <div className="mt-8 space-y-4">
            {step.points.map((point) => (
              <div key={point} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                </span>

                <span className="text-sm font-medium text-slate-700">
                  {point}
                </span>
              </div>
            ))}
          </div>

          <motion.div
            whileHover={reduceMotion ? undefined : { x: 5 }}
            className="mt-9 inline-flex items-center gap-2 text-sm font-semibold text-blue-600"
          >
            Made for moving forward
            <ArrowUpRight className="h-4 w-4" />
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  )
}

function HowItWorks() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="how-it-works"
      className="relative bg-white px-6 py-24 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="mx-auto mb-16 max-w-2xl text-center"
        >
          <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600">
            Simple by design
          </span>

          <h2 className="mt-6 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            How Circle Funding{' '}
            <span className="text-blue-600">works</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-base leading-8 text-slate-500 sm:text-lg">
            Get started in three simple steps and turn your shared
            vision into reality.
          </p>
        </motion.div>

        {/* Stacked scroll cards */}
        <div className="relative">
          {steps.map((step, index) => (
            <StepCard
              key={step.number}
              step={step}
              index={index}
              reduceMotion={Boolean(reduceMotion)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
