import { useState } from 'react'
import { Check, Lock, X } from 'lucide-react'
import { db } from './db'
import { field, primary } from './ui'

export function ChangePasswordModal({
demo,
onSuccess,
}: {
demo: boolean
onSuccess: () => void
}) {
const [newPassword, setNewPassword] = useState('')
const [confirmPassword, setConfirmPassword] = useState('')
const [busy, setBusy] = useState(false)
const [error, setError] = useState('')

const rules = [
{ label: 'Au moins 8 caractères', ok: newPassword.length >= 8 },
{ label: 'Une lettre majuscule (A–Z)', ok: /[A-Z]/.test(newPassword) },
{ label: 'Une lettre minuscule (a–z)', ok: /[a-z]/.test(newPassword) },
{ label: 'Un chiffre (0–9)', ok: /[0-9]/.test(newPassword) },
{ label: 'Un caractère spécial (!@#$%...)', ok: /[^A-Za-z0-9]/.test(newPassword) },
]

const allRulesOk = rules.every((r) => r.ok)
const matches = newPassword.length > 0 && newPassword === confirmPassword

async function handleSubmit(e: React.FormEvent) {
e.preventDefault()
if (demo) {
setError('Modification du mot de passe désactivée en mode démo.')
return
}
if (!allRulesOk) {
setError('Veuillez respecter tous les critères de sécurité du mot de passe.')
return
}
if (!matches) {
setError('La confirmation ne correspond pas au nouveau mot de passe.')
return
}

setBusy(true)
setError('')
const { error: err } = await db.auth.updateUser({ password: newPassword })
setBusy(false)

if (err) {
setError(err.message)
return
}

onSuccess()
}

return (
<form onSubmit={handleSubmit} className="grid gap-4">
<div>
<label className="block text-xs font-bold text-slate-700 mb-1">
Nouveau mot de passe
</label>
<input
type="password"
required
value={newPassword}
onChange={(e) => setNewPassword(e.target.value)}
placeholder="Ex: Cabinet@2027"
className={field}
/>
</div>

<div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
<div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
Critères obligatoires
</div>
{rules.map((r) => (
<div
key={r.label}
className={`flex items-center gap-2 text-xs font-semibold ${
r.ok ? 'text-emerald-700' : 'text-slate-500'
}`}
>
{r.ok ? (
<Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
) : (
<X className="h-3.5 w-3.5 text-slate-400 shrink-0" />
)}
<span>{r.label}</span>
</div>
))}
</div>

<div>
<label className="block text-xs font-bold text-slate-700 mb-1">
Confirmer le nouveau mot de passe
</label>
<input
type="password"
required
value={confirmPassword}
onChange={(e) => setConfirmPassword(e.target.value)}
placeholder="••••••••"
className={field}
/>
{confirmPassword.length > 0 && !matches && (
<p className="mt-1 text-xs font-semibold text-rose-600">
Les deux mots de passe ne sont pas identiques.
</p>
)}
</div>

{error && (
<div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
{error}
</div>
)}

<button
type="submit"
disabled={busy || !allRulesOk || !matches}
className={primary}
>
<Lock className="h-4 w-4" />
{busy ? 'Mise à jour...' : 'Enregistrer le nouveau mot de passe'}
</button>
</form>
)
}
