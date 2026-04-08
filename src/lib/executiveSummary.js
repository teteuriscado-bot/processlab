function average(list, fields) {
  if (!list.length) return 0
  const total = list.reduce((sum, item) => {
    const fieldAverage = fields.reduce((acc, field) => acc + (Number(item[field]) || 0), 0) / fields.length
    return sum + fieldAverage
  }, 0)
  return total / list.length
}

function formatPercent(value, total) {
  if (!total) return 0
  return Math.round((value / total) * 100)
}

export function buildExecutiveSummary(data) {
  const processos = data.processos || data.relatorios || []
  const entrevistas = data.entrevistas || []
  const problemas = data.problemas || []
  const iniciativas = data.iniciativas || []

  const totalHoras = processos.reduce((sum, item) => sum + (Number(item.tempo_producao_horas) || 0), 0)
  const nvaCount = processos.filter(item => item.classificacao === 'NVA').length
  const retrabalhoProxy = problemas.filter(item => Number(item.risco_score) >= 4).length
  const satisfaction = average(entrevistas, ['entrega_no_prazo', 'informacoes_confiaveis', 'formato_adequado'])
  const rankedProblems = [...problemas].sort((a, b) => (Number(b.score_total) || 0) - (Number(a.score_total) || 0))
  const roadmap = [...iniciativas].sort((a, b) => (Number(a.mes_inicio) || 99) - (Number(b.mes_inicio) || 99))
  const roadmapProgress = iniciativas.length
    ? Math.round(((iniciativas.filter(item => item.status === 'concluido').length + iniciativas.filter(item => item.status === 'em_andamento').length * 0.5) / iniciativas.length) * 100)
    : 0

  const largestManual = [...processos].sort((a, b) => (Number(b.tempo_producao_horas) || 0) - (Number(a.tempo_producao_horas) || 0))[0] || null

  return {
    generatedAt: new Date().toISOString(),
    headline: {
      processos: processos.length,
      relatorios: processos.length,
      entrevistas: entrevistas.length,
      backlog: problemas.length,
      roadmapProgress,
      totalHoras,
      nvaShare: formatPercent(nvaCount, processos.length),
      satisfaction: Number(satisfaction.toFixed(1)),
      retrabalhoProxy,
    },
    diagnosis: {
      totalProcessos: processos.length,
      totalRelatorios: processos.length,
      totalHoras,
      nvaCount,
      nvaShare: formatPercent(nvaCount, processos.length),
      largestManual,
    },
    voiceOfCustomer: {
      totalEntrevistas: entrevistas.length,
      satisfaction,
      keyQuotes: entrevistas
        .map(item => item.notas || item.o_que_automatizar || item.maior_frustracao || item.info_faltante)
        .filter(Boolean)
        .slice(0, 3),
    },
    priorities: rankedProblems.slice(0, 5).map((item, index) => ({
      rank: index + 1,
      nome: item.nome,
      descricao: item.descricao || '',
      score: Number(item.score_total) || 0,
    })),
    roadmap: {
      progress: roadmapProgress,
      initiatives: roadmap.slice(0, 8).map(item => ({
        nome: item.nome,
        descricao: item.descricao || '',
        horizonte: item.horizonte,
        status: item.status,
        responsavel: item.responsavel || '-',
        periodo: item.mes_inicio && item.mes_fim ? `Mes ${item.mes_inicio} ao ${item.mes_fim}` : '-',
      })),
    },
    narrative: [
      `Foram mapeados ${processos.length} processos com ${totalHoras.toFixed(1)}h estimadas de toque manual por ciclo.`,
      `A escuta ativa consolidou ${entrevistas.length} entrevistas com satisfacao media de ${Number(satisfaction.toFixed(1))}/5.`,
      `O backlog priorizado possui ${problemas.length} problemas, com destaque para ${rankedProblems[0]?.nome || 'os gargalos ainda em consolidacao'}.`,
      `O roadmap atual indica ${roadmapProgress}% de maturidade do pipeline executivo.`,
    ],
  }
}