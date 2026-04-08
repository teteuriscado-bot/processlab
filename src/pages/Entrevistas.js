import React, { useEffect, useState } from 'react'
import { useAuth, useToast } from '../App'
import { dataService } from '../lib/dataService'
import { INTERVIEW_GUIDE } from '../lib/methodology'

const PERFIS = [
  { val: 'executor', label: 'Executor do processo', badge: 'badge-teal' },
  { val: 'cliente_interno', label: 'Cliente interno', badge: 'badge-ink' },
  { val: 'diretoria', label: 'Diretoria', badge: 'badge-amber' },
  { val: 'cliente_externo', label: 'Cliente externo', badge: 'badge-soft' },
]

const PERFIL_MAP = Object.fromEntries(PERFIS.map(item => [item.val, item]))

const EMPTY = {
  entrevistado: '',
  perfil: 'executor',
  data_entrevista: '',
  etapa_mais_tempo: '',
  atividade_repetitiva: '',
  onde_erros: '',
  info_dificil_obter: '',
  o_que_automatizar: '',
  entrega_no_prazo: 3,
  informacoes_confiaveis: 3,
  formato_adequado: 3,
  info_faltante: '',
  maior_frustracao: '',
  rotina_eliminaria: '',
  notas: '',
}

function StarRating({ value, onChange }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map(number => (
        <button key={number} type="button" className={`star-button ${number <= value ? 'active' : ''}`} onClick={() => onChange(number)}>
          {number}
        </button>
      ))}
    </div>
  )
}

