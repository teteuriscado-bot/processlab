import React, { useEffect, useMemo, useState } from 'react'
import { useAuth, useToast } from '../App'
import { dataService } from '../lib/dataService'

const EMPTY_LIDER = { nome: '', equipe: '', email: '' }
const EMPTY_UNIDADE = { nome: '', cliente: '', tipo: 'sonda', status: 'ativa' }
const EMPTY_JOB = { numero: '', descricao: '', unidade_id: '', lider_id: '', po: '', jpc: '', status: 'ativo' }
const EMPTY_COLABORADOR = {
  matricula: '',
  nome: '',
  funcao: '',
  cpf: '',
  sispat: '',
  regime: 'Offshore',
  cidade: '',
  telefone: '',
  email: '',
  aso_status: 'Apto',
  lider_id: '',
  equipe: '',
  fonte_cadastro: 'MiO',
}
const EMPTY_MOVIMENTACAO = {
  tipo: 'planejado',
  colaborador_id: '',
  unidade_id: '',
  job_id: '',
  lider_id: '',
  data_prevista: '',
  data_confirmada: '',
  status: 'planejado',
  observacao: '',
}

function sortByField(items, field = 'nome') {
  return [...items].sort((a, b) => String(a[field] || '').localeCompare(String(b[field] || ''), 'pt-BR'))
}

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('pt-BR')
}

function movementMoment(item) {
  return item.data_confirmada || item.data_prevista || item.created_at || ''
}

function buildCurrentStatusMap(movimentacoes) {
  const ordered = [...movimentacoes].sort((a, b) => new Date(movementMoment(b) || 0) - new Date(movementMoment(a) || 0))
  const statusMap = new Map()

  ordered.forEach(item => {
    if (!item.colaborador_id || statusMap.has(item.colaborador_id)) return
    let label = 'Planejado'
    if (item.tipo === 'embarque') label = item.status === 'cancelado' ? 'Cancelado' : 'Embarcado'
    if (item.tipo === 'desembarque') label = item.status === 'cancelado' ? 'Cancelado' : 'Em terra'
    if (item.status === 'confirmado') label = 'Confirmado'
    statusMap.set(item.colaborador_id, label)
  })

  return statusMap
}

function badgeTone(value) {
  if (value === 'Embarcado' || value === 'Confirmado' || value === 'Apto') return 'badge badge-teal'
  if (value === 'Cancelado' || value === 'Inapto') return 'badge badge-amber'
  return 'badge badge-ink'
}

function FormCard({ title, description, fields, form, onChange, onSubmit, saving, submitLabel }) {
  return (
    <form className="detail-item" onSubmit={onSubmit}>
      <strong>{title}</strong>
      <p className="cell-subtext">{description}</p>
      {fields.map(field => {
        const options = field.options || []
        return (
          <div className="form-group" key={field.name}>
            <label className="label">{field.label}</label>
            {field.type === 'select' ? (
              <select className="input" value={form[field.name] || ''} onChange={event => onChange(field.name, event.target.value)}>
                {(field.placeholder ? [{ label: field.placeholder, value: '' }] : []).concat(options).map(option => (
                  <option key={`${field.name}-${option.value}`} value={option.value}>{option.label}</option>
                ))}
              </select>
            ) : field.type === 'textarea' ? (
              <textarea className="input" value={form[field.name] || ''} onChange={event => onChange(field.name, event.target.value)} />
            ) : (
              <input
                className="input"
                type={field.type || 'text'}
                value={form[field.name] || ''}
                onChange={event => onChange(field.name, event.target.value)}
              />
            )}
          </div>
        )
      })}
      <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>{saving ? 'Salvando...' : submitLabel}</button>
    </form>
  )
}

