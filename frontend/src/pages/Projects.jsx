import { useState } from 'react'
import { api } from '../api.js'
import { Badge, Bar, FormModal, Head, Table, useLoad } from '../ui.jsx'
import { peso, passed, toInput, when } from '../util.js'

const STATUSES = ['draft', 'open', 'closed', 'awarded', 'cancelled']

export default function Projects({ user, notify }) {
  const admin = user.role === 'admin'
  const [d, reload, err] = useLoad(async () => ({
    t: await api.get('tenders.php'),
    b: admin ? [] : await api.get('bids.php'),
  }))
  const [q, setQ] = useState('')
  const [st, setSt] = useState(admin ? '' : 'open')
  const [m, setM] = useState(null) // {kind: 'new'|'edit'|'bid', row}

  if (err) return <p className="err">{err}</p>
  if (!d) return <p className="muted">Loading projects…</p>

  const mine = new Set(d.b.filter((b) => ['submitted', 'awarded'].includes(b.status)).map((b) => b.tender_id))
  const rows = d.t.filter((t) => (!st || t.status === st) && `${t.title} ${t.reference_no}`.toLowerCase().includes(q.toLowerCase()))

  const run = async (fn, msg) => {
    try { await fn(); notify(msg); setM(null); reload() } catch (e) { notify(e.message, true); throw e }
  }
  const act = (r, a, msg, ask) => {
    if (ask && !confirm(ask)) return
    run(() => api.put(`tenders.php?id=${r.id}`, { action: a }), msg).catch(() => {})
  }

  const fields = [
    ...(m?.kind === 'new' ? [{ n: 'reference_no', l: 'Reference no.' }] : []),
    { n: 'title', l: 'Project title' },
    { n: 'description', l: 'Description', rows: 3, req: false },
    { n: 'budget', l: 'Approved budget (PHP)', t: 'number' },
    { n: 'deadline', l: 'Bid deadline', t: 'datetime-local' },
    ...(m?.kind === 'new' ? [{ n: 'status', l: 'Start as', opts: ['draft', 'open'] }] : []),
  ]

  const cols = [
    { h: 'Reference', c: (r) => <code>{r.reference_no}</code> },
    { h: 'Project', c: (r) => <><strong>{r.title}</strong>{r.description && <small className="sub">{r.description}</small>}</> },
    { h: 'Approved budget', c: (r) => <span className="num">{peso(r.budget)}</span> },
    { h: 'Deadline', c: (r) => <span className={r.status === 'open' && passed(r.deadline) ? 'late' : ''}>{when(r.deadline)}</span> },
    { h: 'Status', c: (r) => <Badge s={r.status} /> },
    { h: 'Bids', c: (r) => r.bid_count },
    { h: 'Actions', c: (r) => (
      <div className="ra">
        {admin && r.status === 'draft' && <>
          <button className="b ghost sm" onClick={() => setM({ kind: 'edit', row: r })}>Edit</button>
          <button className="b sm" onClick={() => act(r, 'publish', 'Project published')}>Publish</button>
        </>}
        {admin && r.status === 'open' && <button className="b ghost sm" onClick={() => act(r, 'close', 'Project closed', 'Close this project? No more bids will be accepted.')}>Close</button>}
        {admin && ['draft', 'open'].includes(r.status) && <button className="b danger sm" onClick={() => act(r, 'cancel', 'Project cancelled', 'Cancel this project?')}>Cancel</button>}
        {!admin && r.status === 'open' && !passed(r.deadline) && (mine.has(r.id)
          ? <small>You have a bid</small>
          : <button className="b sm" onClick={() => setM({ kind: 'bid', row: r })}>Place bid</button>)}
        {r.winner && <small>Winner: {r.winner}</small>}
      </div>
    ) },
  ]

  return (
    <>
      <Head title={admin ? 'Projects for bid' : 'Open projects'}
        sub={admin ? 'Add, edit, publish, close or cancel projects.' : 'Send one bid per project before its deadline.'}>
        {admin && <button className="b" onClick={() => setM({ kind: 'new' })}>New project</button>}
      </Head>
      <Bar q={q} setQ={setQ} ph="Search title or reference">
        <select aria-label="Filter by status" value={st} onChange={(e) => setSt(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.filter((s) => admin || s !== 'draft').map((s) => <option key={s}>{s}</option>)}
        </select>
      </Bar>
      <Table cols={cols} rows={rows} reset={q + st} empty="No projects match." />

      {m?.kind === 'new' && (
        <FormModal title="New project" label="Create project" init={{ status: 'draft' }} fields={fields} onClose={() => setM(null)}
          onSubmit={(v) => run(() => api.post('tenders.php', { ...v, budget: Number(v.budget) }), 'Project created')} />
      )}
      {m?.kind === 'edit' && (
        <FormModal title={`Edit ${m.row.reference_no}`} label="Save changes" fields={fields} onClose={() => setM(null)}
          init={{ title: m.row.title, description: m.row.description || '', budget: m.row.budget, deadline: toInput(m.row.deadline) }}
          onSubmit={(v) => run(() => api.put(`tenders.php?id=${m.row.id}`, { action: 'update', ...v, budget: Number(v.budget) }), 'Project updated')} />
      )}
      {m?.kind === 'bid' && (
        <FormModal title={`Bid on ${m.row.title}`} label="Send bid" onClose={() => setM(null)}
          fields={[
            { n: 'amount', l: 'Your amount (PHP)', t: 'number', hint: `Cannot be higher than ${peso(m.row.budget)}.` },
            { n: 'proposal', l: 'Proposal', rows: 4, req: false },
          ]}
          onSubmit={(v) => run(() => api.post('bids.php', { tender_id: m.row.id, amount: Number(v.amount), proposal: v.proposal }), 'Bid sent')} />
      )}
    </>
  )
}
