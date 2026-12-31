export function printModernPrescription(opts: {
  title: string
  cabinetName: string
  specialty?: string
  address?: string
  city?: string
  phone?: string
  headerNotes?: string
  accentColor?: string
  dateLabel: string
  patientName: string
  patientCin?: string
  patientInsurance?: string
  teeth?: string[]
  content: string
}) {
  const accent = opts.accentColor || '#0284c7'
  const lines = opts.content
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  const itemsHtml = lines
    .map((line, idx) => {
      const isTag = line.startsWith('[')
      return `<div class="rx-item">
        <div class="rx-num">${idx + 1}.</div>
        <div class="rx-text ${isTag ? 'rx-tag' : ''}">${line.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
      </div>`
    })
    .join('')

  const teethHtml =
    opts.teeth && opts.teeth.length > 0
      ? `<div class="teeth-box"><strong>Dents concernées :</strong> ${opts.teeth.join(', ')}</div>`
      : ''

  const win = window.open('', '_blank', 'width=850,height=980')
  if (!win) return false

  win.document.write(`<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${opts.title} - ${opts.patientName}</title>
  <style>
    @page {
      size: A5 portrait;
      margin: 10mm 10mm 15mm 10mm;
      @bottom-right {
        content: "Page " counter(page) " / " counter(pages);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 10px;
        font-weight: 700;
        color: #475569;
      }
      @bottom-left {
        content: "${opts.cabinetName.replace(/"/g, '\\"')}";
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 10px;
        color: #64748b;
      }
    }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      background: #fff;
    }
    .print-layout { width: 100%; border-collapse: collapse; }
    .print-layout > thead { display: table-header-group; }
    .print-layout > tfoot { display: table-footer-group; }

    .header-box {
      background: ${accent}10;
      border: 1px solid #cbd5e1;
      border-bottom: 2.5px solid ${accent};
      border-radius: 12px;
      padding: 14px 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 12px;
    }
    .doc-name { font-size: 17px; font-weight: 800; color: #0f172a; margin: 0; }
    .doc-sub { font-size: 11px; color: #475569; margin-top: 3px; line-height: 1.4; }
    .badge {
      background: ${accent};
      color: #fff;
      font-size: 10px;
      font-weight: 800;
      padding: 5px 10px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      white-space: nowrap;
    }

    .patient-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 14px;
      font-size: 12px;
      break-inside: avoid;
    }
    .p-label { color: #64748b; font-size: 10px; font-weight: 700; text-transform: uppercase; }
    .p-val { color: #0f172a; font-weight: 700; }

    .teeth-box {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1e3a8a;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12px;
      margin-bottom: 12px;
      break-inside: avoid;
    }

    .rx-list {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 8px 12px;
      margin-bottom: 12px;
    }
    .rx-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 8px 4px;
      border-bottom: 1px dashed #e2e8f0;
      font-size: 13px;
      line-height: 1.45;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .rx-item:last-child { border-bottom: none; }
    .rx-num { font-weight: 800; color: ${accent}; min-width: 18px; }
    .rx-text { font-weight: 600; color: #0f172a; }
    .rx-tag { color: #0369a1; font-weight: 700; }

    .footer-box {
      border-top: 1px dashed #cbd5e1;
      padding-top: 10px;
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 10px;
      color: #64748b;
    }
    .stamp {
      width: 170px;
      height: 66px;
      border: 1px dashed #94a3b8;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      color: #94a3b8;
    }

    @media screen {
      body { padding: 20px; background: #f1f5f9; }
      .print-layout { max-width: 580px; margin: 0 auto; background: #fff; padding: 18px; border-radius: 14px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    }
  </style>
</head>
<body>
  <table class="print-layout">
    <thead>
      <tr>
        <td>
          <div class="header-box">
            <div>
              <h1 class="doc-name">${opts.cabinetName}</h1>
              <div class="doc-sub">
                ${opts.specialty ? `${opts.specialty}<br/>` : ''}
                ${opts.address ? `${opts.address} — ` : ''}${opts.city || ''}<br/>
                ${opts.phone ? `Tél : ${opts.phone}` : ''}
                ${opts.headerNotes ? `<br/><em>${opts.headerNotes}</em>` : ''}
              </div>
            </div>
            <div class="badge">${opts.title}</div>
          </div>
        </td>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <div class="patient-box">
            <div><span class="p-label">Patient :</span> <span class="p-val">${opts.patientName}</span></div>
            <div><span class="p-label">Date :</span> <span class="p-val">${opts.dateLabel}</span></div>
            ${opts.patientCin ? `<div><span class="p-label">CIN :</span> <span class="p-val">${opts.patientCin}</span></div>` : ''}
            ${opts.patientInsurance ? `<div><span class="p-label">Couverture :</span> <span class="p-val">${opts.patientInsurance}</span></div>` : ''}
          </div>
          ${teethHtml}
          <div class="rx-list">
            ${itemsHtml}
          </div>
        </td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <td>
          <div class="footer-box">
            <div>Ordonnance médicale confidentielle.<br/>MediFlow Maroc — Conformité CNDP.</div>
            <div class="stamp">Cachet et signature</div>
          </div>
        </td>
      </tr>
    </tfoot>
  </table>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`)
  win.document.close()
  return true
}
