import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { MEDICAL_CATALOG } from './medicalCatalog'
import { money, payments, type Appointment, type Cabinet } from './data'
import { field, primary, secondary } from './ui'

type InvoiceLine = {
  id: string
  category: string
  label: string
  price: number
}

export function CheckoutModal({
  settling,
  cabinet,
  busy,
  notice,
  onConfirm,
}: {
  settling: Appointment
  cabinet: Cabinet
  busy: boolean
  notice: string
  onConfirm: (payment: string, totalAmount: number, detailsSummary: string) => Promise<void>
}) {
  const defaultFee = Number(settling.amount ?? cabinet.fee ?? 0)
  const [payment, setPayment] = useState<string>(payments[0])
  const [lines, setLines] = useState<InvoiceLine[]>([
    {
      id: 'base',
      category: 'Consultation / Contrôle',
      label: settling.reason || 'Consultation',
      price: defaultFee,
    },
  ])

  const [medChoice, setMedChoice] = useState('')
  const [medPrice, setMedPrice] = useState('')

  const [anaChoice, setAnaChoice] = useState('')
  const [anaPrice, setAnaPrice] = useState('')

  const [imgChoice, setImgChoice] = useState('')
  const [imgPrice, setImgPrice] = useState('')

  const [customAct, setCustomAct] = useState('')
  const [customPrice, setCustomPrice] = useState('')

  const totalAmount = lines.reduce((sum, l) => sum + (Number(l.price) || 0), 0)

  function addLine(category: string, label: string, rawPrice: string, reset: () => void) {
    if (!label.trim()) return
    const price = Math.max(0, Number(rawPrice) || 0)
    setLines((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, category, label: label.trim(), price },
    ])
    reset()
  }

  function updateLinePrice(id: string, val: string) {
    const num = Math.max(0, Number(val) || 0)
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, price: num } : l)))
  }

  function removeLine(id: string) {
    setLines((prev) => prev.filter((l) => l.id !== id))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const summary = lines.map((l) => `${l.label} (${money(l.price)})`).join(' + ')
    await onConfirm(payment, totalAmount, summary)
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 max-h-[75vh] overflow-y-auto pr-1">
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
          Détail de la facturation
        </div>
        {lines.map((line) => (
          <div key={line.id} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
            <div className="min-w-0 grow">
              <div className="text-[11px] font-bold text-sky-700">{line.category}</div>
              <div className="truncate text-xs font-semibold text-slate-900">{line.label}</div>
            </div>
            <input
              type="number"
              min="0"
              step="0.01"
              aria-label="Prix MAD"
              value={line.price}
              onChange={(e) => updateLinePrice(line.id, e.target.value)}
              className={`${field} w-24 py-1 text-right text-xs font-bold`}
            />
            <span className="text-xs font-bold text-slate-500">MAD</span>
            {line.id !== 'base' && (
              <button
                type="button"
                onClick={() => removeLine(line.id)}
                className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                title="Retirer cette ligne"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-2.5 rounded-xl border border-sky-100 bg-sky-50/40 p-3">
        <div className="text-xs font-extrabold uppercase tracking-wide text-sky-900">
          Ajouter un acte ou produit à l'encaissement
        </div>

        {/* 1. Médicament */}
        <div className="grid grid-cols-[1fr_90px_auto] gap-1.5 items-center">
          <select aria-label="Médicament" className={`${field} text-xs py-1.5`} value={medChoice} onChange={(e) => setMedChoice(e.target.value)}>
            <option value="">+ Médicament...</option>
            {MEDICAL_CATALOG.medicaments.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <input type="number" min="0" step="0.01" placeholder="Prix MAD" value={medPrice} onChange={(e) => setMedPrice(e.target.value)} className={`${field} text-xs py-1.5`} />
          <button type="button" disabled={!medChoice} onClick={() => addLine('Médicament', medChoice, medPrice, () => { setMedChoice(''); setMedPrice(''); })} className={`${secondary} px-2.5 py-1.5`} title="Ajouter">
            <Plus size={15} />
          </button>
        </div>

        {/* 2. Analyses */}
        <div className="grid grid-cols-[1fr_90px_auto] gap-1.5 items-center">
          <select aria-label="Analyse biologique" className={`${field} text-xs py-1.5`} value={anaChoice} onChange={(e) => setAnaChoice(e.target.value)}>
            <option value="">+ Analyse biologique...</option>
            {MEDICAL_CATALOG.analyses.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input type="number" min="0" step="0.01" placeholder="Prix MAD" value={anaPrice} onChange={(e) => setAnaPrice(e.target.value)} className={`${field} text-xs py-1.5`} />
          <button type="button" disabled={!anaChoice} onClick={() => addLine('Analyse', anaChoice, anaPrice, () => { setAnaChoice(''); setAnaPrice(''); })} className={`${secondary} px-2.5 py-1.5`} title="Ajouter">
            <Plus size={15} />
          </button>
        </div>

        {/* 3. Scanner et Radio */}
        <div className="grid grid-cols-[1fr_90px_auto] gap-1.5 items-center">
          <select aria-label="Scanner ou Radio" className={`${field} text-xs py-1.5`} value={imgChoice} onChange={(e) => setImgChoice(e.target.value)}>
            <option value="">+ Scanner / Radio / IRM...</option>
            {MEDICAL_CATALOG.imagerie.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <input type="number" min="0" step="0.01" placeholder="Prix MAD" value={imgPrice} onChange={(e) => setImgPrice(e.target.value)} className={`${field} text-xs py-1.5`} />
          <button type="button" disabled={!imgChoice} onClick={() => addLine('Scanner / Radio', imgChoice, imgPrice, () => { setImgChoice(''); setImgPrice(''); })} className={`${secondary} px-2.5 py-1.5`} title="Ajouter">
            <Plus size={15} />
          </button>
        </div>

        {/* 4. Autre acte à saisir */}
        <div className="grid grid-cols-[1fr_90px_auto] gap-1.5 items-center">
          <input type="text" placeholder="Autre acte médical à saisir..." value={customAct} onChange={(e) => setCustomAct(e.target.value)} className={`${field} text-xs py-1.5`} />
          <input type="number" min="0" step="0.01" placeholder="Prix MAD" value={customPrice} onChange={(e) => setCustomPrice(e.target.value)} className={`${field} text-xs py-1.5`} />
          <button type="button" disabled={!customAct.trim()} onClick={() => addLine('Acte médical', customAct, customPrice, () => { setCustomAct(''); setCustomPrice(''); })} className={`${secondary} px-2.5 py-1.5`} title="Ajouter">
            <Plus size={15} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 items-end">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Moyen de paiement</label>
          <select value={payment} onChange={(e) => setPayment(e.target.value)} className={field}>
            {payments.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-right">
          <div className="text-[11px] font-bold uppercase text-emerald-700">Total à encaisser</div>
          <div className="text-lg font-extrabold text-emerald-900">{money(totalAmount)}</div>
        </div>
      </div>

      {notice && <div className="text-xs font-semibold text-rose-700">{notice}</div>}

      <button type="submit" disabled={busy} className={primary}>
        {busy ? 'Encaissement...' : `Encaisser ${money(totalAmount)}`}
      </button>
    </form>
  )
}
export function printReceipt(opts: {
  cabinet: Cabinet
  appointment: Appointment
  patientName: string
}) {
  const { cabinet, appointment, patientName } = opts
  const accent = cabinet.primary_color || '#0284c7'
  const detailsRaw = String((appointment as any).invoice_details || '')

  const rowsHtml = detailsRaw
    ? detailsRaw
        .split(' + ')
        .map((item) => {
          const match = item.match(/^(.*)\(([^)]+)\)$/)
          const label = match ? match[1].trim() : item
          const price = match ? match[2].trim() : ''
          return `<tr class="item-row">
            <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${label}</td>
            <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;text-align:right;white-space:nowrap;">${price}</td>
          </tr>`
        })
        .join('')
    : `<tr class="item-row">
        <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${appointment.reason || 'Consultation'}</td>
        <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;text-align:right;white-space:nowrap;">${money(appointment.amount)}</td>
      </tr>`

  const win = window.open('', '_blank', 'width=820,height=950')
  if (!win) return false

  win.document.write(`<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Reçu d'honoraires - Ticket ${appointment.ticket}</title>
  <style>
    @page {
      size: A5 portrait;
      margin: 10mm 10mm 14mm 10mm;
      @bottom-right {
        content: "Page " counter(page) " / " counter(pages);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 10px;
        color: #64748b;
      }
    }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 0; background: #fff; }
    .print-layout { width: 100%; border-collapse: collapse; }
    .print-layout > thead { display: table-header-group; }
    .print-layout > tfoot { display: table-footer-group; }
    .header-box { background: ${accent}10; border: 1px solid #cbd5e1; border-bottom: 2px solid ${accent}; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
    .doc-name { font-size: 17px; font-weight: 800; color: #0f172a; margin: 0; }
    .doc-sub { font-size: 11px; color: #475569; margin-top: 3px; line-height: 1.4; }
    .badge { background: ${accent}; color: #fff; font-size: 11px; font-weight: 800; padding: 5px 10px; border-radius: 999px; text-transform: uppercase; white-space: nowrap; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: 12px; break-inside: avoid; }
    .meta-label { color: #64748b; font-weight: 600; font-size: 10px; text-transform: uppercase; }
    .meta-val { color: #0f172a; font-weight: 700; margin-top: 1px; }
    .items-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; border: 1px solid #e2e8f0; }
    .items-table thead { display: table-header-group; }
    .items-table th { background: #f1f5f9; color: #475569; font-size: 11px; text-transform: uppercase; padding: 8px 12px; text-align: left; border-bottom: 1px solid #cbd5e1; }
    .items-table th:last-child { text-align: right; }
    .item-row { break-inside: avoid; page-break-inside: avoid; }
    .total-box { display: flex; justify-content: space-between; align-items: center; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 11px 15px; margin-bottom: 10px; break-inside: avoid; }
    .total-label { font-size: 12px; font-weight: 700; color: #065f46; }
    .total-amount { font-size: 17px; font-weight: 800; color: #064e3b; }
    .footer-box { border-top: 1px dashed #cbd5e1; padding-top: 10px; margin-top: 10px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 10px; color: #64748b; }
    .stamp { width: 165px; height: 64px; border: 1px dashed #94a3b8; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #94a3b8; }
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
              <h1 class="doc-name">${cabinet.name}</h1>
              <div class="doc-sub">
                ${cabinet.specialty ? `${cabinet.specialty}<br/>` : ''}
                ${cabinet.address ? `${cabinet.address} — ` : ''}${cabinet.city || ''}<br/>
                ${cabinet.phone ? `Tél : ${cabinet.phone}` : ''}
                ${(cabinet as any).header_notes ? `<br/><em>${(cabinet as any).header_notes}</em>` : ''}
              </div>
            </div>
            <div class="badge">Reçu N° ${appointment.ticket}</div>
          </div>
        </td>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <div class="meta">
            <div><div class="meta-label">Patient</div><div class="meta-val">${patientName}</div></div>
            <div><div class="meta-label">Date & Heure</div><div class="meta-val">${appointment.date} à ${String(appointment.time).slice(0, 5)}</div></div>
            <div><div class="meta-label">Mode de règlement</div><div class="meta-val">${appointment.payment || 'Espèces'}</div></div>
            <div><div class="meta-label">Statut</div><div class="meta-val" style="color:#059669;">Payé / Acquitté</div></div>
          </div>

          <table class="items-table">
            <thead>
              <tr>
                <th>Désignation de l'acte / prestation</th>
                <th>Montant</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="total-box">
            <div class="total-label">TOTAL RÉGLÉ (${appointment.payment || 'Espèces'})</div>
            <div class="total-amount">${money(appointment.amount)}</div>
          </div>
        </td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <td>
          <div class="footer-box">
            <div>Document généré par MediFlow Maroc.<br/>Conservez ce reçu pour votre mutuelle / assurance.</div>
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
