import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../App'
import { PageHeader } from '../ui'
import { StyleOptions, defaultFieldRole, fieldRounds } from '../FieldRole'
import { BookOpen, Brain, Calculator, Check, ChevronLeft, ChevronRight, Clock, Code2, Handshake, HeartHandshake, Landmark, MessageCircle, PhoneCall, Play, UserRound, Users } from 'lucide-react'

const KINDS = { coding: 'Coding problems (Python)', roleplay: 'Role-play calls', case: 'Cases and calculations', scenario: 'Workplace scenarios' }
const KIND_DESC = {
  coding: 'Write and run Python against test cases, then explain your approach.',
  roleplay: 'Play out a live sales call, with the interviewer as the buyer.',
  case: 'Work through finance cases and calculations step by step.',
  scenario: 'Handle realistic workplace situations the way an HR lead would.',
}
const KIND_ICON = { coding: Code2, roleplay: PhoneCall, case: Calculator, scenario: HeartHandshake }
const ROUND_DESC = {
  screening: 'Introductions, role fit and the basics a recruiter checks first.',
  technical: 'Concept questions on the core knowledge your role needs.',
  behavioural: 'Stories from your past work, checked against the STAR method.',
  hr: 'Motivation, culture fit and salary talk, and then your own questions.',
}
const ROUND_ICON = { screening: UserRound, technical: Brain, behavioural: MessageCircle, hr: Users }
const FIELD_ICON = { tech: Code2, finance: Landmark, sales: Handshake, hr: Users }
const FIELD_DESC = { tech: 'Engineering and data', finance: 'Analysts and banking', sales: 'Sales and accounts', hr: 'People and talent' }
// Soft tinted backgrounds for the session cards, one per card, all following the theme.
const TINTS = ['tint-violet', 'tint-pink', 'tint-orange', 'tint-cyan', 'tint-emerald']
const TONES = ['ic-violet', 'ic-pink', 'ic-orange', 'ic-cyan', 'ic-emerald']
// Rough minutes per question, only used for the "about N min" estimate on each card.
const MINUTES = { concept: 3, coding: 15, roleplay: 6, case: 6, scenario: 6 }

