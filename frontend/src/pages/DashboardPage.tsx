import DashboardLayout from '../layouts/DashboardLayout'
import CircleList from '../components/dashboard/CircleList'

function DashboardPage() {
  return (
    <DashboardLayout>
      <section>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Welcome back
        </h2>

        <p className="mt-2 text-slate-500">Manage your Testnet circle setup and review on-chain status.</p>
      </section>

      <CircleList />
    </DashboardLayout>
  )
}

export default DashboardPage
