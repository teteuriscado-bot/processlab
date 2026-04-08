import React, { useEffect, useState } from 'react'
import { useAuth, useToast } from '../App'
import { dataService } from '../lib/dataService'
import { PRIORITIZATION_CRITERIA } from '../lib/methodology'

const EMPTY = {
  nome: '',
  descricao: '',
  frequencia_score: 3,
  impacto_score: 3,
  viabilidade_score: 3,
  esforco_score: 3,
  risco_score: 3,
}

const DEFAULT_WEIGHTS = {
  frequencia: 4,
  impacto: 5,
  viabilidade: 4,
  esforco: 3,
  risco: 5,
}

function calculateScore(problem, weights) {
  const raw =
    Number(problem.frequencia_score) * weights.frequencia +
    Number(problem.impacto_score) * weights.impacto +
    Number(problem.viabilidade_score) * weights.viabilidade +
    Number(problem.esforco_score) * weights.esforco +
    Number(problem.risco_score) * weights.risco

  const maxRaw = 5 * (weights.frequencia + weights.impacto + weights.viabilidade + weights.esforco + weights.risco)
  return Math.round((raw / maxRaw) * 100)
}

function scoreTone(score) {
  if (score >= 85) return 'var(--teal-strong)'
  if (score >= 70) return 'var(--ink-strong)'
  if (score >= 55) return 'var(--amber-strong)'
  return 'var(--copper)'
}

function ScoreSlider({ label, value, onChange }) {
  const labels = ['Muito baixo', 'Baixo', 'Medio', 'Alto', 'Muito alto']

  return (
    <div className="score-slider">
      <div className="score-slider-head">
        <strong>{label}</strong>
        <span>{value} - {labels[value - 1]}</span>
      </div>
      <input type="range" min={1} max={5} value={value} onChange={event => onChange(Number(event.target.value))} />
    </div>
  )
}

