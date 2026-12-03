import { useState } from 'react'
import { api } from '../api.js'
import { Badge, Head, Table, useLoad } from '../ui.jsx'
import { peso, passed, when } from '../util.js'

// Key feature: after the deadline, bids are ranked from lowest.
// A bid above the approved budget is non-compliant. Same amount: the earlier bid ranks first.
// The server enforces the rules too; this page only shows the result.
export default function Ranking({ notify }) {
  const [d, reload, err] = useLoad(async () => ({ t: await api.get('tenders.php'), b: await api.get('bids.php') }))
  const [sel, setSel] = useState('')

  if (err) return <p className="err">{err}</p>
  if (!d) return <p className="muted">Loading ranking…</p>

  const list = d.t.filter((t) => ['open', 'closed', 'awarded'].includes(t.status) && (t.status !== 'open' || passed(t.deadline)))
  const t = list.find((x) => String(x.id) === sel) || list[0]
  if (!t) return (<><Head title="Bid ranking" sub="Bids are ranked from the lowest amount once a deadline has passed." /><p className="muted">No project has reached its deadline yet.</p></>)

  const ranked = d.b.filter((b) => b.tender_id === t.id && b.status !== 'withdrawn')
    .sort((a, b) => Number(a.amount) - Number(b.amount) || a.submitted_at.localeCompare(b.submitted_at))
    .map((b, i) => ({ ...b, rank: i + 1, ok: Number(b.amount) <= Number(t.budget) }))

  const award = async (b) => {
    if (!confirm(`Award ${t.reference_no} to ${b.company || b.bidder_name}?`)) return
    try { await api.put(`tenders.php?id=${t.id}`, { action: 'award', bid_id: b.id }); notify('Project awarded'); reload() } catch (e) { notify(e.message, true) }
  }

  const cols = [
    { h: 'Rank', c: (b) => <span className="rk">{b.rank}</span> },
    { h: 'Bidder', c: (b) => <><strong>{b.company || b.bidder_name}</strong><small className="sub">{b.bidder_name}</small></> },
    { h: 'Amount', c: (b) => <span className="num">{peso(b.amount)}</span> },
    { h: 'Of budget', c: (b) => `${Math.round((Number(b.amount) / Number(t.budget)) * 100)}%` },
    { h: 'Result', c: (b) => <Badge s={b.ok ? 'compliant' : 'noncompliant'}>{b.ok ? 'Compliant' : 'Non-compliant'}</Badge> },
    { h: 'Sent', c: (b) => when(b.submitted_at) },
    { h: 'Status', c: (b) => <Badge s={b.status} /> },
    { h: 'Action', c: (b) => t.status === 'closed' && b.status === 'submitted' && b.ok
      ? <button className="b sm" onClick={() => award(b)}>Award</button> : null },
  ]

  return (
    <>
      <Head title="Bid ranking" sub="Lowest amount first. Bids above the approved budget are non-compliant.">
        <select aria-label="Project" value={String(t.id)} onChange={(e) => setSel(e.target.value)}>
          {list.map((x) => <option key={x.id} value={x.id}>{x.reference_no}: {x.title}</option>)}
        </select>
      </Head>
      <div className="facts">
        <span><small>Approved budget</small><strong>{peso(t.budget)}</strong></span>
        <span><small>Deadline</small><strong>{when(t.deadline)}</strong></span>
        <span><small>Status</small><Badge s={t.status} /></span>
        {t.winner && <span><small>Winner</small><strong>{t.winner}</strong></span>}
      </div>
      {t.status === 'open' && <p className="note">The deadline has passed. Close this project in Projects for bid, then award it here.</p>}
      <Table cols={cols} rows={ranked} reset={t.id} empty="No bids were sent for this project." />
    </>
  )
}
