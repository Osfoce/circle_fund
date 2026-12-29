import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  PlusCircle,
  Users,
  Layers,
  FileText,
  CircleDollarSign,
  CheckCircle2,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'
import { createCircleDraft } from '../lib/api'
import { readWalletSession } from '../lib/wallet'

const categories = [
  'Business',
  'Education',
  'Creative',
  'Community',
  'Technology',
  'Healthcare',
  'Personal',
  'Other',
]

function CreateCirclePage() {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [contribution, setContribution] = useState('')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [maxMembers, setMaxMembers] = useState('10')
  const [acceptedConsent, setAcceptedConsent] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const session = readWalletSession()
    if (!session) {
      setError('Connect a Stellar Testnet wallet from the dashboard header before creating a circle.')
      return
    }
    if (!acceptedConsent) {
      setError('Accept the current CircleFund consent before creating this circle.')
      return
    }
    const amount = /^\d+(?:\.\d{1,7})?$/.exec(contribution.trim())
    if (!amount || Number(contribution) <= 0) {
      setError('Enter a positive USDC contribution amount with no more than 7 decimal places.')
      return
    }
    const [whole, fraction = ''] = contribution.trim().split('.')
    const contributionAmountBaseUnits = `${whole}${fraction.padEnd(7, '0')}`.replace(/^0+(?=\d)/, '')
    setSaving(true)
    try {
      const created = await createCircleDraft({
        name: name.trim(),
        purpose: description.trim(),
        category,
        contributionAmountBaseUnits,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        maxMembers: Number(maxMembers),
        consentVersion: 1,
      }, session.token)
      navigate(`/dashboard/circles/${created.circle.id}`)
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Unable to create the circle draft.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout>
      <section className="mx-auto max-w-5xl space-y-6">

        {/* Back button */}
        <Link
          to="/dashboard/circles"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-800"
        >
          <ArrowLeft size={18} />
          Back to My Circles
        </Link>

        {/* Page header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 p-6 text-white md:p-8">

          {/* Decorative circles */}
          <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full border-[24px] border-white/10" />

          <div className="pointer-events-none absolute -bottom-20 right-12 size-40 rounded-full border-[18px] border-white/10" />

          <div className="relative z-10">

            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <PlusCircle size={26} />
            </div>

            <h1 className="text-3xl font-bold md:text-4xl">
              Create a Circle
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-relaxed text-blue-100 md:text-base">
              Set up a Testnet savings circle with a fixed contribution schedule and member limit.
            </p>

          </div>
        </div>

        {/* Create circle form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8"
        >

          <div className="border-b border-blue-100 pb-5">
            <h2 className="text-xl font-bold text-blue-900">
              Circle Information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Enter the details of your new funding circle.
            </p>
          </div>

          {/* Circle name */}
          <div>
            <label
              htmlFor="circle-name"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-900"
            >
              <Users size={18} className="text-blue-600" />
              Circle Name
            </label>

            <input
              id="circle-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Community Business"
              maxLength={80}
              required
              className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="circle-description"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-900"
            >
              <FileText size={18} className="text-blue-600" />
              Description
            </label>

            <textarea
              id="circle-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Explain the purpose of your circle..."
              rows={4}
              maxLength={500}
              required
              className="w-full resize-none rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          {/* Category and funding goal */}
          <div className="grid gap-6 md:grid-cols-2">

            {/* Category */}
            <div>
              <label
                htmlFor="circle-category"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-900"
              >
                <Layers size={18} className="text-blue-600" />
                Category
              </label>

              <select
                id="circle-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                required
                className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              >
                <option value="">Select a category</option>

                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Contribution amount */}
            <div>
              <label
                htmlFor="circle-contribution"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-900"
              >
                <CircleDollarSign size={18} className="text-blue-600" />
                Monthly Contribution (USDC)
              </label>

              <div className="relative">

                <CircleDollarSign
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600"
                />

                <input
                  id="circle-contribution"
                  type="number"
                  min="0.0000001"
                  step="0.0000001"
                  value={contribution}
                  onChange={(event) => setContribution(event.target.value)}
                  placeholder="100.00"
                  required
                  className="w-full rounded-xl border border-blue-200 bg-blue-50/40 py-3 pl-12 pr-4 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />

              </div>

              <p className="mt-2 text-xs text-slate-500">
                Fixed amount each member contributes per UTC calendar month.
              </p>
            </div>

          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <label htmlFor="circle-start" className="mb-2 block text-sm font-semibold text-blue-900">Start date and time (local)</label>
              <input id="circle-start" type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800" />
            </div>
            <div>
              <label htmlFor="circle-end" className="mb-2 block text-sm font-semibold text-blue-900">End date and time (local)</label>
              <input id="circle-end" type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800" />
            </div>
            <div>
              <label htmlFor="circle-members" className="mb-2 block text-sm font-semibold text-blue-900">Maximum members</label>
              <input id="circle-members" type="number" min="3" max="20" value={maxMembers} onChange={(event) => setMaxMembers(event.target.value)} required className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800" />
            </div>
          </div>
          <label className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-sm text-blue-900">
            <input type="checkbox" checked={acceptedConsent} onChange={(event) => setAcceptedConsent(event.target.checked)} className="mt-1" />
            <span>I accept CircleFund consent version 1. Members must accept the same version when joining.</span>
          </label>

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-blue-100 pt-6 sm:flex-row sm:justify-end">

            <Link
              to="/dashboard/circles"
              className="inline-flex items-center justify-center rounded-xl border border-blue-200 px-6 py-3 font-semibold text-blue-600 transition hover:bg-blue-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <PlusCircle size={20} />
              {saving ? 'Saving setup…' : 'Create Setup Draft'}
            </button>

          </div>

        </form>

        {/* Information section */}
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">

          <div className="flex items-start gap-3">

            <CheckCircle2
              size={22}
              className="mt-0.5 shrink-0 text-blue-600"
            />

            <div>
              <h3 className="font-semibold text-blue-900">
                What happens next?
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-blue-800">
                This saves a setup draft. The organizer must deploy and initialize a matching contract instance on Testnet before members can join or contribute.
              </p>
            </div>

          </div>
        </div>

      </section>
    </DashboardLayout>
  )
}

export default CreateCirclePage