export default function Entrevistas() {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [detail, setDetail] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [step, setStep] = useState(0)

  async function load() {
    const { data } = await dataService.list('entrevistas')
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
    setStep(0)
    setModal(true)
  }

  function openEdit(item) {
    setForm({ ...EMPTY, ...item })
    setEditing(item.id)
    setStep(0)
    setModal(true)
  }

  function closeModal() {
    setModal(false)
    setEditing(null)
  }

  async function save() {
    if (!form.entrevistado.trim()) {
      toast('Informe quem foi entrevistado.', 'error')
      return
    }

    setSaving(true)
    const { error } = await dataService.upsert('entrevistas', { ...form, user_id: user?.id }, editing)
    setSaving(false)

    if (error) {
      toast('Nao foi possivel salvar a entrevista.', 'error')
      return
    }

    toast(editing ? 'Entrevista atualizada.' : 'Entrevista registrada.')
    closeModal()
    load()
  }

  async function remove(id) {
    if (!window.confirm('Excluir esta entrevista?')) return
    const { error } = await dataService.remove('entrevistas', id)
    if (error) {
      toast('Nao foi possivel excluir.', 'error')
      return
    }
    toast('Entrevista removida.')
    load()
  }

  const avgSatisfaction = items.length
    ? items.reduce((sum, item) => sum + ((Number(item.entrega_no_prazo) + Number(item.informacoes_confiaveis) + Number(item.formato_adequado)) / 3), 0) / items.length
    : 0

  const profileCoverage = PERFIS.map(profile => ({
    ...profile,
    count: items.filter(item => item.perfil === profile.val).length,
  }))

  const isExecutor = form.perfil === 'executor'
  const isReceiver = ['cliente_interno', 'diretoria', 'cliente_externo'].includes(form.perfil)

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Escuta ativa</h2>
          <p>Registre entrevistas, surveys e evidencias de satisfacao para entender o processo pelo olhar das pessoas.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>Nova entrevista</button>
      </div>

      <div className="dashboard-grid dashboard-grid-bottom">
        <section className="card card-section tone-sand">
          <div className="section-label">Roteiro recomendado</div>
          <h3>Perguntas que destravam a descoberta</h3>
          <ul className="clean-list compact-list">
            {INTERVIEW_GUIDE.map(item => <li key={item}>{item}</li>)}
          </ul>
        </section>
        <section className="card card-section tone-teal">
          <div className="section-label">Amostragem</div>
          <h3>Garanta visoes complementares</h3>
          <ul className="clean-list compact-list">
            <li>Executores para detalhar gargalos reais do fluxo.</li>
            <li>Clientes internos para medir utilidade, clareza e prazo.</li>
            <li>Lideranca para explicitar prioridades e riscos do negocio.</li>
          </ul>
        </section>
      </div>

      <div className="grid-3">
        <article className="stat-card">
          <div className="stat-label">Entrevistas</div>
          <div className="stat-value" style={{ color: 'var(--ink-strong)' }}>{items.length}</div>
          <div className="stat-sub">base de escuta atual</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Satisfacao media</div>
          <div className="stat-value" style={{ color: 'var(--teal-strong)' }}>{avgSatisfaction ? avgSatisfaction.toFixed(1) : '0.0'}</div>
          <div className="stat-sub">escala de 1 a 5</div>
        </article>
        <article className="stat-card">
          <div className="stat-label">Perfis cobertos</div>
          <div className="chip-row" style={{ marginTop: 12 }}>
            {profileCoverage.filter(item => item.count > 0).map(item => (
              <span key={item.val} className={`badge ${item.badge}`}>{item.count} {item.label}</span>
            ))}
          </div>
        </article>
      </div>

      {loading ? (
        <div className="loading-block"><div className="spinner" /></div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">?</div>
          <h3>Nenhuma entrevista registrada.</h3>
          <p>Comece por quem executa o processo e por quem depende dele para decidir.</p>
        </div>
      ) : (
        <div className="list-stack">
          {items.map(item => {
            const profile = PERFIL_MAP[item.perfil]
            const itemSatisfaction = ((Number(item.entrega_no_prazo) + Number(item.informacoes_confiaveis) + Number(item.formato_adequado)) / 3).toFixed(1)
            const showSatisfaction = ['cliente_interno', 'diretoria', 'cliente_externo'].includes(item.perfil)

            return (
              <article key={item.id} className="card interview-card" onClick={() => setDetail(item)}>
                <div className="interview-card-main">
                  <div className="profile-avatar">{item.entrevistado.slice(0, 2).toUpperCase()}</div>
                  <div className="interview-copy">
                    <strong>{item.entrevistado}</strong>
                    <div className="chip-row">
                      <span className={`badge ${profile?.badge || 'badge-soft'}`}>{profile?.label || item.perfil}</span>
                      {item.data_entrevista && <span className="badge badge-soft">{item.data_entrevista}</span>}
                    </div>
                    <p>{item.notas || item.o_que_automatizar || item.maior_frustracao || 'Sem notas adicionais.'}</p>
                  </div>
                </div>
                <div className="interview-card-side">
                  {showSatisfaction && (
                    <div className="score-bubble">
                      <span>Satisfacao</span>
                      <strong>{itemSatisfaction}</strong>
                    </div>
                  )}
                  <div className="table-actions" onClick={event => event.stopPropagation()}>
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>Editar</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(item.id)}>Excluir</button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {detail && (
        <div className="modal-overlay" onClick={event => event.target === event.currentTarget && setDetail(null)}>
          <div className="modal modal-lg">
            <div className="detail-header">
              <div>
                <h2>{detail.entrevistado}</h2>
                <div className="chip-row">
                  <span className={`badge ${PERFIL_MAP[detail.perfil]?.badge || 'badge-soft'}`}>{PERFIL_MAP[detail.perfil]?.label || detail.perfil}</span>
                  {detail.data_entrevista && <span className="badge badge-soft">{detail.data_entrevista}</span>}
                </div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setDetail(null)}>Fechar</button>
            </div>

            <div className="detail-grid">
              {[
                ['Etapa mais demorada', detail.etapa_mais_tempo],
                ['Atividade repetitiva', detail.atividade_repetitiva],
                ['Onde ocorrem erros', detail.onde_erros],
                ['Informacao dificil de obter', detail.info_dificil_obter],
                ['O que automatizar primeiro', detail.o_que_automatizar],
                ['Informacao faltante', detail.info_faltante],
                ['Maior frustracao', detail.maior_frustracao],
                ['Rotina ou controle a eliminar', detail.rotina_eliminaria],
                ['Notas gerais', detail.notas],
              ].filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="detail-item">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={event => event.target === event.currentTarget && closeModal()}>
          <div className="modal modal-lg">
            <h2>{editing ? 'Editar entrevista' : 'Nova entrevista'}</h2>
            <p className="modal-sub">Capture dores operacionais e percepcao de valor com um roteiro estruturado.</p>

            <div className="stepper">
              {['Identificacao', 'Perguntas', 'Satisfacao'].map((label, index) => (
                <div key={label} className={`step-item ${step >= index ? 'active' : ''}`}>{label}</div>
              ))}
            </div>

            {step === 0 && (
              <div>
                <div className="form-group">
                  <label className="label">Entrevistado</label>
                  <input className="input" value={form.entrevistado} onChange={event => set('entrevistado', event.target.value)} />
                </div>
                <div className="form-group">
                  <label className="label">Perfil</label>
                  <div className="chip-row">
                    {PERFIS.map(profile => (
                      <button key={profile.val} type="button" className={`badge ${form.perfil === profile.val ? profile.badge : 'badge-soft'}`} onClick={() => set('perfil', profile.val)}>
                        {profile.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="label">Data</label>
                  <input className="input" type="date" value={form.data_entrevista} onChange={event => set('data_entrevista', event.target.value)} />
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                {isExecutor && (
                  <div className="grid-2">
                    {[
                      ['etapa_mais_tempo', 'Qual etapa consome mais tempo?'],
                      ['atividade_repetitiva', 'O que mais se repete manualmente?'],
                      ['onde_erros', 'Onde surgem erros ou retrabalho?'],
                      ['info_dificil_obter', 'Que dado e dificil obter?'],
                      ['o_que_automatizar', 'O que automatizaria primeiro?'],
                    ].map(([field, label]) => (
                      <div key={field} className="form-group">
                        <label className="label">{label}</label>
                        <textarea className="input" rows={3} value={form[field]} onChange={event => set(field, event.target.value)} />
                      </div>
                    ))}
                  </div>
                )}
                {isReceiver && (
                  <div className="grid-2">
                    {[
                      ['info_faltante', 'Que informacao costuma faltar?'],
                      ['maior_frustracao', 'Qual e a maior frustracao com o processo atual?'],
                      ['rotina_eliminaria', 'Qual rotina, controle ou planilha deixaria de existir sem fazer falta?'],
                    ].map(([field, label]) => (
                      <div key={field} className="form-group">
                        <label className="label">{label}</label>
                        <textarea className="input" rows={3} value={form[field]} onChange={event => set(field, event.target.value)} />
                      </div>
                    ))}
                  </div>
                )}
                <div className="form-group">
                  <label className="label">Notas gerais</label>
                  <textarea className="input" rows={3} value={form.notas} onChange={event => set('notas', event.target.value)} />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="rating-block">
                {[
                  ['entrega_no_prazo', 'As entregas do processo acontecem no prazo?'],
                  ['informacoes_confiaveis', 'As informacoes sao confiaveis?'],
                  ['formato_adequado', 'O formato atende a decisao?'],
                ].map(([field, label]) => (
                  <div key={field} className="rating-row">
                    <div>
                      <strong>{label}</strong>
                    </div>
                    <StarRating value={Number(form[field])} onChange={value => set(field, value)} />
                  </div>
                ))}
              </div>
            )}

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
              {step > 0 && <button className="btn btn-ghost" onClick={() => setStep(current => current - 1)}>Anterior</button>}
              {step < 2 ? (
                <button className="btn btn-primary" onClick={() => setStep(current => current + 1)}>Proximo</button>
              ) : (
                <button className="btn btn-primary" onClick={save} disabled={saving}>
                  {saving ? <span className="spinner" style={{ width: 16, height: 16 }} /> : 'Salvar entrevista'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}