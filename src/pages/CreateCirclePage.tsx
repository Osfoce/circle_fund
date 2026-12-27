import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  PlusCircle,
  Users,
  Target,
  Layers,
  FileText,
  CircleDollarSign,
  CheckCircle2,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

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
  const [goal, setGoal] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim() || !description.trim() || !category || !goal) {
      setError('Please complete all fields.')
      return
    }

    if (!Number.isFinite(Number(goal)) || Number(goal) <= 0) {
      setError('Enter a valid funding goal.')
      return
    }

    const newCircle = {
      id: Date.now(),
      name: name.trim(),
      description: description.trim(),
      category,
      goal: Number(goal),
      raised: 0,
      members: 1,
      status: 'Active',
      createdAt: new Date().toISOString(),
    }

    try {
      const savedCircles = JSON.parse(
        localStorage.getItem('circlefund-circles') || '[]',
      )

      localStorage.setItem(
        'circlefund-circles',
        JSON.stringify([...savedCircles, newCircle]),
      )

      navigate(`/dashboard/circles/${newCircle.id}`)
    } catch {
      setError('Unable to save your circle. Please try again.')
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
              Create a funding circle, invite your community,
              and work together toward a shared goal.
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

            {/* Funding goal */}
            <div>
              <label
                htmlFor="circle-goal"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-900"
              >
                <Target size={18} className="text-blue-600" />
                Funding Goal
              </label>

              <div className="relative">

                <CircleDollarSign
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600"
                />

                <input
                  id="circle-goal"
                  type="number"
                  min="1"
                  step="0.01"
                  value={goal}
                  onChange={(event) => setGoal(event.target.value)}
                  placeholder="10000"
                  required
                  className="w-full rounded-xl border border-blue-200 bg-blue-50/40 py-3 pl-12 pr-4 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />

              </div>

              <p className="mt-2 text-xs text-slate-500">
                Enter your target amount in USD.
              </p>
            </div>

          </div>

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
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <PlusCircle size={20} />
              Create Circle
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
                After creating your circle, you can view its
                funding progress, invite members, and prepare
                to receive contributions.
              </p>
            </div>

          </div>
        </div>

      </section>
    </DashboardLayout>
  )
}

export default CreateCirclePage