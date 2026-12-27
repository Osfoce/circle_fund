import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Settings,
  UserRound,
  Mail,
  Bell,
  Wallet,
  Save,
  CheckCircle2,
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

function SettingsPage() {
  const [name, setName] = useState(
    () => localStorage.getItem('circlefund-name') || '',
  )

  const [email, setEmail] = useState(
    () => localStorage.getItem('circlefund-email') || '',
  )

  const [notifications, setNotifications] = useState(
    () => localStorage.getItem('circlefund-notifications') !== 'false',
  )

  const [contributionAlerts, setContributionAlerts] = useState(
    () => localStorage.getItem('circlefund-alerts') !== 'false',
  )

  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      localStorage.setItem('circlefund-name', name.trim())
      localStorage.setItem('circlefund-email', email.trim())

      localStorage.setItem(
        'circlefund-notifications',
        String(notifications),
      )

      localStorage.setItem(
        'circlefund-alerts',
        String(contributionAlerts),
      )

      setError('')
      setSaved(true)
    } catch {
      setSaved(false)
      setError('Unable to save settings. Please try again.')
    }
  }

  return (
    <DashboardLayout>
      <section className="mx-auto max-w-5xl space-y-6">

        {/* Page header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 p-6 text-white shadow-lg shadow-blue-600/15 md:p-8">

          <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full border-[24px] border-white/10" />

          <div className="pointer-events-none absolute -bottom-20 right-12 size-40 rounded-full border-[18px] border-white/10" />

          <div className="relative z-10">

            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <Settings size={26} />
            </div>

            <h1 className="text-3xl font-bold md:text-4xl">
              Settings
            </h1>

            <p className="mt-2 max-w-lg text-sm text-blue-100 md:text-base">
              Manage your profile, notification preferences,
              and account settings.
            </p>

          </div>
        </div>

        <form
          onSubmit={handleSave}
          onChange={() => setSaved(false)}
          className="space-y-6"
        >

          {/* Profile settings */}
          <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8">

            <div className="mb-6 flex items-center gap-4 border-b border-blue-100 pb-5">

              <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
                <UserRound size={24} className="text-blue-600" />
              </div>

              <div>
                <h2 className="text-xl font-bold text-blue-900">
                  Profile Information
                </h2>

                <p className="text-sm text-slate-500">
                  Update your personal details.
                </p>
              </div>

            </div>

            <div className="grid gap-6 md:grid-cols-2">

              {/* Full name */}
              <div>
                <label
                  htmlFor="full-name"
                  className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-900"
                >
                  <UserRound size={18} className="text-blue-600" />
                  Full Name
                </label>

                <input
                  id="full-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  maxLength={80}
                  required
                  className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-900"
                >
                  <Mail size={18} className="text-blue-600" />
                  Email Address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email address"
                  required
                  className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

            </div>
          </div>

          {/* Notification settings */}
          <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8">

            <div className="mb-6 flex items-center gap-4 border-b border-blue-100 pb-5">

              <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
                <Bell size={24} className="text-blue-600" />
              </div>

              <div>
                <h2 className="text-xl font-bold text-blue-900">
                  Notifications
                </h2>

                <p className="text-sm text-slate-500">
                  Manage your notification preferences.
                </p>
              </div>

            </div>

            {/* Circle notifications */}
            <div className="flex items-center justify-between gap-4 border-b border-blue-100 py-4">

              <div>
                <h3 className="font-semibold text-blue-900">
                  Circle Notifications
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Receive updates about your funding circles.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-label="Circle notifications"
                aria-checked={notifications}
                onClick={() => {
                  setNotifications(!notifications)
                  setSaved(false)
                }}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  notifications ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-1 size-5 rounded-full bg-white shadow transition-transform ${
                    notifications ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>

            </div>

            {/* Contribution alerts */}
            <div className="flex items-center justify-between gap-4 py-4">

              <div>
                <h3 className="font-semibold text-blue-900">
                  Contribution Alerts
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Receive alerts when contributions are made.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-label="Contribution alerts"
                aria-checked={contributionAlerts}
                onClick={() => {
                  setContributionAlerts(!contributionAlerts)
                  setSaved(false)
                }}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  contributionAlerts ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-1 size-5 rounded-full bg-white shadow transition-transform ${
                    contributionAlerts
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>

            </div>
          </div>

          {/* Wallet settings */}
          <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8">

            <div className="flex items-center gap-4">

              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                <Wallet size={24} className="text-blue-600" />
              </div>

              <div>
                <h2 className="text-xl font-bold text-blue-900">
                  Wallet
                </h2>

                <p className="text-sm text-slate-500">
                  Wallet integration will be available when
                  the Stellar connection is implemented.
                </p>
              </div>

            </div>
          </div>

          {/* Success message */}
          {saved && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-700"
            >
              <CheckCircle2 size={20} />
              Settings saved successfully.
            </div>
          )}

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
            >
              {error}
            </div>
          )}

          {/* Save button */}
          <div className="flex justify-end">

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Save size={20} />
              Save Settings
            </button>

          </div>

        </form>
      </section>
    </DashboardLayout>
  )
}

export default SettingsPage