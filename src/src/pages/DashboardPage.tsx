import DashboardLayout from '../layouts/DashboardLayout'
import OverviewCards from '../components/dashboard/OverviewCards'
import CircleList from '../components/dashboard/CircleList'
import RecentActivity from '../components/dashboard/RecentActivity'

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

      <CircleList />

      <RecentActivity />
    </DashboardLayout>
  )
}

export default DashboardPage