export default function Operacao() {
  const { mode } = useAuth()
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState('')
  const [importingMio, setImportingMio] = useState(false)
  const [importPath, setImportPath] = useState('C:/Users/matheusriscado/Downloads/MiO.xlsx')
  const [data, setData] = useState({
    colaboradores: [],
    lideres: [],
    unidades: [],
    jobs: [],
    movimentacoes: [],
  })

  const [liderForm, setLiderForm] = useState(EMPTY_LIDER)
  const [unidadeForm, setUnidadeForm] = useState(EMPTY_UNIDADE)
  const [jobForm, setJobForm] = useState(EMPTY_JOB)
  const [colaboradorForm, setColaboradorForm] = useState(EMPTY_COLABORADOR)
  const [movimentacaoForm, setMovimentacaoForm] = useState(EMPTY_MOVIMENTACAO)

  useEffect(() => {
    async function load() {
      const [colaboradores, lideres, unidades, jobs, movimentacoes] = await Promise.all([
        dataService.list('colaboradores'),
        dataService.list('lideres'),
        dataService.list('unidades'),
        dataService.list('jobs'),
        dataService.list('movimentacoes'),
      ])

      setData({
        colaboradores: colaboradores.data || [],
        lideres: lideres.data || [],
        unidades: unidades.data || [],
        jobs: jobs.data || [],
        movimentacoes: movimentacoes.data || [],
      })
      setLoading(false)
    }

    load()
  }, [])

  const lideres = useMemo(() => sortByField(data.lideres), [data.lideres])
  const unidades = useMemo(() => sortByField(data.unidades), [data.unidades])
  const jobs = useMemo(() => sortByField(data.jobs, 'numero'), [data.jobs])
  const colaboradores = useMemo(() => sortByField(data.colaboradores), [data.colaboradores])
  const currentStatusMap = useMemo(() => buildCurrentStatusMap(data.movimentacoes), [data.movimentacoes])
  const latestMovements = useMemo(
    () => [...data.movimentacoes].sort((a, b) => new Date(movementMoment(b) || 0) - new Date(movementMoment(a) || 0)).slice(0, 8),
    [data.movimentacoes]
  )

  const leaderMap = useMemo(() => new Map(lideres.map(item => [item.id, item])), [lideres])
  const unitMap = useMemo(() => new Map(unidades.map(item => [item.id, item])), [unidades])
  const jobMap = useMemo(() => new Map(jobs.map(item => [item.id, item])), [jobs])
  const collaboratorMap = useMemo(() => new Map(colaboradores.map(item => [item.id, item])), [colaboradores])

  const summary = {
    lideres: lideres.length,
    unidades: unidades.filter(item => item.status === 'ativa').length,
    jobs: jobs.filter(item => item.status !== 'encerrado').length,
    embarcados: Array.from(currentStatusMap.values()).filter(value => value === 'Embarcado' || value === 'Confirmado').length,
  }

  useEffect(() => {
    const selectedJob = jobMap.get(movimentacaoForm.job_id)
    if (!selectedJob) return
    setMovimentacaoForm(current => ({
      ...current,
      unidade_id: current.unidade_id || selectedJob.unidade_id || '',
      lider_id: current.lider_id || selectedJob.lider_id || '',
    }))
  }, [movimentacaoForm.job_id, jobMap])

  useEffect(() => {
    const selectedColaborador = collaboratorMap.get(movimentacaoForm.colaborador_id)
    if (!selectedColaborador) return
    setMovimentacaoForm(current => ({
      ...current,
      lider_id: current.lider_id || selectedColaborador.lider_id || '',
    }))
  }, [movimentacaoForm.colaborador_id, collaboratorMap])

  async function reloadTable(table) {
    const result = await dataService.list(table)
    setData(current => ({ ...current, [table]: result.data || [] }))
  }

  async function saveTable(table, payload, resetForm, successMessage) {
    setSaving(table)
    const result = await dataService.upsert(table, payload)
    setSaving('')

    if (result.error) {
      toast(result.error.message || 'Nao foi possivel salvar.', 'error')
      return
    }

    await reloadTable(table)
    resetForm()
    toast(successMessage)
  }

  const selectOptions = {
    lideres: lideres.map(item => ({ value: item.id, label: item.nome })),
    unidades: unidades.map(item => ({ value: item.id, label: item.nome })),
    jobs: jobs.map(item => ({ value: item.id, label: `${item.numero} - ${item.descricao}` })),
    colaboradores: colaboradores.map(item => ({ value: item.id, label: item.nome })),
  }

  const forms = [
    {
      key: 'lideres',
      title: 'Lider',
      description: 'Base de responsaveis por equipe e pelo acompanhamento do embarque.',
      form: liderForm,
      setForm: setLiderForm,
      empty: EMPTY_LIDER,
      submitLabel: 'Salvar lider',
      validate: current => current.nome.trim(),
      success: 'Lider cadastrado com sucesso.',
      fields: [
        { name: 'nome', label: 'Nome' },
        { name: 'equipe', label: 'Equipe' },
        { name: 'email', label: 'E-mail' },
      ],
    },
    {
      key: 'unidades',
      title: 'Unidade',
      description: 'Cadastro das sondas, embarcacoes e demais frentes operacionais.',
      form: unidadeForm,
      setForm: setUnidadeForm,
      empty: EMPTY_UNIDADE,
      submitLabel: 'Salvar unidade',
      validate: current => current.nome.trim(),
      success: 'Unidade cadastrada com sucesso.',
      fields: [
        { name: 'nome', label: 'Nome' },
        { name: 'cliente', label: 'Cliente' },
        { name: 'tipo', label: 'Tipo', type: 'select', options: [{ value: 'sonda', label: 'Sonda' }, { value: 'navio', label: 'Navio' }, { value: 'plataforma', label: 'Plataforma' }, { value: 'outro', label: 'Outro' }] },
        { name: 'status', label: 'Status', type: 'select', options: [{ value: 'ativa', label: 'Ativa' }, { value: 'standby', label: 'Standby' }, { value: 'encerrada', label: 'Encerrada' }] },
      ],
    },
    {
      key: 'jobs',
      title: 'Job',
      description: 'Numero, descricao, unidade, PO e JPC para parar de preencher isso em varias abas.',
      form: jobForm,
      setForm: setJobForm,
      empty: EMPTY_JOB,
      submitLabel: 'Salvar job',
      validate: current => current.numero.trim() && current.descricao.trim(),
      success: 'Job cadastrado com sucesso.',
      fields: [
        { name: 'numero', label: 'Numero do job' },
        { name: 'descricao', label: 'Descricao' },
        { name: 'unidade_id', label: 'Unidade', type: 'select', placeholder: 'Selecione', options: selectOptions.unidades },
        { name: 'lider_id', label: 'Lider', type: 'select', placeholder: 'Selecione', options: selectOptions.lideres },
        { name: 'po', label: 'PO' },
        { name: 'jpc', label: 'JPC' },
        { name: 'status', label: 'Status', type: 'select', options: [{ value: 'ativo', label: 'Ativo' }, { value: 'planejado', label: 'Planejado' }, { value: 'encerrado', label: 'Encerrado' }] },
      ],
    },
    {
      key: 'colaboradores',
      title: 'Colaborador',
      description: 'Cadastro vindo do MiO com complemento de lider e equipe usados na operacao.',
      form: colaboradorForm,
      setForm: setColaboradorForm,
      empty: EMPTY_COLABORADOR,
      submitLabel: 'Salvar colaborador',
      validate: current => current.matricula.trim() && current.nome.trim(),
      success: 'Colaborador cadastrado com sucesso.',
      fields: [
        { name: 'matricula', label: 'Matricula' },
        { name: 'nome', label: 'Nome' },
        { name: 'funcao', label: 'Funcao' },
        { name: 'regime', label: 'Regime' },
        { name: 'cpf', label: 'CPF' },
        { name: 'sispat', label: 'SISPAT' },
        { name: 'cidade', label: 'Cidade' },
        { name: 'telefone', label: 'Telefone' },
        { name: 'email', label: 'E-mail' },
        { name: 'lider_id', label: 'Lider', type: 'select', placeholder: 'Selecione', options: selectOptions.lideres },
        { name: 'equipe', label: 'Equipe' },
        { name: 'fonte_cadastro', label: 'Fonte', type: 'select', options: [{ value: 'MiO', label: 'MiO' }, { value: 'Manual', label: 'Manual' }] },
        { name: 'aso_status', label: 'ASO off.', type: 'select', options: [{ value: 'Apto', label: 'Apto' }, { value: 'Pendente', label: 'Pendente' }, { value: 'Inapto', label: 'Inapto' }] },
      ],
    },
  ]

  async function handleFormSubmit(event, config) {
    event.preventDefault()
    if (!config.validate(config.form)) {
      toast('Preencha os campos obrigatorios antes de salvar.', 'error')
      return
    }

    await saveTable(config.key, config.form, () => config.setForm(config.empty), config.success)
  }

  async function handleMovementSubmit(event) {
    event.preventDefault()
    const selectedCollaborator = collaboratorMap.get(movimentacaoForm.colaborador_id)
    const currentStatus = currentStatusMap.get(movimentacaoForm.colaborador_id) || 'Sem lancamento'
    const requiresAllocation = movimentacaoForm.tipo === 'embarque' || movimentacaoForm.tipo === 'desembarque'

    if (!movimentacaoForm.colaborador_id || !movimentacaoForm.tipo) {
      toast('Selecione o colaborador e o tipo da movimentacao.', 'error')
      return
    }

    if (requiresAllocation && (!movimentacaoForm.job_id || !movimentacaoForm.unidade_id)) {
      toast('Para embarque ou desembarque, informe job e unidade.', 'error')
      return
    }

    if (!movimentacaoForm.data_prevista && !movimentacaoForm.data_confirmada) {
      toast('Informe pelo menos uma data para a movimentacao.', 'error')
      return
    }

    if (movimentacaoForm.tipo === 'embarque' && selectedCollaborator?.aso_status && selectedCollaborator.aso_status !== 'Apto') {
      toast('Nao e permitido embarcar colaborador sem ASO apto.', 'error')
      return
    }

    if (movimentacaoForm.tipo === 'embarque' && (currentStatus === 'Embarcado' || currentStatus === 'Confirmado')) {
      toast('Esse colaborador ja consta como embarcado na base operacional.', 'error')
      return
    }

    if (movimentacaoForm.tipo === 'desembarque' && (currentStatus === 'Em terra' || currentStatus === 'Sem lancamento')) {
      toast('Nao faz sentido registrar desembarque para quem nao esta embarcado.', 'error')
      return
    }

    await saveTable('movimentacoes', movimentacaoForm, () => setMovimentacaoForm(EMPTY_MOVIMENTACAO), 'Movimentacao registrada com sucesso.')
  }

  async function handleImportMio() {
    if (!importPath.trim()) {
      toast('Informe o caminho do MiO.xlsx.', 'error')
      return
    }

    setImportingMio(true)
    const result = await dataService.importMio(importPath.trim())
    setImportingMio(false)

    if (result.error) {
      toast(result.error.message || 'Nao foi possivel importar o MiO.', 'error')
      return
    }

    await reloadTable('colaboradores')
    toast(`MiO importado: ${result.data.imported} registros lidos, ${result.data.inserted} novos e ${result.data.updated} atualizados.`)
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Base operacional de embarque</h2>
          <p>O MiO entra como base de cadastro. O status real de embarque e desembarque passa a ser controlado aqui.</p>
        </div>
        <div className="header-badges">
          <span className="badge badge-teal">Fase 1 ativa</span>
          <span className="badge badge-ink">Cadastro mestre + operacao</span>
        </div>
      </div>

      <section className="hero-panel compact-hero">
        <div>
          <div className="eyebrow">Modelo recomendado</div>
          <h3>MiO como referencia de pessoas. Coordenador como fonte oficial da movimentacao.</h3>
          <p>Isso elimina a dependencia do atraso da logistica e reduz o retrabalho de preencher a mesma informacao em varios lugares.</p>
        </div>
        <div className="hero-aside">
          <div className="mini-stat"><span>Colaboradores</span><strong>{loading ? '...' : colaboradores.length}</strong></div>
          <div className="mini-stat"><span>Jobs ativos</span><strong>{loading ? '...' : summary.jobs}</strong></div>
          <div className="mini-stat"><span>Embarcados</span><strong>{loading ? '...' : summary.embarcados}</strong></div>
        </div>
      </section>

      <div className="grid-4">
        <article className="stat-card"><div className="stat-label">Lideres</div><div className="stat-value" style={{ color: 'var(--teal-strong)' }}>{loading ? '...' : summary.lideres}</div><div className="stat-sub">Responsaveis para preenchimento automatico.</div></article>
        <article className="stat-card"><div className="stat-label">Unidades ativas</div><div className="stat-value" style={{ color: 'var(--ink-strong)' }}>{loading ? '...' : summary.unidades}</div><div className="stat-sub">Sondas, navios e frentes operacionais.</div></article>
        <article className="stat-card"><div className="stat-label">Movimentacoes</div><div className="stat-value" style={{ color: 'var(--amber-strong)' }}>{loading ? '...' : data.movimentacoes.length}</div><div className="stat-sub">Historico lancado pela coordenacao.</div></article>
        <article className="stat-card"><div className="stat-label">Fonte MiO</div><div className="stat-value" style={{ color: 'var(--copper)' }}>{loading ? '...' : colaboradores.filter(item => item.fonte_cadastro === 'MiO').length}</div><div className="stat-sub">Cadastros sincronizaveis a partir do sistema mestre.</div></article>
      </div>

      <section className="callout callout-info">
        <strong>Importacao MiO</strong>
        <p>Use essa carga para atualizar o cadastro mestre de inspetores sem depender da planilha operacional.</p>
        <div className="hero-actions">
          <input className="input" style={{ minWidth: 320, flex: 1 }} value={importPath} onChange={event => setImportPath(event.target.value)} />
          <button className="btn btn-primary" type="button" onClick={handleImportMio} disabled={importingMio || mode !== 'server'}>
            {mode !== 'server' ? 'Importacao requer servidor seguro' : importingMio ? 'Importando MiO...' : 'Importar MiO'}
          </button>
        </div>
      </section>

      <section className="card card-section tone-sand">
        <div className="section-head">
          <div>
            <div className="section-label">Cadastro mestre</div>
            <h3>Entidades que deixam de viver escondidas na planilha</h3>
          </div>
        </div>
        <div className="grid-2">
          {forms.map(config => (
            <FormCard
              key={config.key}
              title={config.title}
              description={config.description}
              fields={config.fields}
              form={config.form}
              onChange={(name, value) => config.setForm(current => ({ ...current, [name]: value }))}
              onSubmit={event => handleFormSubmit(event, config)}
              saving={saving === config.key}
              submitLabel={config.submitLabel}
            />
          ))}
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card card-section tone-teal">
          <div className="section-head">
            <div>
              <div className="section-label">Movimentacao</div>
              <h3>Lancamento do coordenador</h3>
            </div>
          </div>
          <FormCard
            title="Registro operacional"
            description="Use esta rotina para embarque, desembarque e previsao. O job e o colaborador ja ajudam a preencher lider e unidade."
            fields={[
              { name: 'tipo', label: 'Tipo', type: 'select', options: [{ value: 'planejado', label: 'Planejado' }, { value: 'embarque', label: 'Embarque' }, { value: 'desembarque', label: 'Desembarque' }] },
              { name: 'status', label: 'Status', type: 'select', options: [{ value: 'planejado', label: 'Planejado' }, { value: 'confirmado', label: 'Confirmado' }, { value: 'concluido', label: 'Concluido' }, { value: 'cancelado', label: 'Cancelado' }] },
              { name: 'colaborador_id', label: 'Colaborador', type: 'select', placeholder: 'Selecione', options: selectOptions.colaboradores },
              { name: 'job_id', label: 'Job', type: 'select', placeholder: 'Selecione', options: selectOptions.jobs },
              { name: 'unidade_id', label: 'Unidade', type: 'select', placeholder: 'Selecione', options: selectOptions.unidades },
              { name: 'lider_id', label: 'Lider', type: 'select', placeholder: 'Selecione', options: selectOptions.lideres },
              { name: 'data_prevista', label: 'Data prevista', type: 'date' },
              { name: 'data_confirmada', label: 'Data confirmada', type: 'date' },
              { name: 'observacao', label: 'Observacao', type: 'textarea' },
            ]}
            form={movimentacaoForm}
            onChange={(name, value) => setMovimentacaoForm(current => ({ ...current, [name]: value }))}
            onSubmit={handleMovementSubmit}
            saving={saving === 'movimentacoes'}
            submitLabel="Registrar movimentacao"
          />
          <div className="callout callout-info" style={{ marginTop: 18 }}>
            <strong>Regra da Fase 1</strong>
            <p>O MiO informa quem existe. O app informa onde a pessoa esta de verdade e qual job ela atende.</p>
          </div>
        </section>

        <section className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Movimentacao</th>
                <th>Colaborador</th>
                <th>Job / Unidade</th>
                <th>Lider</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {latestMovements.length ? latestMovements.map(item => (
                <tr key={item.id}>
                  <td><strong>{item.tipo}</strong><div className="cell-subtext">{item.status}</div></td>
                  <td>{collaboratorMap.get(item.colaborador_id)?.nome || '-'}</td>
                  <td><strong>{jobMap.get(item.job_id)?.numero || '-'}</strong><div className="cell-subtext">{unitMap.get(item.unidade_id)?.nome || '-'}</div></td>
                  <td>{leaderMap.get(item.lider_id)?.nome || '-'}</td>
                  <td>{formatDate(movementMoment(item))}</td>
                </tr>
              )) : (
                <tr><td colSpan="5"><div className="empty-state" style={{ minHeight: 140 }}><div><div className="empty-icon">01</div><p>Nenhuma movimentacao registrada ainda.</p></div></div></td></tr>
              )}
            </tbody>
          </table>
        </section>
      </div>

      <section className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Colaborador</th>
              <th>Base mestre</th>
              <th>Lider</th>
              <th>Status</th>
              <th>Contato</th>
            </tr>
          </thead>
          <tbody>
            {colaboradores.length ? colaboradores.map(item => (
              <tr key={item.id}>
                <td><strong>{item.nome}</strong><div className="cell-subtext">{item.funcao || 'Funcao nao informada'}</div></td>
                <td><div>{item.matricula || '-'}</div><div className="cell-subtext">{item.fonte_cadastro || '-'}</div></td>
                <td><div>{leaderMap.get(item.lider_id)?.nome || '-'}</div><div className="cell-subtext">{item.equipe || leaderMap.get(item.lider_id)?.equipe || '-'}</div></td>
                <td><span className={badgeTone(currentStatusMap.get(item.id) || 'Sem lancamento')}>{currentStatusMap.get(item.id) || 'Sem lancamento'}</span><div className="cell-subtext"><span className={badgeTone(item.aso_status || 'Pendente')}>{item.aso_status || 'Pendente'}</span></div></td>
                <td><div>{item.email || '-'}</div><div className="cell-subtext">{item.telefone || '-'}</div></td>
              </tr>
            )) : (
              <tr><td colSpan="5"><div className="empty-state"><div><div className="empty-icon">MiO</div><p>Cadastre ou importe os inspetores para iniciar a base operacional.</p></div></div></td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}
