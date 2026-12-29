import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  Users,
  UserPlus,
  Link2,
  Copy,
  Check,
  ShieldCheck,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

function InvitePage() {
  const [searchParams] = useSearchParams()
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const reduceMotion = useReducedMotion()

  const circleId = searchParams.get('circleId') || '1'

  const inviteLink =
    `${window.location.origin}/dashboard/circles/${encodeURIComponent(circleId)}`

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
      setError('')

      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setError('Could not copy the link. Please copy it manually.')
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">

        <Link
          to={`/dashboard/circles/${encodeURIComponent(circleId)}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={18} />
          Back to Circle
        </Link>

        {/* Page header */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1763C6] to-[#080d38] p-8 text-white"
        >
          <div className="absolute -right-12 -top-12 size-48 rounded-full border-[25px] border-white/10" />

          <div className="relative">
            <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-white/15">
              <UserPlus size={32} />
            </div>

            <h1 className="text-3xl font-bold">
              Invite Members
            </h1>

            <p className="mt-3 max-w-lg text-blue-100">
              Bring your community together. Share your circle
              link with members and work towards your funding goal.
            </p>
          </div>
        </motion.div>

        {/* Invite link */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Link2 size={22} />
            </div>

            <h2 className="text-xl font-bold text-[#080d38]">
              Circle Invite Link
            </h2>
          </div>

          <p className="mt-3 text-sm text-slate-500">
            Copy this link and share it with your community.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              readOnly
              value={inviteLink}
              aria-label="Circle link"
              onFocus={(event) => event.target.select()}
              className="min-w-0 flex-1 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-slate-700 outline-blue-600"
            />

            <button
              type="button"
              onClick={copyInviteLink}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1763C6] px-5 py-3 font-semibold text-white transition hover:bg-[#1455A5]"
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}
        </section>

        {/* Community information */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Users className="text-blue-600" size={24} />

            <h2 className="text-xl font-bold text-[#080d38]">
              Grow Your Circle
            </h2>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-2xl bg-blue-50 p-4">
            <ShieldCheck className="shrink-0 text-blue-600" size={22} />

            <p className="text-sm text-slate-600">
              Share the circle link with people you trust.
              Member registration and invitations will be
              connected to the backend later.
            </p>
          </div>
        </section>

      </div>
    </DashboardLayout>
  )
}

export default InvitePage
