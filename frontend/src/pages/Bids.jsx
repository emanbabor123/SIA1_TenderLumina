import { useState } from 'react'
import { api } from '../api.js'
import { Badge, Bar, FormModal, Head, Table, useLoad } from '../ui.jsx'
import { peso, passed, when } from '../util.js'

export default function Bids({ user, notify }) {
  const admin = user.role === 'admin'
  const [d, reload, err] = useLoad(async () => ({ b: await api.get('bids.php'), t: await api.get('tenders.php') }))
  const [q, setQ] = useState('')
  const [st, setSt] = useState('')
  const [m, setM] = useState(null)

  if (err) return <p className="err">{err}</p>
  if (!d) return <p className="muted">Loading bids…</p>

  const T = Object.fromEntries(d.t.map((t) => [t.id, t]))
  const rows = d.b.filter((b) => (!st || b.status === st) &&
    `${b.tender_title} ${b.reference_no} ${b.company || ''} ${b.bidder_name}`.toLowerCase().includes(q.toLowerCase()))
  const editable = (b) => !admin && b.status === 'submitted' && T[b.tender_id]?.status === 'open' && !passed(T[b.tender_id].deadline)

  const withdraw = async (b) => {
    if (!confirm('Withdraw this bid? You cannot undo this.')) return
    try { await api.put(`bids.php?id=${b.id}`, { action: 'withdraw' }); notify('Bid withdrawn'); reload() } catch (e) { notify(e.message, true) }
  }

  const cols = [
    { h: 'Project', c: (b) => <><strong>{b.tender_title}</strong><small className="sub">{b.reference_no}</small></> },
    ...(admin ? [{ h: 'Bidder', c: (b) => <><strong>{b.company || b.bidder_name}</strong><small className="sub">{b.bidder_name}</small></> }] : []),
    { h: 'Amount', c: (b) => <span className="num">{peso(b.amount)}</span> },
    { h: 'Status', c: (b) => <Badge s={b.status} /> },
    { h: 'Submitted', c: (b) => when(b.submitted_at) },
    ...(!admin ? [{ h: 'Actions', c: (b) => editable(b) ? (
      <div className="ra">
        <button className="b ghost sm" onClick={() => setM(b)}>Revise</button>
        <button className="b danger sm" onClick={() => withdraw(b)}>Withdraw</button>
      </div>
    ) : <small>Locked</small> }] : []),
  ]

  return (
    <>
      <Head title={admin ? 'All bids' : 'My bids'}
        sub={admin ? 'Every bid sent to the committee.' : 'Revise or withdraw a bid before the deadline.'} />
      <Bar q={q} setQ={setQ} ph="Search project or bidder">
        <select aria-label="Filter by status" value={st} onChange={(e) => setSt(e.target.value)}>
          <option value="">All statuses</option>
          {['submitted', 'withdrawn', 'awarded', 'rejected'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </Bar>
      <Table cols={cols} rows={rows} reset={q + st} empty={admin ? 'No bids yet.' : 'You have not sent any bid yet. Open a project and place one.'} />
      {m && (
        <FormModal title={`Revise bid on ${m.tender_title}`} label="Save bid" onClose={() => setM(null)}
          init={{ amount: m.amount, proposal: m.proposal || '' }}
          fields={[
            { n: 'amount', l: 'Your amount (PHP)', t: 'number', hint: `Cannot be higher than ${peso(T[m.tender_id].budget)}.` },
            { n: 'proposal', l: 'Proposal', rows: 4, req: false },
          ]}
          onSubmit={async (v) => {
            await api.put(`bids.php?id=${m.id}`, { action: 'revise', amount: Number(v.amount), proposal: v.proposal })
            notify('Bid updated'); setM(null); reload()
          }} />
      )}
    </>
  )
}
