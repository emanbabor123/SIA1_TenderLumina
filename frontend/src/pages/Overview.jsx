import { api } from '../api.js'
import { Badge, Head, useLoad } from '../ui.jsx'
import { peso, passed, when } from '../util.js'

const Stat = ({ label, n, to, c }) => (
  <a className="st" href={`#/${to}`} style={{ '--c': c }}><strong>{n}</strong><span>{label}</span></a>
)

export default function Overview({ user }) {
  const admin = user.role === 'admin'
  const [d, , err] = useLoad(async () => ({ t: await api.get('tenders.php'), b: await api.get('bids.php') }))
  if (err) return <p className="err">{err}</p>
  if (!d) return <p className="muted">Loading overview…</p>

  const { t, b } = d
  const open = t.filter((x) => x.status === 'open' && !passed(x.deadline))
  const soon = [...open].sort((a, c) => a.deadline.localeCompare(c.deadline)).slice(0, 5)
  const active = b.filter((x) => x.status === 'submitted')
  // committee: open projects past the deadline need closing, closed projects need an award
  const todo = t.filter((x) => (x.status === 'open' && passed(x.deadline)) || x.status === 'closed')

  return (
    <>
      <Head title={`Welcome, ${user.full_name}`}
        sub={admin ? 'Here is where the committee stands today.' : `Signed in as ${user.company || 'a bidder'}.`} />
      <div className="stats">
        {admin ? <>
          <Stat label="Open projects" n={open.length} to="projects" c="var(--sage)" />
          <Stat label="Draft projects" n={t.filter((x) => x.status === 'draft').length} to="projects" c="var(--rose)" />
          <Stat label="Active bids" n={active.length} to="bids" c="var(--sky)" />
          <Stat label="Waiting for action" n={todo.length} to="ranking" c="var(--sun)" />
        </> : <>
          <Stat label="Open projects" n={open.length} to="projects" c="var(--sage)" />
          <Stat label="My active bids" n={active.length} to="bids" c="var(--sky)" />
          <Stat label="Bids I won" n={b.filter((x) => x.status === 'awarded').length} to="bids" c="var(--sun)" />
        </>}
      </div>

      <div className="panels">
        <section className="pn">
          <h2>Closing soon</h2>
          {soon.length ? soon.map((x) => (
            <div className="li" key={x.id}>
              <div><strong>{x.title}</strong><small>{x.reference_no} · {peso(x.budget)}</small></div>
              <small>{when(x.deadline)}</small>
            </div>
          )) : <p className="muted">No open project right now.</p>}
        </section>

        <section className="pn">
          <h2>{admin ? 'Needs your action' : 'My latest bids'}</h2>
          {admin ? (todo.length ? todo.map((x) => (
            <div className="li" key={x.id}>
              <div><strong>{x.title}</strong><small>{x.status === 'open' ? 'Deadline passed: close it' : 'Closed: award a bid'}</small></div>
              <a className="b ghost sm" href={x.status === 'open' ? '#/projects' : '#/ranking'}>{x.status === 'open' ? 'Projects' : 'Ranking'}</a>
            </div>
          )) : <p className="muted">Nothing waiting. All caught up.</p>)
          : (b.length ? b.slice(0, 5).map((x) => (
            <div className="li" key={x.id}>
              <div><strong>{x.tender_title}</strong><small>{peso(x.amount)}</small></div>
              <Badge s={x.status} />
            </div>
          )) : <p className="muted">You have not sent a bid yet. Open a project and place one.</p>)}
        </section>
      </div>
    </>
  )
}
