import React, { useEffect, useState } from 'react'
import { useAuth, useToast } from '../App'
import { dataService } from '../lib/dataService'

const CLASSIF = {
  VA: 'badge-teal',
  NVA: 'badge-amber',
  NNVA: 'badge-ink',
}

const FREQ_OPTIONS = ['Diario', 'Semanal', 'Quinzenal', 'Mensal', 'Trimestral', 'Sob demanda']

const EMPTY = {
  nome: '',
  descricao: '',
  frequencia: '',
  responsavel: '',
  destinatarios: '',
  ferramentas: '',
  tempo_producao_horas: '',
  fonte_dados: '',
  classificacao: 'NNVA',
  observacoes: '',
}

export default function Processos() {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  async function load() {
    const { data } = await dataService.list('processos')
    setItems(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  function set(field, value) {
    setForm(current => ({ ...current, [field]: value }))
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
      toast('Informe o nome do processo.', 'error')
      return
    }

    setSaving(true)
    const payload = {
      ...form,
      user_id: user?.id,
      tempo_producao_horas: form.tempo_producao_horas === '' ? null : Number(form.tempo_producao_horas),
    }

    const { error } = await dataService.upsert('processos', payload, editing)
    setSaving(false)

    if (error) {
      toast('Nao foi possivel salvar o processo.', 'error')
      return
    }

    toast(editing ? 'Processo atualizado.' : 'Processo cadastrado.')
    closeModal()
    load()
  }

  async function remove(id) {
    if (!window.confirm('Excluir este processo?')) return
    const { error } = await dataService.remove('processos', id)
    if (error) {
      toast('Nao foi possivel excluir.', 'error')
      return
    }
    toast('Processo removido.')
    load()
  }

  const filtered = items.filter(item => {
    const term = search.toLowerCase()
    return item.nome.toLowerCase().includes(term) || (item.responsavel || '').toLowerCase().includes(term)
  })

  const totalHoras = items.reduce((sum, item) => sum + (Number(item.tempo_producao_horas) || 0), 0)
  const nvaShare = items.length ? Math.round((items.filter(item => item.classificacao === 'NVA').length / items.length) * 100) : 0
  const biggestManual = [...items].sort((a, b) => (Number(b.tempo_producao_horas) || 0) - (Number(a.tempo_producao_horas) || 0))[0]

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Diagnostico do processo</h2>
          <p>Inventario AS-IS dos processos, rotinas e controles da area, com foco em tempo, valor e pontos de desperdicio.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>Novo processo</button>
      </div>

      <div className="dashboard-grid dashboard-grid-bottom">
        <section className="card card-section tone-sand">
          <div className="section-label">Como conduzir</div>
          <h3>Checklist do mapeamento</h3>
          <ul className="clean-list compact-list">
            <li>Mapeie origem, transformacao, validacao e distribuicao.</li>
            <li>Classifique cada etapa em VA, NNVA ou NVA.</li>
            <li>Quantifique horas, esperas, retrabalho e dependencia de pessoas-chave.</li>
            <li>Identifique sistemas, planilhas e interfaces manuais.</li>
          </ul>
        </section>

        <section className="card card-section tone-ink">
          <div className="section-label">Leitura rapida</div>
          <h3>Onde a automacao tende a gerar mais valor</h3>
          <ul className="clean-list compact-list">
            <li>{biggestManual ? `Maior carga manual: ${biggestManual.nome}` : 'Cadastre os processos para ver a maior carga manual.'}</li>
            <li>{items.length ? `${nvaShare}% do inventario esta classificado como NVA.` : 'Sem base suficiente para medir NVA.'}</li>
            <li>{items.length ? `${totalHoras.toFixed(1)}h totais por ciclo mapeado.` : 'Quantifique o tempo de execucao de cada processo.'}</li>
          </ul>
        </section>
      </div>

      <div className="grid-3">
        <article className="stat-card">
          <div className="stat-label">Processos mapeados</div>
          <div className="stat-value" style={{ color: 'var(--teal-strong)' }}>{items.length}</div>
          <div className="stat-sub">escopo atual do piloto</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Toque manual</div>
          <div className="stat-value" style={{ color: 'var(--amber-strong)' }}>{totalHoras.toFixed(1)}h</div>
          <div className="stat-sub">soma de tempo por ciclo</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">NVA identificado</div>
          <div className="stat-value" style={{ color: 'var(--copper)' }}>{nvaShare}%</div>
          <div className="stat-sub">oportunidade de eliminacao de desperdicio</div>
        </article>
      </div>

      <div className="toolbar-row">
        <input
          className="input"
          placeholder="Buscar por nome ou responsavel..."
          value={search}
          onChange={event => setSearch(event.target.value)}
        />
      </div>

      {loading ? (
        <div className="loading-block"><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">+</div>
          <h3>{items.length ? 'Nenhum resultado para a busca.' : 'Nenhum processo cadastrado ainda.'}</h3>
          <p>{items.length ? 'Ajuste o termo pesquisado.' : 'Comece pelo inventario dos principais processos e rotinas da area.'}</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Processo</th>
                <th>Frequencia</th>
                <th>Responsavel</th>
                <th>Tempo</th>
                <th>Ferramentas</th>
                <th>Classificacao</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.nome}</strong>
                    <div className="cell-subtext">{item.destinatarios || item.descricao || 'Sem descricao adicional.'}</div>
                  </td>
                  <td>{item.frequencia || '-'}</td>
                  <td>{item.responsavel || '-'}</td>
                  <td>{item.tempo_producao_horas ? `${item.tempo_producao_horas}h` : '-'}</td>
                  <td>{item.ferramentas || '-'}</td>
                  <td>
                    <span className={`badge ${CLASSIF[item.classificacao] || 'badge-soft'}`}>{item.classificacao || 'Nao classificado'}</span>
                  </td>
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
      )}

      {modal && (
        <div className="modal-overlay" onClick={event => event.target === event.currentTarget && closeModal()}>
          <div className="modal modal-lg">
            <h2>{editing ? 'Editar processo' : 'Novo processo'}</h2>
            <p className="modal-sub">Registre os dados necessarios para medir esforco, valor e potencial de automacao.</p>

            <div className="grid-2">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="label">Nome do processo</label>
                <input className="input" value={form.nome} onChange={event => set('nome', event.target.value)} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="label">Descricao</label>
                <textarea className="input" rows={2} value={form.descricao} onChange={event => set('descricao', event.target.value)} />
              </div>
              <div className="form-group">
                <label className="label">Frequencia</label>
                <select className="input" value={form.frequencia} onChange={event => set('frequencia', event.target.value)}>
                  <option value="">Selecione</option>
                  {FREQ_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Responsavel</label>
                <input className="input" value={form.responsavel} onChange={event => set('responsavel', event.target.value)} />
              </div>
              <div className="form-group">
                <label className="label">Destinatarios</label>
                <input className="input" value={form.destinatarios} onChange={event => set('destinatarios', event.target.value)} />
              </div>
              <div className="form-group">
                <label className="label">Ferramentas</label>
                <input className="input" value={form.ferramentas} onChange={event => set('ferramentas', event.target.value)} />
              </div>
              <div className="form-group">
                <label className="label">Tempo de execucao (h)</label>
                <input className="input" type="number" min="0" step="0.5" value={form.tempo_producao_horas} onChange={event => set('tempo_producao_horas', event.target.value)} />
              </div>
              <div className="form-group">
                <label className="label">Fonte de dados</label>
                <input className="input" value={form.fonte_dados} onChange={event => set('fonte_dados', event.target.value)} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="label">Classificacao lean</label>
                <div className="chip-row">
                  {['VA', 'NNVA', 'NVA'].map(option => (
                    <button
                      key={option}
                      type="button"
                      className={`badge ${form.classificacao === option ? CLASSIF[option] || 'badge-soft' : 'badge-soft'}`}
                      onClick={() => set('classificacao', option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="label">Observacoes</label>
                <textarea className="input" rows={3} value={form.observacoes} onChange={event => set('observacoes', event.target.value)} />
              </div>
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