export default function Priorizacao() {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS)

  async function load() {
    const { data } = await dataService.list('problemas')
    setItems(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  function set(field, value) {
    setForm(current => ({ ...current, [field]: value }))
  }

  function setWeight(field, value) {
    setWeights(current => ({ ...current, [field]: value }))
  }

  function openNew() {
    setForm(EMPTY)
    setEditing(null)
    setModal(true)
  }

  function openEdit(item) {
    setForm({ ...EMPTY, ...item })
    setEditing(item.id)
    setModal(true)
  }

  function closeModal() {
    setModal(false)
    setEditing(null)
  }

  async function save() {
    if (!form.nome.trim()) {
      toast('Informe o problema a ser priorizado.', 'error')
      return
    }

    setSaving(true)
    const payload = {
      ...form,
      user_id: user?.id,
      score_total: calculateScore(form, weights),
    }

    const { error } = await dataService.upsert('problemas', payload, editing)
    setSaving(false)

    if (error) {
      toast('Nao foi possivel salvar o problema.', 'error')
      return
    }

    toast(editing ? 'Problema atualizado.' : 'Problema priorizado.')
    closeModal()
    load()
  }

  async function remove(id) {
    if (!window.confirm('Excluir este problema?')) return
    const { error } = await dataService.remove('problemas', id)
    if (error) {
      toast('Nao foi possivel excluir.', 'error')
      return
    }
    toast('Problema removido.')
    load()
  }

  const ranked = [...items]
    .map(item => ({ ...item, score: calculateScore(item, weights) }))
    .sort((left, right) => right.score - left.score)

  const quickWins = ranked.filter(item => item.score >= 80)

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Priorizacao ponderada</h2>
          <p>Decida com criterio: impacto, frequencia, viabilidade, esforco e risco de manter o problema.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>Novo problema</button>
      </div>

      <div className="dashboard-grid dashboard-grid-bottom">
        <section className="card card-section tone-sand">
          <div className="section-label">Pesos da matriz</div>
          <h3>Ajuste conforme a estrategia do piloto</h3>
          <div className="weight-list">
            {PRIORITIZATION_CRITERIA.map(item => (
              <div key={item.key} className="weight-row">
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.description}</p>
                </div>
                <div className="weight-control">
                  <input type="range" min={1} max={5} value={weights[item.key]} onChange={event => setWeight(item.key, Number(event.target.value))} />
                  <span>{weights[item.key]}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card card-section tone-teal">
          <div className="section-label">Leitura executiva</div>
          <h3>Como explicar a priorizacao</h3>
          <ul className="clean-list compact-list">
            <li>Score alto significa dor recorrente com impacto relevante e boa chance de execucao.</li>
            <li>Esforco e invertido: nota alta significa implementacao mais simples.</li>
            <li>Quick wins acima de 80 podem entrar no horizonte 1 do roadmap.</li>
          </ul>
        </section>
      </div>

      <div className="grid-3">
        <article className="stat-card">
          <div className="stat-label">Problemas no backlog</div>
          <div className="stat-value" style={{ color: 'var(--ink-strong)' }}>{items.length}</div>
          <div className="stat-sub">gargalos qualificados</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Quick wins</div>
          <div className="stat-value" style={{ color: 'var(--teal-strong)' }}>{quickWins.length}</div>
          <div className="stat-sub">score atual acima de 80</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Maior prioridade</div>
          <div className="stat-value" style={{ color: 'var(--amber-strong)' }}>{ranked[0] ? ranked[0].score : 0}</div>
          <div className="stat-sub">{ranked[0] ? ranked[0].nome : 'Cadastre o primeiro problema'}</div>
        </article>
      </div>

      {loading ? (
        <div className="loading-block"><div className="spinner" /></div>
      ) : ranked.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">#</div>
          <h3>Nenhum problema priorizado.</h3>
          <p>Transforme as dores do diagnostico e das entrevistas em um backlog objetivo.</p>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Problema</th>
                  <th>Freq.</th>
                  <th>Impacto</th>
                  <th>Viab.</th>
                  <th>Esforco</th>
                  <th>Risco</th>
                  <th>Score</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((item, index) => (
                  <tr key={item.id}>
                    <td>#{index + 1}</td>
                    <td>
                      <strong>{item.nome}</strong>
                      <div className="cell-subtext">{item.descricao || 'Sem descricao adicional.'}</div>
                    </td>
                    <td>{item.frequencia_score}</td>
                    <td>{item.impacto_score}</td>
                    <td>{item.viabilidade_score}</td>
                    <td>{item.esforco_score}</td>
                    <td>{item.risco_score}</td>
                    <td><span className="score-pill" style={{ color: scoreTone(item.score) }}>{item.score}</span></td>
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>Editar</button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove(item.id)}>Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid-3">
            {ranked.slice(0, 3).map((item, index) => (
              <article key={item.id} className="card card-section rank-card">
                <div className="section-label">Prioridade {index + 1}</div>
                <h3>{item.nome}</h3>
                <p>{item.descricao || 'Sem descricao adicional.'}</p>
                <div className="rank-score" style={{ color: scoreTone(item.score) }}>{item.score}</div>
              </article>
            ))}
          </div>
        </>
      )}

      {modal && (
        <div className="modal-overlay" onClick={event => event.target === event.currentTarget && closeModal()}>
          <div className="modal modal-lg">
            <h2>{editing ? 'Editar problema' : 'Novo problema'}</h2>
            <p className="modal-sub">Avalie o problema de 1 a 5 em cada criterio.</p>

            <div className="form-group">
              <label className="label">Problema</label>
              <input className="input" value={form.nome} onChange={event => set('nome', event.target.value)} />
            </div>
            <div className="form-group">
              <label className="label">Descricao</label>
              <textarea className="input" rows={3} value={form.descricao} onChange={event => set('descricao', event.target.value)} />
            </div>

            <div className="grid-2">
              <ScoreSlider label="Frequencia" value={Number(form.frequencia_score)} onChange={value => set('frequencia_score', value)} />
              <ScoreSlider label="Impacto" value={Number(form.impacto_score)} onChange={value => set('impacto_score', value)} />
              <ScoreSlider label="Viabilidade" value={Number(form.viabilidade_score)} onChange={value => set('viabilidade_score', value)} />
              <ScoreSlider label="Esforco invertido" value={Number(form.esforco_score)} onChange={value => set('esforco_score', value)} />
              <ScoreSlider label="Risco de manter" value={Number(form.risco_score)} onChange={value => set('risco_score', value)} />
            </div>

            <div className="score-preview">
              <span>Score estimado com pesos atuais</span>
              <strong>{calculateScore(form, weights)}</strong>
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
