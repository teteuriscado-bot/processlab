function formatDate(isoString) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(isoString))
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function horizonLabel(value) {
  if (value === 'h1') return 'Horizonte 1'
  if (value === 'h2') return 'Horizonte 2'
  if (value === 'h3') return 'Horizonte 3'
  return value || '-'
}

function statusLabel(value) {
  if (value === 'planejado') return 'Planejado'
  if (value === 'em_andamento') return 'Em andamento'
  if (value === 'concluido') return 'Concluido'
  return value || '-'
}

function buildPrintHtml(summary) {
  const totalProcessos = summary.diagnosis.totalProcessos ?? summary.diagnosis.totalRelatorios ?? 0
  const processosHeadline = summary.headline.processos ?? summary.headline.relatorios ?? 0

  const topProblems = summary.priorities.length
    ? summary.priorities.map(item => `
      <tr>
        <td>${item.rank}</td>
        <td>${escapeHtml(item.nome)}</td>
        <td>${escapeHtml(item.descricao || '-')}</td>
        <td>${item.score}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="4">Nenhum problema priorizado ainda.</td></tr>'

  const roadmapRows = summary.roadmap.initiatives.length
    ? summary.roadmap.initiatives.map(item => `
      <tr>
        <td>${escapeHtml(item.nome)}</td>
        <td>${escapeHtml(horizonLabel(item.horizonte))}</td>
        <td>${escapeHtml(statusLabel(item.status))}</td>
        <td>${escapeHtml(item.periodo)}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="4">Nenhuma iniciativa no roadmap.</td></tr>'

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Resumo Executivo ProcessLab</title>
<style>
  body { font-family: Arial, sans-serif; margin: 32px; color: #20302c; }
  h1, h2, h3 { margin: 0 0 12px; }
  h1 { font-size: 28px; }
  h2 { font-size: 18px; margin-top: 28px; }
  p, li, td, th { font-size: 12px; line-height: 1.5; }
  .meta { color: #5c6e68; margin-bottom: 24px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 20px 0; }
  .card { border: 1px solid #d7ddd7; border-radius: 12px; padding: 12px; background: #f7faf8; }
  .label { text-transform: uppercase; font-size: 10px; color: #5c6e68; }
  .value { font-size: 24px; font-weight: bold; margin-top: 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #d7ddd7; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #eef4f2; }
  ul { margin: 8px 0 0 18px; padding: 0; }
  .footer { margin-top: 32px; color: #5c6e68; font-size: 11px; }
</style>
</head>
<body>
  <h1>Resumo Executivo do Piloto</h1>
  <div class="meta">Gerado em ${escapeHtml(formatDate(summary.generatedAt))}</div>

  <div class="grid">
    <div class="card"><div class="label">Processos</div><div class="value">${processosHeadline}</div></div>
    <div class="card"><div class="label">Horas manuais</div><div class="value">${summary.headline.totalHoras.toFixed(1)}h</div></div>
    <div class="card"><div class="label">Satisfacao</div><div class="value">${summary.headline.satisfaction}/5</div></div>
    <div class="card"><div class="label">Roadmap</div><div class="value">${summary.headline.roadmapProgress}%</div></div>
  </div>

  <h2>Mensagem executiva</h2>
  <ul>${summary.narrative.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>

  <h2>Diagnostico</h2>
  <p>Foram mapeados ${totalProcessos} processos, com ${summary.diagnosis.totalHoras.toFixed(1)}h de toque manual e ${summary.diagnosis.nvaShare}% do inventario classificado como NVA.</p>
  <p>Maior carga manual: ${escapeHtml(summary.diagnosis.largestManual?.nome || 'Nao identificado')}.</p>

  <h2>Top prioridades</h2>
  <table>
    <thead>
      <tr><th>#</th><th>Problema</th><th>Descricao</th><th>Score</th></tr>
    </thead>
    <tbody>${topProblems}</tbody>
  </table>

  <h2>Roadmap</h2>
  <table>
    <thead>
      <tr><th>Iniciativa</th><th>Horizonte</th><th>Status</th><th>Periodo</th></tr>
    </thead>
    <tbody>${roadmapRows}</tbody>
  </table>

  <div class="footer">Use a opcao "Salvar como PDF" na impressao para gerar o arquivo final.</div>
</body>
</html>`
}

function openPrintWindow(summary) {
  const popup = window.open('', '_blank', 'width=1100,height=780')
  if (!popup) {
    throw new Error('Nao foi possivel abrir a janela de impressao. Verifique o bloqueador de pop-up.')
  }

  popup.document.open()
  popup.document.write(buildPrintHtml(summary))
  popup.document.close()
  return popup
}

function readFileNameFromHeader(headerValue) {
  const match = /filename="?([^\"]+)"?/i.exec(headerValue || '')
  return match ? match[1] : 'ProcessLab-Resumo-Executivo.pptx'
}

export async function exportExecutivePdf(summary) {
  const popup = openPrintWindow(summary)
  popup.focus()
  popup.onload = () => popup.print()
  if (popup.document.readyState === 'complete') {
    popup.print()
  }
}

export async function exportExecutivePpt(summary) {
  const response = await fetch('/api/export/executive/pptx', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ summary }),
  })

  if (!response.ok) {
    let message = 'Nao foi possivel gerar o PPT executivo.'
    try {
      const payload = await response.json()
      message = payload.error || message
    } catch (error) {
      // Mantem a mensagem padrao.
    }
    throw new Error(message)
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = readFileNameFromHeader(response.headers.get('content-disposition'))
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.URL.revokeObjectURL(url)
}