
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import FundingCircle from './FundingCircle'

function About() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="about"
      className="relative overflow-hidden bg-transparent px-6 py-24 sm:py-28"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2 lg:gap-12">

        {/* Left content */}
 <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9 }}
          className="w-full px-4 pb-8 sm:px-8 lg:px-0"
        >
          <FundingCircle />
        </motion.div>

        

        {/* Right animated funding circle */}
       <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
          className="max-w-xl"
        >
          <span className="inline-flex rounded-full border border-blue-200 bg-blue-50/50 px-4 py-2 text-sm font-semibold text-blue-700">
            About Circle Funding
          </span>

          <h2 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl">
            Bigger goals start with{' '}
            <span className="text-blue-600">
              shared resources.
            </span>
          </h2>

          <p className="mt-6 text-base leading-8 text-slate-600 sm:text-lg">
            Circle Funding brings communities together to
            contribute toward a common goal. Create a circle,
            invite people you trust, and build funding momentum
            together.
          </p>

          <p className="mt-4 text-base leading-8 text-slate-600 sm:text-lg">
            Built around wallet-based participation, Circle
            Funding makes the journey from an idea to a funded
            goal more collaborative and transparent.
          </p>

          <motion.a
            href="#how-it-works"
            whileHover={reduceMotion ? undefined : { y: -3 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="mt-8 inline-flex items-center justify-between gap-3 rounded-full bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-700"
          >
            Explore how it works
            <ArrowUpRight size={19} />
          </motion.a>
        </motion.div>

      </div>
    </section>
  )
}

export default About
