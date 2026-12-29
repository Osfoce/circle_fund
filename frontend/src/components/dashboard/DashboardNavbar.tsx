import { useEffect, useState } from 'react'
import {
  Bell,
  Wallet,
  UserRound,
  Search,
  ChevronDown,
  LayoutDashboard,
} from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { logoutWallet, type WalletSession } from '../../lib/api'
import { clearWalletSession, connectFreighter, readWalletSession, restoreWalletSession } from '../../lib/wallet'

function DashboardNavbar() {
  const reduceMotion = useReducedMotion()
  const [session, setSession] = useState<WalletSession | null>(() => readWalletSession())
  const [walletError, setWalletError] = useState('')
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    let active = true
    void restoreWalletSession().then((restored) => {
      if (active) setSession(restored)
    })
    return () => { active = false }
  }, [])

  async function handleWalletClick() {
    setWalletError('')
    if (session) {
      try { await logoutWallet(session.token) } catch { /* local logout still clears the expired or unreachable session */ }
      clearWalletSession()
      setSession(null)
      return
    }
    setConnecting(true)
    try {
      setSession(await connectFreighter())
    } catch (error) {
      setWalletError(error instanceof Error ? error.message : 'Could not connect to Freighter.')
    } finally {
      setConnecting(false)
    }
  }

  return (
    <motion.header
      initial={reduceMotion ? false : { opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="sticky top-0 z-30 bg-slate-50/90 px-4 pt-4 backdrop-blur-xl sm:px-6 lg:px-8"
    >
      <div
        className="
          flex flex-wrap items-center justify-between gap-4
          rounded-2xl border border-blue-100
          bg-white px-4 py-3
          shadow-[0_4px_24px_rgba(37,99,235,0.06)]
          sm:px-5
        "
      >
        {/* Breadcrumb */}
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <LayoutDashboard size={19} />
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500">
              Workspace / Overview
            </p>

            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Dashboard
            </h1>
          </div>
        </div>

        {/* Search */}
        <div
          className="
            hidden max-w-xs flex-1 items-center gap-3
            rounded-full border border-slate-200
            bg-slate-50 px-4 py-2.5 xl:flex
          "
        >
          <Search size={17} className="text-slate-400" />

          <input
            type="search"
            placeholder="Search circles..."
            aria-label="Search circles"
            className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">

          {/* Wallet */}
          <motion.button
            type="button"
            onClick={() => void handleWalletClick()}
            whileHover={reduceMotion ? undefined : { y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            className="
              flex items-center gap-2 rounded-xl
              bg-blue-600 px-4 py-2.5
              text-sm font-semibold text-white
              shadow-md shadow-blue-600/20
              transition-colors hover:bg-blue-700
            "
          >
            <Wallet size={18} />
            <span className="hidden sm:inline">
              {connecting ? 'Connecting…' : session ? `${session.wallet.publicKey.slice(0, 5)}…${session.wallet.publicKey.slice(-5)} · Disconnect` : 'Connect Wallet'}
            </span>
          </motion.button>

          {/* Notifications */}
          <button
            type="button"
            aria-label="Notifications"
            className="
              relative flex size-11 items-center justify-center
              rounded-xl border border-slate-200
              text-slate-600 transition-colors
              hover:bg-blue-50 hover:text-blue-600
            "
          >
            <Bell size={20} />

            <span
              className="
                absolute right-2.5 top-2.5
                size-2 rounded-full bg-blue-600
                ring-2 ring-white
              "
            />
          </button>

          {/* Profile */}
          <div
            className="
              flex items-center gap-2
              rounded-xl border border-slate-200
              p-1.5
            "
          >
            <div className="flex size-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <UserRound size={20} />
            </div>

            <div className="hidden pr-2 md:block">
              <p className="text-xs font-semibold text-slate-900">
                My Account
              </p>

              <p className="text-[10px] text-slate-500">
                Guest
              </p>
            </div>

            <ChevronDown
              size={15}
              className="hidden text-slate-400 md:block"
            />
          </div>
        </div>
        {walletError && <p role="alert" className="w-full text-right text-xs text-red-600">{walletError}</p>}
      </div>
    </motion.header>
  )
}

export default DashboardNavbar
