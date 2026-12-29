import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Wallet, Menu, X, BookOpen } from 'lucide-react'
import circlefundlogo from '../../assets/circle.png'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const reduceMotion = useReducedMotion()

  const links = [
    { label: 'Home', href: '#home' },
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Features', href: '#features' },
    { label: 'About', href: '#about' },
  ]

  return (
    <motion.header
      initial={reduceMotion ? false : { y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{
        duration: 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 text-black backdrop-blur-xl"
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6">

        {/* Brand Logo */}
        <Link
          to="/"
          aria-label="Circle Funding home"
          className="flex shrink-0 items-center gap-2"
          onClick={() => setMenuOpen(false)}
        >
          <motion.img
            src={circlefundlogo}
            alt=""
            className="size-16 object-contain lg:size-18"
            whileHover={
              reduceMotion ? undefined : { scale: 1.1, rotate: 5 }
            }
            transition={{ duration: 0.3 }}
          />

          <span className="flex flex-col text-xl font-extrabold leading-[0.95] tracking-tight lg:text-2xl">
            <span className="text-black">Circle</span>
            <span className="text-blue-600">Funding</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-5 lg:flex xl:gap-8">
          {links.map((link, index) => (
            <motion.a
              key={link.label}
              href={link.href}
              initial={
                reduceMotion ? false : { opacity: 0, y: -15 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: index * 0.1,
                duration: 0.4,
              }}
              className="
                group relative inline-flex items-center
                whitespace-nowrap py-3 text-sm font-semibold
                text-slate-700 transition-colors duration-300
                hover:text-blue-600 focus-visible:text-blue-600
              "
            >
              {link.label}

              {/* Animated Hover Dot */}
              <span
                aria-hidden="true"
                className="
                  pointer-events-none absolute
                  -bottom-1 left-1/2 h-2 w-2
                  -translate-x-1/2 scale-0 rounded-full
                  bg-blue-600 opacity-0 transition-all
                  duration-300 group-hover:scale-100
                  group-hover:opacity-100
                  group-focus-visible:scale-100
                  group-focus-visible:opacity-100
                  motion-reduce:transition-none
                "
              />
            </motion.a>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 lg:flex">

          {/* Documentation */}
          <motion.div
            whileHover={reduceMotion ? undefined : { y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          >
            <Link
              to="/docs"
              className="
                inline-flex items-center justify-center gap-2
                rounded-full border border-blue-200 bg-white
                px-5 py-3 text-sm font-semibold text-blue-700
                transition-colors hover:border-blue-400
                hover:bg-blue-50
              "
            >
              <BookOpen size={18} />
              Docs
            </Link>
          </motion.div>

          {/* Connect Wallet */}
          <motion.button
            type="button"
            whileHover={
              reduceMotion ? undefined : { scale: 1.05, y: -2 }
            }
            whileTap={
              reduceMotion ? undefined : { scale: 0.96 }
            }
            className="
              inline-flex items-center gap-2 rounded-full
              bg-blue-600 px-6 py-3 text-sm font-semibold
              text-white shadow-lg shadow-blue-600/20
              transition-colors hover:bg-blue-700
            "
          >
            <Wallet size={18} />
            Connect Wallet
          </motion.button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
          className="
            rounded-xl border border-slate-200
            bg-slate-100 p-3 text-black lg:hidden
          "
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={
              reduceMotion ? false : { height: 0, opacity: 0 }
            }
            animate={{ height: 'auto', opacity: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { height: 0, opacity: 0 }
            }
            transition={{ duration: 0.3 }}
            className="overflow-hidden border-t border-slate-200 bg-white lg:hidden"
          >
            <div className="space-y-3 px-6 py-5">
              {links.map((link, index) => (
                <motion.a
                  key={link.label}
                  href={link.href}
                  initial={
                    reduceMotion ? false : { x: -15, opacity: 0 }
                  }
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.07 }}
                  onClick={() => setMenuOpen(false)}
                  className="
                    block rounded-xl px-4 py-3 font-medium
                    text-slate-700 transition-colors
                    hover:bg-blue-50 hover:text-blue-600
                  "
                >
                  {link.label}
                </motion.a>
              ))}

              {/* Mobile Documentation */}
              <Link
                to="/docs"
                onClick={() => setMenuOpen(false)}
                className="
                  flex items-center gap-3 rounded-xl
                  px-4 py-3 font-semibold text-blue-700
                  transition-colors hover:bg-blue-50
                "
              >
                <BookOpen size={20} />
                Documentation
              </Link>

              {/* Mobile Connect Wallet */}
              <button
                type="button"
                className="
                  mt-2 flex w-full items-center justify-center
                  gap-2 rounded-full bg-blue-600 px-6 py-3
                  font-semibold text-white transition-colors
                  hover:bg-blue-700
                "
              >
                <Wallet size={18} />
                Connect Wallet
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}

export default Navbar
