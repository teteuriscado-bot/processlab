import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth, useToast } from '../App'
import { dataService } from '../lib/dataService'
import { exportExecutivePdf, exportExecutivePpt } from '../lib/executiveExport'
import { buildExecutiveSummary } from '../lib/executiveSummary'
import { KPI_LIBRARY, METHODOLOGY_PHASES, SUCCESS_FACTORS } from '../lib/methodology'

function formatPercent(value) {
  return `${Math.round(value)}%`
}

export default function Dashboard() {
  const navigate = useNavigate()
  const toast = useToast()
  const { mode } = useAuth()
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState({ pdf: false, ppt: false })
  const [data, setData] = useState({
    processos: [],
    entrevistas: [],
    problemas: [],
    iniciativas: [],
  })

  useEffect(() => {
    async function load() {
      const [processos, entrevistas, problemas, iniciativas] = await Promise.all([
        dataService.list('processos'),
        dataService.list('entrevistas'),
        dataService.list('problemas'),
        dataService.list('iniciativas'),
      ])

      setData({
        processos: processos.data || [],
        entrevistas: entrevistas.data || [],
        problemas: problemas.data || [],
        iniciativas: iniciativas.data || [],
      })
      setLoading(false)
    }

    load()
  }, [])

  const summary = useMemo(() => buildExecutiveSummary(data), [data])
  const scoredProblems = [...data.problemas].sort((a, b) => (Number(b.score_total) || 0) - (Number(a.score_total) || 0))

  const headlineMetrics = [
    {
      label: 'Processos mapeados',
      value: data.processos.length,
      note: `${summary.headline.totalHoras.toFixed(1)}h de toque manual estimado`,
      tone: 'var(--teal-strong)',
    },
    {
      label: 'Escuta ativa',
      value: data.entrevistas.length,
      note: `${summary.headline.satisfaction ? summary.headline.satisfaction.toFixed(1) : '0.0'}/5 de satisfacao media`,
      tone: 'var(--ink-strong)',
    },
    {
      label: 'Problemas priorizados',
      value: data.problemas.length,
      note: scoredProblems[0] ? `Top dor: ${scoredProblems[0].nome}` : 'Cadastre os gargalos mais relevantes',
      tone: 'var(--amber-strong)',
    },
    {
      label: 'Roadmap montado',
      value: `${summary.headline.roadmapProgress}%`,
      note: `${data.iniciativas.length} iniciativas em pipeline`,
      tone: 'var(--copper)',
    },
  ]

  async function handleExport(type) {
    try {
      setExporting(current => ({ ...current, [type]: true }))
      if (type === 'pdf') {
        await exportExecutivePdf(summary)
        toast('Janela de impressao aberta para gerar o PDF.')
      } else {
        await exportExecutivePpt(summary)
        toast('Arquivo PPTX gerado com sucesso.')
      }
    } catch (error) {
      toast(error.message || 'Nao foi possivel exportar o material executivo.', 'error')
    } finally {
      setExporting(current => ({ ...current, [type]: false }))
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Centro de comando do piloto</h2>
          <p>Diagnostico, priorizacao e pipeline de automacao para os processos da area.</p>
        </div>
        <div className="header-badges">
          <span className="badge badge-teal">Piloto em processos</span>
          <span className="badge badge-ink">{mode === 'cloud' ? 'Modo cloud' : mode === 'server' ? 'Servidor local seguro' : 'Modo piloto local'}</span>
        </div>
      </div>

      <section className="hero-panel">
        <div>
          <div className="eyebrow">Metodologia de gestao da inovacao</div>
          <h3>Estruture a conversa com a chefia antes de sair automatizando.</h3>
          <p>
            O site organiza o piloto em cinco movimentos: entender o processo atual, ouvir as pessoas, medir baseline,
            priorizar com criterios objetivos e transformar isso em um roadmap executivo.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => handleExport('pdf')} disabled={exporting.pdf || loading}>
              {exporting.pdf ? 'Preparando PDF...' : 'Exportar PDF executivo'}
            </button>
            <button className="btn btn-ghost" onClick={() => handleExport('ppt')} disabled={exporting.ppt || loading || mode !== 'server'}>
              {mode !== 'server' ? 'PPT requer servidor seguro' : exporting.ppt ? 'Gerando PPTX...' : 'Exportar PPT executivo'}
            </button>
          </div>
        </div>
        <div className="hero-aside">
          <div className="mini-stat">
            <span>Desperdicio NVA</span>
            <strong>{formatPercent(summary.headline.nvaShare || 0)}</strong>
          </div>
          <div className="mini-stat">
            <span>Satisfacao atual</span>
            <strong>{summary.headline.satisfaction ? summary.headline.satisfaction.toFixed(1) : '0.0'}/5</strong>
          </div>
          <div className="mini-stat">
            <span>Backlog prioritario</span>
            <strong>{summary.priorities.length}</strong>
          </div>
        </div>
      </section>

      <div className="grid-4">
        {headlineMetrics.map(metric => (
          <article key={metric.label} className="stat-card">
            <div className="stat-label">{metric.label}</div>
            <div className="stat-value" style={{ color: metric.tone }}>{loading ? '...' : metric.value}</div>
            <div className="stat-sub">{metric.note}</div>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="card card-section">
          <div className="section-head">
            <div>
              <div className="section-label">Pipeline metodologico</div>
              <h3>Como o piloto deve avancar</h3>
            </div>
          </div>
          <div className="phase-list">
            {METHODOLOGY_PHASES.map(phase => (
              <button key={phase.id} className="phase-card" onClick={() => navigate(phase.route)}>
                <div className="phase-index">{phase.number}</div>
                <div className="phase-copy">
                  <strong>{phase.title}</strong>
                  <p>{phase.description}</p>
                  <div className="chip-row">
                    {phase.outputs.map(output => (
                      <span key={output} className="badge badge-soft">{output}</span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="card card-section">
          <div className="section-head">
            <div>
              <div className="section-label">KPIs de sucesso</div>
              <h3>Indicadores para contar a historia certa</h3>
            </div>
          </div>
          <div className="insight-list">
            {KPI_LIBRARY.map(item => (
              <article key={item.title} className="insight-item">
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.why}</p>
                </div>
                <span>{item.formula}</span>
              </article>
            ))}
          </div>
        </section>
      </div>

      <div className="dashboard-grid dashboard-grid-bottom">
        <section className="card card-section tone-teal">
          <div className="section-label">Fatores criticos</div>
          <h3>O que faz o piloto ganhar tracao</h3>
          <ul className="clean-list">
            {SUCCESS_FACTORS.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="card card-section tone-amber">
          <div className="section-label">O que vai na exportacao</div>
          <h3>Pacote executivo pronto para apresentar</h3>
          <ul className="clean-list">
            <li>Resumo do diagnostico com baseline de horas e NVA.</li>
            <li>Leitura consolidada da escuta ativa e satisfacao.</li>
            <li>Top prioridades com score de decisao.</li>
            <li>Roadmap executivo por horizonte e status.</li>
          </ul>
        </section>
      </div>

      {mode !== 'cloud' && (
        <section className="callout callout-info">
          <strong>{mode === 'server' ? 'Servidor local seguro ativo.' : 'Modo piloto local ativo.'}</strong>
          <p>
            {mode === 'server'
              ? 'Voce ja pode gerar PDF e PPTX sem depender de servicos externos.'
              : 'O app ja funciona com persistencia no navegador para voce validar a metodologia. Quando quiser, rode o servidor local seguro para guardar dados reais e exportar o pacote executivo.'}
          </p>
        </section>
      )}
    </div>
  )
}