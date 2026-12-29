import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Users } from 'lucide-react'
import { listCircles, type CircleSummary } from '../../lib/api'
import { readWalletSession } from '../../lib/wallet'

function CircleList() {
  const session = readWalletSession()
  const [circles, setCircles] = useState<CircleSummary[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (session) {
      void listCircles(session.token).then((result) => {
        if (active) setCircles(result.circles)
      }).catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load circles.')
      })
    }
    return () => { active = false }
  }, [session?.token])

  return <section className="w-full">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div><h2 className="text-2xl font-bold tracking-tight text-[#080d38]">My Circles</h2><p className="mt-2 text-sm text-slate-500">Your setup drafts and Testnet circle memberships.</p></div>
      <Link to="/dashboard/circles/create" className="inline-flex items-center gap-2 rounded-xl bg-[#1763C6] px-5 py-3 text-sm font-semibold text-white"><Plus size={19} />Create Circle</Link>
    </div>
    {!session && <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Connect a wallet to load your circle list.</p>}
    {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {session && circles.length === 0 && !error && <p className="rounded-2xl border border-blue-100 bg-white p-6 text-sm text-slate-500">No circles found for this wallet.</p>}
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {circles.map((circle) => <Link key={circle.id} to={`/dashboard/circles/${circle.id}`} className="rounded-2xl border border-blue-100 bg-white p-5 transition hover:shadow-md">
        <div className="flex items-center justify-between"><span className="text-xs font-semibold text-blue-600">{circle.category ?? 'Circle'}</span><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{circle.status}</span></div>
        <h3 className="mt-4 text-lg font-bold text-blue-950">{circle.name}</h3><p className="mt-2 line-clamp-2 text-sm text-slate-500">{circle.purpose}</p>
        <div className="mt-5 flex items-center gap-2 text-sm text-slate-600"><Users size={16} />{circle.memberCount} / {circle.maxMembers} members<span className="ml-auto text-xs">{circle.onChain ? 'On-chain' : 'Setup draft'}</span></div>
      </Link>)}
    </div>
  </section>
}

export default CircleList
