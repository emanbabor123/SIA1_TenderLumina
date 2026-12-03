import { useEffect, useState } from 'react'
import Logo from './Logo.jsx'
import Overview from './pages/Overview.jsx'
import Projects from './pages/Projects.jsx'
import Bids from './pages/Bids.jsx'
import Ranking from './pages/Ranking.jsx'
import Bidders from './pages/Bidders.jsx'

const NAV = {
  admin: [
    ['overview', 'Overview', 'var(--rose)', Overview],
    ['projects', 'Projects for bid', 'var(--sun)', Projects],
    ['ranking', 'Bid ranking', 'var(--ember)', Ranking],
    ['bids', 'All bids', 'var(--sky)', Bids],
    ['bidders', 'Bidders', 'var(--sage)', Bidders],
  ],
  bidder: [
    ['overview', 'Overview', 'var(--rose)', Overview],
    ['projects', 'Open projects', 'var(--sun)', Projects],
    ['bids', 'My bids', 'var(--sky)', Bids],
  ],
}

export default function Shell({ user, onOut, notify }) {
  const items = NAV[user.role] || NAV.bidder
  const read = () => items.find((i) => i[0] === location.hash.replace(/^#\/?/, '')) || items[0]
  const [cur, setCur] = useState(read)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const h = () => { setCur(read()); setOpen(false) }
    addEventListener('hashchange', h)
    return () => removeEventListener('hashchange', h)
  }, [])

  const Page = cur[3]
  return (
    <div className={`app${open ? ' nav-open' : ''}`}>
      <aside className="side" aria-label="Main">
        <div className="brand"><Logo size={38} /><span>TenderLumina</span></div>
        <nav>
          {items.map(([id, label, c]) => (
            <a key={id} href={`#/${id}`} className={id === cur[0] ? 'on' : ''} aria-current={id === cur[0] ? 'page' : undefined}>
              <i style={{ '--c': c }} />{label}
            </a>
          ))}
        </nav>
        <footer>Developed by<br />Babor, Emmanuel F.</footer>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="top">
          <button className="burger b ghost sm" onClick={() => setOpen(!open)} aria-label="Menu">Menu</button>
          <span className="where">{cur[1]}</span>
          <div className="who">
            <span><strong>{user.company || user.full_name}</strong><small>{user.role === 'admin' ? 'Bids committee' : 'Bidder'}</small></span>
            <button className="b ghost sm" onClick={onOut}>Log out</button>
          </div>
        </header>
        <div className="content"><Page key={cur[0]} user={user} notify={notify} /></div>
      </div>
    </div>
  )
}
