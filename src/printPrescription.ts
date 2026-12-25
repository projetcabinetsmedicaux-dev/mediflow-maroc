export function printModernPrescription(params: {
  title: string;
  cabinetName: string;
  specialty: string;
  address?: string;
  city?: string;
  phone?: string;
  headerNotes?: string;
  accentColor?: string;
  dateLabel: string;
  patientName: string;
  patientCin?: string;
  patientInsurance?: string;
  teeth?: number[];
  content: string;
}): boolean {
  const win = window.open("", "_blank", "width=850,height=950");
  if (!win) return false;

  const accent = params.accentColor || "#0284C7";
  const esc = (s?: string) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const linesHtml = params.content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const isSection = line.startsWith("[") && line.endsWith("]");
      if (isSection) {
        return `<div class="section-tag">${esc(line.slice(1, -1))}</div>`;
      }
      return `<div class="rx-item"><span class="bullet">Rx</span><span>${esc(line)}</span></div>`;
    })
    .join("");

  win.document.write(`<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${esc(params.title)} - ${esc(params.patientName)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Roboto, Arial, sans-serif; color: #0f172a; background: #fff; padding: 28px 36px; }
    .top-bar { height: 8px; background: ${accent}; border-radius: 6px; margin-bottom: 20px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; }
    .doc-name { font-size: 22px; font-weight: 800; color: ${accent}; letter-spacing: -0.02em; }
    .doc-spec { font-size: 13px; font-weight: 700; color: #334155; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.04em; }
    .doc-notes { font-size: 11.5px; color: #475569; margin-top: 6px; line-height: 1.45; white-space: pre-line; }
    .contact-box { text-align: right; font-size: 12px; color: #475569; line-height: 1.5; }
    .patient-card { margin-top: 18px; background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid ${accent}; border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    .patient-name { font-size: 15px; font-weight: 700; color: #0f172a; }
    .patient-meta { font-size: 12px; color: #64748b; margin-top: 2px; }
    .doc-title { text-align: center; margin: 22px 0 16px; font-size: 17px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: ${accent}; }
    .teeth-badge { background: #eff6ff; color: #1e40af; padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; margin-bottom: 14px; display: inline-block; }
    .rx-body { min-height: 360px; display: flex; flex-direction: column; gap: 10px; }
    .section-tag { margin-top: 10px; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: ${accent}; border-bottom: 1px dashed #cbd5e1; padding-bottom: 3px; }
    .rx-item { display: flex; align-items: flex-start; gap: 10px; font-size: 14px; line-height: 1.5; padding: 6px 0; }
    .bullet { background: ${accent}18; color: ${accent}; font-weight: 800; font-size: 11px; padding: 2px 7px; border-radius: 6px; margin-top: 2px; shrink: 0; }
    .footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-end; }
    .footer-note { font-size: 10.5px; color: #94a3b8; max-width: 340px; }
    .signature-box { text-align: center; min-width: 210px; }
    .signature-label { font-size: 12px; font-weight: 700; color: #334155; margin-bottom: 48px; }
    .signature-line { border-top: 1px dashed #94a3b8; font-size: 11px; color: #64748b; padding-top: 4px; }
    @media print { body { padding: 16px 24px; } }
  </style>
</head>
<body>
  <div class="top-bar"></div>
  <div class="header">
    <div>
      <div class="doc-name">${esc(params.cabinetName)}</div>
      <div class="doc-spec">${esc(params.specialty)}</div>
      ${params.headerNotes ? `<div class="doc-notes">${esc(params.headerNotes)}</div>` : ""}
    </div>
    <div class="contact-box">
      ${params.address ? `<div>${esc(params.address)}</div>` : ""}
      ${params.city ? `<div>${esc(params.city)}</div>` : ""}
      ${params.phone ? `<div><strong>Tél :</strong> ${esc(params.phone)}</div>` : ""}
    </div>
  </div>

  <div class="patient-card">
    <div>
      <div class="patient-name">Patient(e) : ${esc(params.patientName)}</div>
      <div class="patient-meta">
        ${params.patientCin ? `CIN : ${esc(params.patientCin)} • ` : ""}
        Couverture : ${esc(params.patientInsurance || "Non renseignée")}
      </div>
    </div>
    <div class="patient-meta"><strong>Date :</strong> ${esc(params.dateLabel)}</div>
  </div>

  <div class="doc-title">${esc(params.title)}</div>

  ${params.teeth && params.teeth.length > 0 ? `<div class="teeth-badge">Dents concernées : ${params.teeth.join(", ")}</div>` : ""}

  <div class="rx-body">
    ${linesHtml}
  </div>

  <div class="footer">
    <div class="footer-note">Document médical généré électroniquement via MediFlow Maroc.</div>
    <div class="signature-box">
      <div class="signature-label">Cachet et signature du praticien</div>
      <div class="signature-line">${esc(params.cabinetName)}</div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
  win.document.close();
  return true;
}
