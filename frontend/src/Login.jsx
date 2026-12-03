import { useState } from 'react'
import { api } from './api.js'
import Logo from './Logo.jsx'

// Demo accounts live in database.sql, so they work on staging and the live site.
const DEMO = [
  { role: 'Bids committee', user: 'admin', pass: 'admin@123' },
  { role: 'Bidder', user: 'bidder01', pass: 'bidder@123', more: 'bidder02, bidder03' },
]

export default function Login({ onIn }) {
  const [f, setF] = useState({ username: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { onIn(await api.post('login.php', f)) } catch (x) { setErr(x.message); setBusy(false) }
  }

  return (
    <main className="lg">
      <section className="art" aria-hidden="false">
        <div className="brand"><Logo size={44} /><span>TenderLumina</span></div>
        <div className="hero">
          <Logo size={260} />
          <h1>Public bidding, ranked fairly.</h1>
          <p>See open projects, send one bid, and let the system rank every bid after the deadline.</p>
        </div>
        <i className="tri" />
      </section>

      <section className="fm">
        <form onSubmit={submit}>
          <div className="brand sm"><Logo size={32} /><span>TenderLumina</span></div>
          <h2>Sign in</h2>
          <label className="f"><span>Email or username</span>
            <input autoFocus required autoComplete="username" value={f.username}
              onChange={(e) => setF({ ...f, username: e.target.value })} />
          </label>
          <label className="f"><span>Password</span>
            <input type="password" required autoComplete="current-password" value={f.password}
              onChange={(e) => setF({ ...f, password: e.target.value })} />
          </label>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="b wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>

        <div className="demo">
          <h3>Demo access</h3>
          {DEMO.map((d) => (
            <div className="dr" key={d.user}>
              <div>
                <strong>{d.role}</strong>
                <code>{d.user} / {d.pass}</code>
                {d.more && <small>Also {d.more}</small>}
              </div>
              <button type="button" className="b ghost sm" onClick={() => setF({ username: d.user, password: d.pass })}>Fill in</button>
            </div>
          ))}
        </div>
        <footer>Developed by Babor, Emmanuel F.</footer>
      </section>
    </main>
  )
}
