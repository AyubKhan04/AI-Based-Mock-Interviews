import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { MessageSquareHeart, X } from 'lucide-react'
import { api } from './api'
import { useApp } from './App'

/** A small "Feedback" button in the corner of every page (except during an interview), open to everyone. */
export default function Feedback() {
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  if (loc.pathname.startsWith('/interview/')) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Send feedback"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_30px_-10px_rgb(192_38_211/0.7)] transition-transform hover:-translate-y-0.5 print:hidden">
        <MessageSquareHeart size={17} />Feedback
      </button>
      {open && <FeedbackDialog onClose={() => setOpen(false)} />}
    </>
  )
}

export function FeedbackDialog({ onClose }) {
  const { user } = useApp()
  const loc = useLocation()
  const [message, setMessage] = useState('')
  const [rating, setRating] = useState(0)
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle')
  const [err, setErr] = useState('')
  async function send(e) {
    e.preventDefault(); setState('sending'); setErr('')
    try {
      await api('/feedback', { method: 'POST', body: { message, rating: rating || null, page: loc.pathname, email: user && !user.is_guest ? user.email : email || null } })
      setState('sent')
    } catch (x) { setErr(x.message); setState('idle') }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="fb-title" className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={onClose} aria-label="Close"><X size={18} /></button>
        {state === 'sent' ? (
          <div className="py-4 text-center">
            <div className="text-4xl">💜</div>
            <h2 id="fb-title" className="mt-2 text-lg font-semibold">Thank you!</h2>
            <p className="mt-1 text-slate-600">Every message is read, and it shapes what gets built next.</p>
            <button className="btn mt-5" onClick={onClose}>Close</button>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-4">
            <div>
              <h2 id="fb-title" className="text-lg font-semibold">How is your practice going?</h2>
              <p className="mt-1 text-sm text-slate-500">Tell us what helped, what was confusing, or which questions or roles you want next.</p>
            </div>
            <div className="flex gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)}
                  className={`text-2xl transition-transform hover:scale-110 ${n <= rating ? 'text-amber-400' : 'text-slate-300'}`}>★</button>
              ))}
            </div>
            <textarea className="input min-h-28" required minLength={3} maxLength={2000} placeholder="Your feedback…" value={message} onChange={(e) => setMessage(e.target.value)} />
            {(!user || user.is_guest) && (
              <input className="input" type="email" placeholder="Your email, if you'd like a reply (optional)" value={email} onChange={(e) => setEmail(e.target.value)} />
            )}
            {err && <p className="text-sm text-red-600">{err}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn" disabled={state === 'sending' || message.trim().length < 3}>{state === 'sending' ? 'Sending…' : 'Send feedback'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
