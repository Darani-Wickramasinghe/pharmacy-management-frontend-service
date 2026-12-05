// Turns a generated report into a CSV file or a PDF file.

function clean(text) {
  // Intl adds non-breaking spaces; the PDF font cannot draw them.
  return String(text).replace(/\u00a0/g, ' ')
}

function fileName(report, extension) {
  const slug = report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return `${slug}-${new Date().toISOString().slice(0, 10)}.${extension}`
}

function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function exportCsv(report) {
  const escape = (value) =>
    `"${clean(value).replace(/"/g, '""')}"`

  const lines = [
    escape(report.title),
    escape(report.subtitle),
    '',
    ...report.summary.map((s) => `${escape(s.label)},${escape(s.value)}`),
    '',
    report.columns.map(escape).join(','),
    ...report.rows.map((row) => row.map(escape).join(',')),
  ]

  download(
    new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
    fileName(report, 'csv'),
  )
}

export async function exportPdf(report, appName) {
  // Loaded only when needed so the main bundle stays small.
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default

  const doc = new jsPDF({ unit: 'pt', format: 'a4' })

  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text(clean(appName), 40, 48)

  doc.setFontSize(13)
  doc.text(clean(report.title), 40, 72)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(100)
  doc.text(clean(report.subtitle), 40, 88)

  let y = 108

  if (report.summary.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'plain',
      body: report.summary.map((s) => [clean(s.label), clean(s.value)]),
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: {
        0: { textColor: 100, cellWidth: 200 },
        1: { fontStyle: 'bold' },
      },
      margin: { left: 40, right: 40 },
    })
    y = doc.lastAutoTable.finalY + 16
  }

  autoTable(doc, {
    startY: y,
    head: [report.columns.map(clean)],
    body: report.rows.map((row) => row.map(clean)),
    headStyles: { fillColor: [11, 111, 184] },
    styles: { fontSize: 9 },
    margin: { left: 40, right: 40 },
  })

  doc.save(fileName(report, 'pdf'))
}
