import React, { useEffect, useState } from 'react'
import { useAuth, useToast } from '../App'
import { dataService } from '../lib/dataService'
import { ROADMAP_GOVERNANCE } from '../lib/methodology'

const HORIZONS = [
  {
    val: 'h1',
    label: 'Horizonte 1',
    meta: '0 a 3 meses - quick wins e estabilizacao do processo',
    badge: 'badge-teal',
  },
  {
    val: 'h2',
    label: 'Horizonte 2',
    meta: '3 a 9 meses - automacoes core e padronizacao',
    badge: 'badge-ink',
  },
  {
    val: 'h3',
    label: 'Horizonte 3',
    meta: '9 a 18 meses - escala, inteligencia e governanca',
    badge: 'badge-amber',
  },
]

const STATUS = [
  { val: 'planejado', label: 'Planejado' },
  { val: 'em_andamento', label: 'Em andamento' },
  { val: 'concluido', label: 'Concluido' },
]

const EMPTY = {
  nome: '',
  descricao: '',
  horizonte: 'h1',
  status: 'planejado',
  mes_inicio: '',
  mes_fim: '',
  responsavel: '',
  problema_id: '',
}

export default function Roadmap() {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState([])
  const [problemas, setProblemas] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  async function load() {
    const [iniciativas, backlog] = await Promise.all([
      dataService.list('iniciativas'),
      dataService.list('problemas'),
    ])

    setItems(iniciativas.data || [])
    setProblemas(backlog.data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  function set(field, value) {
    setForm(current => ({ ...current, [field]: value }))
  }

  function openNew(horizonte = 'h1') {
    setForm({ ...EMPTY, horizonte })
    setEditing(null)
    setModal(true)
  }

  function openEdit(item) {
    setForm({ ...EMPTY, ...item, problema_id: item.problema_id || '' })
    setEditing(item.id)
    setModal(true)
  }

  function closeModal() {
    setModal(false)
    setEditing(null)
  }

  async function save() {
    if (!form.nome.trim()) {
      toast('Informe a iniciativa.', 'error')
      return
    }

    setSaving(true)
    const payload = {
      ...form,
      user_id: user?.id,
      problema_id: form.problema_id || null,
      mes_inicio: form.mes_inicio === '' ? null : Number(form.mes_inicio),
      mes_fim: form.mes_fim === '' ? null : Number(form.mes_fim),
    }

    const { error } = await dataService.upsert('iniciativas', payload, editing)
    setSaving(false)

    if (error) {
      toast('Nao foi possivel salvar a iniciativa.', 'error')
      return
    }

    toast(editing ? 'Iniciativa atualizada.' : 'Iniciativa adicionada ao roadmap.')
    closeModal()
    load()
  }

  async function remove(id) {
    if (!window.confirm('Excluir esta iniciativa?')) return
    const { error } = await dataService.remove('iniciativas', id)
    if (error) {
      toast('Nao foi possivel excluir.', 'error')
      return
    }
    toast('Iniciativa removida.')
    load()
  }

  async function cycleStatus(item) {
    const order = ['planejado', 'em_andamento', 'concluido']
    const next = order[(order.indexOf(item.status) + 1) % order.length]
    await dataService.upsert('iniciativas', { ...item, status: next, user_id: user?.id }, item.id)
    load()
  }

  const progress = items.length
    ? Math.round(((items.filter(item => item.status === 'concluido').length + items.filter(item => item.status === 'em_andamento').length * 0.5) / items.length) * 100)
    : 0

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Roadmap e pipeline</h2>
          <p>Transforme o backlog priorizado em uma agenda executavel, com patrocinio, ritmo e horizonte claro.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openNew()}>Nova iniciativa</button>
      </div>

      <section className="hero-panel compact-hero">
        <div>
          <div className="eyebrow">Governanca do piloto</div>
          <h3>Roadmap em ondas, nao em lista solta de ideias.</h3>
          <p>Use horizontes para separar ganhos rapidos, estruturacao do core e escalabilidade futura.</p>
        </div>
        <div className="hero-aside">
          <div className="mini-stat">
            <span>Progresso</span>
            <strong>{progress}%</strong>
          </div>
          <div className="mini-stat">
            <span>Pipeline</span>
            <strong>{items.length}</strong>
          </div>
        </div>
      </section>

      <div className="dashboard-grid dashboard-grid-bottom">
        <section className="card card-section tone-teal">
          <div className="section-label">Rituais recomendados</div>
          <h3>Como sustentar o roadmap</h3>
          <ul className="clean-list compact-list">
            {ROADMAP_GOVERNANCE.map(item => <li key={item}>{item}</li>)}
          </ul>
        </section>
        <section className="card card-section tone-sand">
          <div className="section-label">Checklist da chefia</div>
          <h3>O que precisa estar claro</h3>
          <ul className="clean-list compact-list">
            <li>Quais dores entram primeiro e por que.</li>
            <li>Qual ganho sera medido em prazo, qualidade e capacidade.</li>
            <li>Quem decide, quem executa e como o risco sera acompanhado.</li>
          </ul>
        </section>
      </div>

      {loading ? (
        <div className="loading-block"><div className="spinner" /></div>
      ) : (
        HORIZONS.map(horizon => {
          const horizonItems = items.filter(item => item.horizonte === horizon.val)

          return (
            <section key={horizon.val} className="card card-section roadmap-lane">
              <div className="lane-header">
                <div>
                  <div className="chip-row">
                    <span className={`badge ${horizon.badge}`}>{horizon.label}</span>
                  </div>
                  <h3>{horizon.meta}</h3>
                </div>
                <button className="btn btn-ghost" onClick={() => openNew(horizon.val)}>Adicionar</button>
              </div>

              {horizonItems.length === 0 ? (
                <div className="empty-inline">Nenhuma iniciativa neste horizonte ainda.</div>
              ) : (
                <div className="list-stack">
                  {horizonItems.map(item => (
                    <article key={item.id} className="roadmap-item">
                      <button className={`status-dot status-${item.status}`} onClick={() => cycleStatus(item)} title="Trocar status" />
                      <div className="roadmap-copy">
                        <div className="roadmap-title-row">
                          <strong>{item.nome}</strong>
                          <span className="badge badge-soft">{STATUS.find(status => status.val === item.status)?.label || item.status}</span>
                        </div>
                        <p>{item.descricao || 'Sem descricao adicional.'}</p>
                        <div className="chip-row">
                          {item.responsavel && <span className="badge badge-soft">Responsavel: {item.responsavel}</span>}
                          {item.mes_inicio && item.mes_fim && <span className="badge badge-soft">Mes {item.mes_inicio} ao {item.mes_fim}</span>}
                          {item.problema_id && <span className="badge badge-soft">Vinculado ao backlog</span>}
                        </div>
                      </div>
                      <div className="table-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>Editar</button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove(item.id)}>Excluir</button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )
        })
      )}

      {modal && (
        <div className="modal-overlay" onClick={event => event.target === event.currentTarget && closeModal()}>
          <div className="modal modal-lg">
            <h2>{editing ? 'Editar iniciativa' : 'Nova iniciativa'}</h2>
            <p className="modal-sub">Conecte uma iniciativa a horizonte, dono e problema do backlog.</p>

            <div className="form-group">
              <label className="label">Nome</label>
              <input className="input" value={form.nome} onChange={event => set('nome', event.target.value)} />
            </div>
            <div className="form-group">
              <label className="label">Descricao</label>
              <textarea className="input" rows={3} value={form.descricao} onChange={event => set('descricao', event.target.value)} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="label">Horizonte</label>
                <select className="input" value={form.horizonte} onChange={event => set('horizonte', event.target.value)}>
                  {HORIZONS.map(horizon => <option key={horizon.val} value={horizon.val}>{horizon.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Status</label>
                <select className="input" value={form.status} onChange={event => set('status', event.target.value)}>
                  {STATUS.map(status => <option key={status.val} value={status.val}>{status.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Mes de inicio</label>
                <input className="input" type="number" min="1" max="18" value={form.mes_inicio} onChange={event => set('mes_inicio', event.target.value)} />
              </div>
              <div className="form-group">
                <label className="label">Mes de fim</label>
                <input className="input" type="number" min="1" max="18" value={form.mes_fim} onChange={event => set('mes_fim', event.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="label">Responsavel</label>
              <input className="input" value={form.responsavel} onChange={event => set('responsavel', event.target.value)} />
            </div>
            <div className="form-group">
              <label className="label">Problema associado</label>
              <select className="input" value={form.problema_id} onChange={event => set('problema_id', event.target.value)}>
                <option value="">Nenhum</option>
                {problemas.map(problem => <option key={problem.id} value={problem.id}>{problem.nome}</option>)}
              </select>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? <span className="spinner" style={{ width: 16, height: 16 }} /> : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
