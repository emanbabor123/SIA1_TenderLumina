import { useEffect, useState } from 'react'
import { api } from './api.js'
import Logo from './Logo.jsx'
import Login from './Login.jsx'
import Shell from './Shell.jsx'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined = still checking the session
  const [toast, setToast] = useState(null)

  useEffect(() => { api.get('login.php').then(setUser).catch(() => setUser(null)) }, [])

  const notify = (m, bad) => {
    setToast({ m, bad })
    clearTimeout(window.__toast)
    window.__toast = setTimeout(() => setToast(null), 4500)
  }
  const logout = () => api.del('login.php').catch(() => {}).finally(() => { setUser(null); location.hash = '' })

  if (user === undefined) return <div className="boot"><Logo size={64} /></div>
  return (
    <>
      {user ? <Shell user={user} onOut={logout} notify={notify} /> : <Login onIn={setUser} />}
      {toast && <div className={`toast${toast.bad ? ' bad' : ''}`} role="status">{toast.m}</div>}
    </>
  )
}
