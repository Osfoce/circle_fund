import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Rocket,
  Users,
  PlusCircle,
  UserPlus,
  Wallet,
  Target,
  Layers,
  ArrowLeft,
  ArrowRight,
  Menu,
  X,
  Lightbulb,
  CircleHelp,
} from 'lucide-react'

import circlefundlogo from '../assets/circle.png'

const sections = [
  { id: 'introduction', label: 'Introduction', icon: BookOpen },
  { id: 'getting-started', label: 'Getting Started', icon: Rocket },
  { id: 'funding-circles', label: 'Funding Circles', icon: Users },
  { id: 'create-circle', label: 'Create a Circle', icon: PlusCircle },
  { id: 'invite-members', label: 'Invite Members', icon: UserPlus },
  { id: 'contributions', label: 'Contributions', icon: Wallet },
  { id: 'funding-goals', label: 'Funding Goals', icon: Target },
  { id: 'stellar', label: 'Stellar Integration', icon: Layers },
  { id: 'faq', label: 'FAQ', icon: CircleHelp },
]

function DocsPage() {
  const [active, setActive] = useState('introduction')
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)

  // Track the current section and reading progress.
  useEffect(() => {
    function handleScroll() {
      const scrollTop = window.scrollY

      const scrollHeight =
        document.documentElement.scrollHeight -
        window.innerHeight

      const progress =
        scrollHeight > 0
          ? (scrollTop / scrollHeight) * 100
          : 0

      setScrollProgress(Math.max(0, Math.min(progress, 100)))

      let currentSection = sections[0].id

      for (const section of sections) {
        const element = document.getElementById(section.id)

        if (
          element &&
          element.getBoundingClientRect().top <= 150
        ) {
          currentSection = section.id
        }
      }

      // Highlight the final section at the bottom of the page.
      if (
        scrollHeight > 0 &&
        scrollTop >= scrollHeight - 5
      ) {
        currentSection = sections[sections.length - 1].id
      }

      setActive(currentSection)
    }

    handleScroll()

    window.addEventListener('scroll', handleScroll, {
      passive: true,
    })

    window.addEventListener('resize', handleScroll)

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  function navigateTo(id: string) {
    setActive(id)
    setMenuOpen(false)

    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    })
  }

  return (
    <div className="min-h-screen bg-[#F5F9FF] text-[#142B4A]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-blue-100 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-3 md:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={circlefundlogo}
              alt="Circle Funding"
              className="size-12 object-contain"
            />

            <span className="text-xl font-extrabold tracking-tight text-blue-900">
              Circle <span className="text-blue-600">Funding</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 sm:flex"
            >
              <ArrowLeft size={16} />
              Home
            </Link>

            <Link
              to="/dashboard"
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Dashboard
            </Link>

            <button
              type="button"
              aria-label="Toggle documentation menu"
              aria-expanded={menuOpen}
              aria-controls="docs-sidebar"
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg p-2 text-blue-700 lg:hidden"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile reading progress */}
        <div className="h-1 bg-blue-100 lg:hidden">
          <div
            className="h-full bg-blue-600 transition-[width] duration-150"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* Documentation sidebar */}
        <aside
          id="docs-sidebar"
          className={`${
            menuOpen ? 'block' : 'hidden'
          } fixed inset-x-0 top-[73px] z-40 max-h-[75vh] overflow-y-auto border-b border-blue-100 bg-white p-5 shadow-lg lg:sticky lg:top-[73px] lg:block lg:h-[calc(100vh-73px)] lg:max-h-none lg:w-72 lg:shrink-0 lg:border-r lg:border-b-0 lg:p-6 lg:shadow-none`}
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <BookOpen size={22} />
            </div>

            <div>
              <h2 className="font-bold text-blue-900">
                Documentation
              </h2>

              <p className="text-xs text-slate-500">
                User guide
              </p>
            </div>
          </div>

          {/* Reading progress indicator */}
          <div className="mb-6 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-blue-700">
                Reading progress
              </span>

              <span className="text-sm font-bold text-blue-600">
                {Math.round(scrollProgress)}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Documentation reading progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(scrollProgress)}
              className="h-2 overflow-hidden rounded-full bg-blue-100"
            >
              <div
                className="h-full rounded-full bg-blue-600 transition-[width] duration-150"
                style={{ width: `${scrollProgress}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-500">
              Currently reading:{' '}
              <span className="font-semibold text-blue-700">
                {sections.find((section) => section.id === active)?.label}
              </span>
            </p>
          </div>

          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
            On this page
          </p>

          {/* Automatic active section navigation */}
          <nav aria-label="Documentation sections" className="space-y-1">
            {sections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigateTo(id)}
                aria-current={active === id ? 'location' : undefined}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-all duration-200 ${
                  active === id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/15'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />

                <span className="flex-1">{label}</span>

                {active === id && (
                  <span className="size-2 rounded-full bg-white" />
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Documentation content */}
        <main className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-12 xl:px-16">
          <div className="mx-auto max-w-4xl space-y-8">

            {/* Introduction */}
            <section
              id="introduction"
              className="scroll-mt-24"
            >
              <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1763C6] via-[#2478D4] to-[#1455A5] p-7 text-white shadow-lg shadow-blue-600/15 md:p-10">
                <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full border-[25px] border-white/10" />

                <div className="pointer-events-none absolute -bottom-20 right-10 size-44 rounded-full border-[20px] border-white/10" />

                <div className="relative">
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold">
                    <BookOpen size={16} />
                    Documentation
                  </div>

                  <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
                    Circle Funding Docs
                  </h1>

                  <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100 md:text-base">
                    Everything you need to know about creating funding
                    circles, inviting members, tracking contributions,
                    and working towards shared financial goals.
                  </p>

                  <button
                    type="button"
                    onClick={() => navigateTo('getting-started')}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-50"
                  >
                    Get Started
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>

              <div className="mt-7">
                <h2 className="text-2xl font-bold">
                  What is Circle Funding?
                </h2>

                <p className="mt-3 leading-7 text-slate-600">
                  Circle Funding is a community-powered funding platform
                  designed to bring people together around shared goals.
                  Members can organize into circles, track contributions,
                  and monitor funding progress from a single dashboard.
                </p>
              </div>
            </section>

            {/* Getting started */}
            <section
              id="getting-started"
              className="scroll-mt-24 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8"
            >
              <SectionHeading icon={Rocket} title="Getting Started" />

              <p className="mt-4 leading-7 text-slate-600">
                Follow these steps to explore the Circle Funding workspace.
              </p>

              <div className="mt-6 space-y-5">
                {[
                  [
                    'Open the dashboard',
                    'Visit the dashboard to view your funding overview.',
                  ],
                  [
                    'Create a circle',
                    'Choose a name, description, and funding target.',
                  ],
                  [
                    'Invite members',
                    'Prepare invitations for your community.',
                  ],
                  [
                    'Track progress',
                    'Monitor contributions and funding goals.',
                  ],
                ].map(([title, description], index) => (
                  <div key={title} className="flex gap-4">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                      {index + 1}
                    </div>

                    <div>
                      <h3 className="font-bold">{title}</h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <Link
                to="/dashboard"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Open Dashboard <ArrowRight size={16} />
              </Link>
            </section>

            {/* Funding circles */}
            <section
              id="funding-circles"
              className="scroll-mt-24"
            >
              <SectionHeading icon={Users} title="Funding Circles" />

              <p className="mt-4 leading-7 text-slate-600">
                A funding circle is a shared workspace for a group of
                people working towards a common financial target.
                Each circle has its own name, goal, members, and
                funding progress.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  'Community Business',
                  'Education Fund',
                  'Creative Project',
                  'Community Development',
                ].map((name) => (
                  <div
                    key={name}
                    className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-white p-4"
                  >
                    <Users size={20} className="text-blue-600" />
                    <span className="font-semibold">{name}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Create circle */}
            <section
              id="create-circle"
              className="scroll-mt-24 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8"
            >
              <SectionHeading icon={PlusCircle} title="Create a Circle" />

              <ol className="mt-4 list-decimal space-y-3 pl-5 leading-7 text-slate-600">
                <li>Open the dashboard.</li>
                <li>Select Create Circle from the sidebar.</li>
                <li>Enter the circle name and description.</li>
                <li>Specify the funding goal.</li>
                <li>Submit the form to create your circle.</li>
              </ol>

              <Link
                to="/dashboard/circles/create"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Create Circle <ArrowRight size={16} />
              </Link>
            </section>

            {/* Invite members */}
            <section
              id="invite-members"
              className="scroll-mt-24"
            >
              <SectionHeading icon={UserPlus} title="Invite Members" />

              <p className="mt-4 leading-7 text-slate-600">
                Use the Invite Members page to prepare invitations
                for people who want to participate in your funding
                circle.
              </p>

              <Link
                to="/dashboard/invite"
                className="mt-4 inline-flex items-center gap-2 font-semibold text-blue-600 hover:text-blue-800"
              >
                Open Invite Members <ArrowRight size={16} />
              </Link>
            </section>

            {/* Contributions */}
            <section
              id="contributions"
              className="scroll-mt-24 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8"
            >
              <SectionHeading icon={Wallet} title="Contributions" />

              <p className="mt-4 leading-7 text-slate-600">
                The Contributions page provides a history of funding
                transactions across your circles. You can search
                records and filter them by transaction status.
              </p>

              <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-600">
                <li>Total contributed amount</li>
                <li>Completed transactions</li>
                <li>Pending transactions</li>
                <li>Contribution history</li>
              </ul>

              <Link
                to="/dashboard/contributions"
                className="mt-5 inline-flex items-center gap-2 font-semibold text-blue-600"
              >
                View Contributions <ArrowRight size={16} />
              </Link>
            </section>

            {/* Funding goals */}
            <section
              id="funding-goals"
              className="scroll-mt-24"
            >
              <SectionHeading icon={Target} title="Funding Goals" />

              <p className="mt-4 leading-7 text-slate-600">
                Funding goals represent the target amount a circle
                wants to raise. The Reach Goal page displays funding
                progress and the remaining amount needed.
              </p>

              <div className="mt-5 rounded-2xl border border-blue-100 bg-white p-5">
                <div className="flex justify-between text-sm font-semibold">
                  <span>Example goal progress</span>
                  <span className="text-blue-600">65%</span>
                </div>

                <div className="mt-3 h-3 overflow-hidden rounded-full bg-blue-100">
                  <div className="h-full w-[65%] rounded-full bg-blue-600" />
                </div>

                <p className="mt-3 text-sm text-slate-500">
                  $6,500 raised of a $10,000 goal.
                </p>
              </div>

              <Link
                to="/dashboard/goals"
                className="mt-4 inline-flex items-center gap-2 font-semibold text-blue-600"
              >
                View Funding Goals <ArrowRight size={16} />
              </Link>
            </section>

            {/* Stellar integration */}
            <section
              id="stellar"
              className="scroll-mt-24 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm md:p-8"
            >
              <SectionHeading icon={Layers} title="Stellar Integration" />

              <p className="mt-4 leading-7 text-slate-600">
                Circle Funding is designed to integrate with Stellar
                and Soroban smart contracts for blockchain-based
                funding operations.
              </p>

              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4">
                <Lightbulb
                  size={21}
                  className="shrink-0 text-blue-600"
                />

                <p className="text-sm leading-6 text-blue-800">
                  Stellar wallet and smart contract integration are
                  planned. The current frontend uses demonstration
                  data and does not execute real transactions.
                </p>
              </div>
            </section>

            {/* FAQ */}
            <section
              id="faq"
              className="scroll-mt-24"
            >
              <SectionHeading
                icon={CircleHelp}
                title="Frequently Asked Questions"
              />

              <div className="mt-5 space-y-3">
                {[
                  {
                    question: 'What is a funding circle?',
                    answer:
                      'A funding circle is a group workspace for raising funds towards a shared goal.',
                  },
                  {
                    question: 'Can I create a circle?',
                    answer:
                      'Yes. Open the dashboard and select Create Circle.',
                  },
                  {
                    question: 'Can I track contributions?',
                    answer:
                      'Yes. Visit the Contributions page to search and filter the demo transaction history.',
                  },
                  {
                    question: 'Is Stellar wallet integration live?',
                    answer:
                      'Not yet. Wallet and smart contract integration are planned for a later stage.',
                  },
                ].map(({ question, answer }) => (
                  <details
                    key={question}
                    className="rounded-2xl border border-blue-100 bg-white p-5"
                  >
                    <summary className="cursor-pointer font-semibold text-blue-900">
                      {question}
                    </summary>

                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-blue-100 pt-6">
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600"
              >
                <ArrowLeft size={16} />
                Back to Home
              </Link>

              <button
                type="button"
                onClick={() => navigateTo('introduction')}
                className="text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                Back to top ↑
              </button>

              <span className="text-xs text-slate-400">
                Circle Funding Documentation
              </span>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

interface SectionHeadingProps {
  icon: typeof BookOpen
  title: string
}

function SectionHeading({
  icon: Icon,
  title,
}: SectionHeadingProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
        <Icon size={23} strokeWidth={1.8} />
      </div>

      <h2 className="text-xl font-bold tracking-tight text-blue-900 md:text-2xl">
        {title}
      </h2>
    </div>
  )
}

export default DocsPage