
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, Wallet, ArrowUp } from 'lucide-react'
import circlefundlogo from '../../assets/images/circle.png'

const links = [
  { label: 'Home', href: '#home' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'About', href: '#about' },
]

function Footer() {
  const reduceMotion = useReducedMotion()

  return (
    <footer className="relative overflow-hidden bg-transparent px-6 pb-8 pt-16">
      <div className="mx-auto max-w-7xl">

        {/* Main footer */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative overflow-hidden rounded-[32px] border border-blue-200/70 bg-gradient-to-br from-[#1763C6] via-[#1455A5] to-[#0B3472] p-8 text-white shadow-[0_20px_60px_rgba(23,99,198,0.18)] sm:p-12 lg:p-14"
        >
          {/* Decorative circles */}
          <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border-[30px] border-white/[0.05]" />
          <div className="pointer-events-none absolute -right-8 -top-12 h-56 w-56 rounded-full border-[18px] border-white/[0.07]" />

          <div className="relative z-10 grid gap-12 lg:grid-cols-[1.5fr_1fr_1fr]">

            {/* Brand */}
            <div>
              <a
                href="#home"
                className="inline-flex items-center gap-3"
              >
                <img
                  src={circlefundlogo}
                  alt="Circle Funding"
                  className="h-12 w-12 object-contain"
                />

                <span className="text-xl font-bold tracking-tight">
                  Circle Funding
                </span>
              </a>

              <p className="mt-5 max-w-sm text-sm leading-7 text-blue-100">
                Bringing communities together to pool resources,
                support projects, and achieve shared goals.
              </p>

              <p className="mt-5 font-semibold text-white">
                Fund together. Grow together.
              </p>
            </div>

            {/* Navigation */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-blue-100">
                Navigation
              </h3>

              <div className="mt-5 flex flex-col gap-4">
                {links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="w-fit text-sm text-blue-100 transition-colors hover:text-white"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>

            {/* Get started */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-blue-100">
                Get started
              </h3>

              <p className="mt-5 text-sm leading-7 text-blue-100">
                Discover how Circle Funding brings your
                community closer to its next goal.
              </p>

              <motion.a
                href="#how-it-works"
                whileHover={reduceMotion ? undefined : { y: -3 }}
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                className="mt-5 inline-flex items-center justify-between gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50"
              >
                Explore Circle Funding
                <ArrowUpRight size={18} />
              </motion.a>
            </div>

          </div>
        </motion.div>

        {/* Bottom bar */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-blue-200/60 pt-6 sm:flex-row">

          <p className="text-center text-sm text-slate-500 sm:text-left">
            © {new Date().getFullYear()} Circle Funding.
            All rights reserved.
          </p>

          <a
            href="#home"
            className="inline-flex items-center justify-between gap-2 rounded-full border border-blue-200 bg-blue-50/50 px-4 py-2 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100"
          >
            Back to top
            <ArrowUp size={16} />
          </a>

        </div>
      </div>
    </footer>
  )
}

export default Footer