export default function Practice() {
  const { user, catalog } = useApp()
  const nav = useNavigate()
  const [form, setForm] = useState(() => ({
    ...defaultFieldRole(user, catalog), company: 'Any company', round_type: 'screening', difficulty: 'medium', count: 5, kind: 'concept', persona: 'neutral', panel: false, jd: '',
  }))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (!catalog || catalog.error) return null
  const set = (patch) => setForm({ ...form, ...patch })
  const rounds = fieldRounds(catalog, form.field)
  const field = catalog.fields.find((f) => f.key === form.field) || catalog.fields[0]
  const special = field?.special_kind || { key: 'coding', label: 'coding' }
  const handsOn = form.round_type === 'technical' && form.kind === special.key

  async function start() {
    setErr(''); setBusy(true)
    try {
      const body = { ...form, kind: handsOn ? form.kind : 'concept' }
      if (body.kind === 'concept' && ![5, 10, 15].includes(body.count)) body.count = 5
      const r = await api('/practice', { method: 'POST', body })
      sessionStorage.setItem(`note-${r.interview_id}`, r.source_note)
      nav(`/interview/${r.interview_id}`)
    } catch (e) { setErr(e.message); setBusy(false) }
  }

  // One card per round. The field's hands-on question type (coding, role-play, cases, scenarios)
  // gets its own card right after the concept Technical card, so it is one click away.
  const sessions = rounds.flatMap((r) => {
    const base = { round: r.type, kind: 'concept', title: r.label, desc: ROUND_DESC[r.type], Icon: ROUND_ICON[r.type] || BookOpen }
    if (r.type !== 'technical') return [base]
    return [base, { round: 'technical', kind: special.key, title: KINDS[special.key] || special.label, desc: KIND_DESC[special.key] || `Hands-on ${special.label} questions.`, Icon: KIND_ICON[special.key] || Code2, badge: r.label }]
  })
  const isOn = (s) => form.round_type === s.round && (s.kind === 'concept' ? !handsOn : handsOn)
  function pick(s) {
    if (s.kind === 'concept') set({ round_type: s.round, kind: 'concept', count: [5, 10, 15].includes(form.count) ? form.count : 5 })
    else set({ round_type: s.round, kind: s.kind, count: s.kind === 'coding' ? 1 : 3 })
  }
  const minutes = (s) => {
    const n = isOn(s) ? form.count : s.kind === 'coding' ? 1 : s.kind === 'concept' ? ([5, 10, 15].includes(form.count) ? form.count : 5) : 3
    return n * (MINUTES[s.kind] || 3)
  }
  const current = sessions.find(isOn) || sessions[0]
  const counts = handsOn ? (form.kind === 'coding' ? [1, 2, 3] : [1, 3, 5]) : catalog.counts

  const Chips = ({ k, options, label = (x) => x }) => (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => <button key={o} type="button" onClick={() => set({ [k]: o })} className={form[k] === o ? 'chip-on' : 'chip'}>{label(o)}</button>)}
    </div>
  )

  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Practice" title="Practice mode" sub="One round at a time. No time limit, no pass or fail, a full report after every session." />

      <section>
        <SectionTitle n={1} title="Choose your field" sub="Each field has its own skills round and question bank." />
        <div className="stagger mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.fields.map((f, i) => {
            const Icon = FIELD_ICON[f.key] || BookOpen
            const on = form.field === f.key
            return (
              <button key={f.key} type="button" aria-pressed={on} onClick={() => !on && set({ field: f.key, role: f.roles[0] })}
                className={`skill-tile group ${on ? 'skill-tile-on' : ''}`}>
                <span className={`icon-box transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${TONES[i % TONES.length]}`}><Icon size={19} /></span>
                <span className="min-w-0 text-left">
                  <span className="block font-display text-[15px] font-bold text-slate-900">{f.label}</span>
                  <span className="block text-xs text-slate-500">{FIELD_DESC[f.key] || `${f.roles.length} roles`}</span>
                </span>
                {on && <span className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Check size={12} strokeWidth={3} /></span>}
              </button>
            )
          })}
        </div>
        <div className="mt-4">
          <div className="label">Role</div>
          <Chips k="role" options={field.roles} />
        </div>
      </section>

      <section>
        <SectionTitle n={2} title="Pick a session" sub="Swipe or use the arrows to see every round." />
        <Carousel>
          {sessions.map((s, i) => {
            const on = isOn(s)
            return (
              <button key={`${s.round}-${s.kind}`} type="button" aria-pressed={on} onClick={() => pick(s)}
                className={`session-card ${TINTS[i % TINTS.length]} ${on ? 'session-card-on' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <span className={`icon-box ${TONES[i % TONES.length]}`}><s.Icon size={19} /></span>
                  {on
                    ? <span className="pill bg-brand px-2.5 py-1 text-white shadow-sm"><Check size={12} strokeWidth={3} />Selected</span>
                    : s.badge && <span className="pill bg-white/70 text-slate-600 ring-1 ring-inset ring-slate-200">{s.badge}</span>}
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                <span className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                  <Clock size={13} />about {minutes(s)} min
                </span>
              </button>
            )
          })}
        </Carousel>
      </section>

      <section>
        <SectionTitle n={3} title="Fine-tune it" sub="Company style, difficulty, length and your interviewer." />
        <div className="card mt-4 grid gap-6 p-6 lg:grid-cols-2">
          <div className="space-y-5">
            <div><label className="label">Company style</label>
              <select className="input" value={form.company} onChange={(e) => set({ company: e.target.value })}>{catalog.companies.map((c) => <option key={c}>{c}</option>)}</select>
              <p className="mt-1 text-xs text-slate-400">Questions are written in the public style of the company. Not affiliated with any company.{!catalog.ai_enabled && ' Company-style questions need the AI key, so common questions are used for now.'}</p>
            </div>
            <div><label className="label">Difficulty</label><Chips k="difficulty" options={catalog.difficulties} label={(d) => d[0].toUpperCase() + d.slice(1)} /></div>
            <div><label className="label">Number of questions</label><Chips k="count" options={counts} /></div>
          </div>
          <div><StyleOptions form={form} set={set} /></div>
        </div>
      </section>

      <div className="glow-ring flex flex-wrap items-center gap-4 rounded-2xl bg-white/85 p-4 pl-5 shadow-lift backdrop-blur">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Your session</div>
          <div className="truncate font-display font-bold text-slate-900">
            {current.title} · {form.role || 'Pick a role'} · {form.difficulty[0].toUpperCase() + form.difficulty.slice(1)} · {form.count} question{form.count === 1 ? '' : 's'}
          </div>
          {err && <p className="mt-1 text-sm text-red-600">{err}</p>}
        </div>
        <button className="btn px-6 py-2.5 text-[15px]" onClick={start} disabled={busy || !form.role}>{busy ? 'Preparing questions…' : <><Play size={15} />Start practice</>}</button>
      </div>
    </div>
  )
}

function SectionTitle({ n, title, sub }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xs font-bold text-white shadow-sm">{n}</span>
      <div>
        <h2 className="text-lg font-bold leading-tight">{title}</h2>
        {sub && <p className="text-sm text-slate-500">{sub}</p>}
      </div>
    </div>
  )
}

/** A horizontal row of cards with arrow buttons and page dots. Scrolls natively, so touch and trackpad work too. */
function Carousel({ children }) {
  const ref = useRef(null)
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(1)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const p = Math.max(1, Math.ceil((el.scrollWidth - 4) / el.clientWidth))
      setPages(p)
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
      setPage(atEnd ? p - 1 : Math.round(el.scrollLeft / el.clientWidth))
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => { el.removeEventListener('scroll', measure); window.removeEventListener('resize', measure) }
  }, [children])
  const go = (p) => ref.current?.scrollTo({ left: Math.max(0, p) * ref.current.clientWidth, behavior: 'smooth' })
  return (
    <div className="mt-4">
      <div ref={ref} className="carousel stagger -mx-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-2 pb-8 pt-1">{children}</div>
      {pages > 1 && (
        <div className="-mt-3 flex items-center justify-center gap-4">
          <button type="button" className="carousel-arrow" onClick={() => go(page - 1)} disabled={page === 0} aria-label="Previous sessions"><ChevronLeft size={18} /></button>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} type="button" onClick={() => go(i)} aria-label={`Show page ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${i === page ? 'w-7 bg-brand' : 'w-2 bg-slate-300 hover:bg-slate-400'}`} />
            ))}
          </div>
          <button type="button" className="carousel-arrow" onClick={() => go(page + 1)} disabled={page >= pages - 1} aria-label="More sessions"><ChevronRight size={18} /></button>
        </div>
      )}
    </div>
  )
}
