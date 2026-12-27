import DashboardLayout from '../layouts/DashboardLayout'
import OverviewCards from '../components/dashboard/OverviewCards'
import CircleList from '../components/dashboard/CircleList'
import RecentActivity from '../components/dashboard/RecentActivity'
import CircleDiagram from '../components/landing/CircleDiagram'

function DashboardPage() {
  return (
    <DashboardLayout>
      <section>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Welcome back
        </h2>

        <p className="mt-2 text-slate-500">
          Manage your circles, track contributions, and monitor funding goals.
        </p>
      </section>

      <OverviewCards />

      <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[#080d38]">
            Funding Journey
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Explore the CircleFund funding cycle.
          </p>
        </div>

        <CircleDiagram />
      </section>

      <CircleList />

      <RecentActivity />
    </DashboardLayout>
  )
}

export default DashboardPage