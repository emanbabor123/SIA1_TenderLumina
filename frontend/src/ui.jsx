import { useCallback, useEffect, useState } from 'react'

export function useLoad(fn) {
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  const reload = useCallback(() => fn().then((x) => { setD(x); setErr('') }).catch((e) => setErr(e.message)), [])
  useEffect(() => { reload() }, [reload])
  return [d, reload, err]
}

export const Badge = ({ s, children }) => <span className={`bd ${s}`}>{children || s}</span>

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  return (
    <div className="ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="md" role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="x" onClick={onClose} aria-label="Close">×</button></header>
        {children}
      </div>
    </div>
  )
}

// fields: [{n, l, t, rows, opts, hint, req}]  onSubmit(values) must throw on failure.
export function FormModal({ title, fields, init = {}, label, onSubmit, onClose }) {
  const [v, setV] = useState(init)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (n) => (e) => setV({ ...v, [n]: e.target.value })
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await onSubmit(v) } catch (x) { setErr(x.message); setBusy(false) }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={go}>
        {fields.map((f) => (
          <label key={f.n} className="f">
            <span>{f.l}</span>
            {f.opts ? (
              <select value={v[f.n] ?? ''} onChange={set(f.n)}>{f.opts.map((o) => <option key={o}>{o}</option>)}</select>
            ) : f.rows ? (
              <textarea rows={f.rows} value={v[f.n] ?? ''} onChange={set(f.n)} />
            ) : (
              <input type={f.t || 'text'} required={f.req !== false} step={f.t === 'number' ? '0.01' : undefined}
                autoComplete="off" value={v[f.n] ?? ''} onChange={set(f.n)} />
            )}
            {f.hint && <small>{f.hint}</small>}
          </label>
        ))}
        {err && <p className="err" role="alert">{err}</p>}
        <div className="acts">
          <button type="button" className="b ghost" onClick={onClose}>Cancel</button>
          <button className="b" disabled={busy}>{busy ? 'Saving…' : label}</button>
        </div>
      </form>
    </Modal>
  )
}

// cols: [{h, c: row => node}]. Pagination appears when rows pass one page.
export function Table({ cols, rows, empty, reset, size = 10 }) {
  const [p, setP] = useState(1)
  useEffect(() => setP(1), [reset])
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const cur = Math.min(p, pages)
  const view = rows.slice((cur - 1) * size, cur * size)
  return (
    <>
      <div className="tw">
        <table>
          <thead><tr>{cols.map((c) => <th key={c.h}>{c.h}</th>)}</tr></thead>
          <tbody>
            {view.length ? view.map((r) => (
              <tr key={r.id}>{cols.map((c) => <td key={c.h}>{c.c(r)}</td>)}</tr>
            )) : <tr><td colSpan={cols.length} className="empty">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button className="b ghost sm" disabled={cur === 1} onClick={() => setP(cur - 1)}>Previous</button>
          <span>Page {cur} of {pages}</span>
          <button className="b ghost sm" disabled={cur === pages} onClick={() => setP(cur + 1)}>Next</button>
        </nav>
      )}
    </>
  )
}

export const Bar = ({ q, setQ, children, ph }) => (
  <div className="bar">
    <input type="search" className="sr" placeholder={ph} aria-label={ph} value={q} onChange={(e) => setQ(e.target.value)} />
    {children}
  </div>
)

export const Head = ({ title, sub, children }) => (
  <div className="ph"><div><h1>{title}</h1><p>{sub}</p></div>{children}</div>
)
