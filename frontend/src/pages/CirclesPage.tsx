import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Plus, RefreshCw, Users } from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import { listCircles, type CircleSummary } from '../lib/api'
import { readWalletSession } from '../lib/wallet'

function CirclesPage() {
  const session = readWalletSession()
  const [circles, setCircles] = useState<CircleSummary[]>([])
  const [loading, setLoading] = useState(Boolean(session))
  const [error, setError] = useState('')

  async function refresh() {
    if (!session) return
    setLoading(true)
    setError('')
    try { setCircles((await listCircles(session.token)).circles) }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Could not load circles.') }
    finally { setLoading(false) }
  }

  useEffect(() => { void refresh() }, [session?.token])

  return <DashboardLayout>
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight text-[#142B4A]">My Circles</h1><p className="mt-2 text-sm text-slate-500">Circle metadata comes from the backend; on-chain values are refreshed on each circle detail page.</p></div>
        <div className="flex gap-3"><button onClick={() => void refresh()} disabled={!session || loading} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 font-semibold text-blue-700 disabled:opacity-50"><RefreshCw size={18} />Refresh</button><Link to="/dashboard/circles/create" className="inline-flex items-center gap-2 rounded-xl bg-[#1763C6] px-5 py-3 font-semibold text-white"><Plus size={19} />Create Circle</Link></div>
      </header>
      {!session && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900">Connect and verify a Stellar Testnet wallet in the dashboard header to load your circles.</div>}
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {loading && <div className="rounded-2xl border border-blue-100 bg-white p-8 text-slate-600">Loading circles…</div>}
      {!loading && session && circles.length === 0 && <div className="rounded-2xl border border-blue-100 bg-white p-8 text-center"><Layers className="mx-auto text-blue-500" /><h2 className="mt-3 text-xl font-bold text-blue-950">No circles yet</h2><p className="mt-2 text-sm text-slate-500">Create a setup draft to begin.</p></div>}
      <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {circles.map((circle) => <Link key={circle.id} to={`/dashboard/circles/${circle.id}`} className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between"><span className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Users size={22} /></span><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{circle.status}</span></div>
          <h2 className="mt-5 text-xl font-bold text-blue-950">{circle.name}</h2><p className="mt-2 line-clamp-3 text-sm text-slate-500">{circle.purpose}</p>
          <div className="mt-5 flex items-center justify-between text-sm text-slate-600"><span>{circle.memberCount} / {circle.maxMembers} members</span><span>{circle.onChain ? 'On-chain' : 'Setup draft'}</span></div>
        </Link>)}
      </div>
    </section>
  </DashboardLayout>
}

export default CirclesPage
