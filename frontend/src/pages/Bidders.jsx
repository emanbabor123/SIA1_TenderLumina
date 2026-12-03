import { useState } from 'react'
import { api } from '../api.js'
import { Bar, FormModal, Head, Table, useLoad } from '../ui.jsx'
import { day } from '../util.js'

export default function Bidders({ notify }) {
  const [d, reload, err] = useLoad(async () => ({ u: await api.get('users.php'), b: await api.get('bids.php') }))
  const [q, setQ] = useState('')
  const [add, setAdd] = useState(false)

  if (err) return <p className="err">{err}</p>
  if (!d) return <p className="muted">Loading bidders…</p>

  const count = (id) => d.b.filter((b) => b.bidder_id === id && b.status !== 'withdrawn').length
  const rows = d.u.filter((u) => u.role === 'bidder' && `${u.company || ''} ${u.full_name} ${u.username}`.toLowerCase().includes(q.toLowerCase()))
  const cols = [
    { h: 'Company', c: (u) => <strong>{u.company || '-'}</strong> },
    { h: 'Contact person', c: (u) => u.full_name },
    { h: 'Username', c: (u) => <code>{u.username}</code> },
    { h: 'Active bids', c: (u) => count(Number(u.id)) },
    { h: 'Joined', c: (u) => day(u.created_at) },
  ]

  return (
    <>
      <Head title="Bidders" sub="Companies that can send bids.">
        <button className="b" onClick={() => setAdd(true)}>Add bidder</button>
      </Head>
      <Bar q={q} setQ={setQ} ph="Search company, name or username" />
      <Table cols={cols} rows={rows} reset={q} empty="No bidders match." />
      {add && (
        <FormModal title="Add bidder" label="Add bidder" onClose={() => setAdd(false)}
          fields={[
            { n: 'company', l: 'Company', req: false },
            { n: 'full_name', l: 'Contact person' },
            { n: 'username', l: 'Username', hint: '3-50 letters, numbers, . _ -' },
            { n: 'password', l: 'Password', t: 'password', hint: 'At least 8 characters.' },
          ]}
          onSubmit={async (v) => { await api.post('users.php', v); notify('Bidder added'); setAdd(false); reload() }} />
      )}
    </>
  )
}
