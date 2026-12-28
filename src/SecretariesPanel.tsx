import { useEffect, useState } from 'react'
import { UserPlus, Trash2, Shield, Check } from 'lucide-react'
import { db } from './db'
import { card, field, primary, secondary } from './ui'

export type SecPermissions = {
  agenda: boolean
  patients: boolean
  cash: boolean
  block: boolean
}

type Secretary = {
  id: string
  full_name: string
  email: string
  permissions: SecPermissions
}

const PERM_LABELS: { key: keyof SecPermissions; label: string }[] = [
  { key: 'agenda', label: 'Agenda & Salle d’attente' },
  { key: 'patients', label: 'Dossiers patients' },
  { key: 'cash', label: 'Caisse & Encaissements' },
  { key: 'block', label: 'Bloquer des créneaux' },
]

export function SecretariesPanel({ demo }: { demo: boolean }) {
  const [list, setList] = useState<Secretary[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [perms, setPerms] = useState<SecPermissions>({
    agenda: true,
    patients: true,
    cash: false,
    block: false,
  })

  async function loadSecretaries() {
    if (demo) {
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await db.rpc('doctor_list_secretaries')
    if (!error && Array.isArray(data)) {
      setList(data as Secretary[])
    }
    setLoading(false)
  }

  useEffect(() => {
    void loadSecretaries()
  }, [demo])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (demo) {
      setErr('Création de compte désactivée en mode démo.')
      return
    }
    if (list.length >= 2) {
      setErr('Maximum 2 comptes secrétariat autorisés.')
      return
    }
    setBusy(true)
    setErr('')
    setMsg('')
    const { error } = await db.rpc('doctor_create_secretary', {
      p_name: name.trim(),
      p_email: email.trim(),
      p_password: password,
      p_permissions: perms,
    })
    setBusy(false)
    if (error) {
      setErr(error.message)
      return
    }
    setMsg(`Compte secrétariat créé pour ${name.trim()} (${email.trim()}).`)
    setName('')
    setEmail('')
    setPassword('')
    await loadSecretaries()
  }

  async function togglePermission(sec: Secretary, key: keyof SecPermissions) {
    if (demo) return
    const nextPerms = { ...sec.permissions, [key]: !sec.permissions[key] }
    setList((prev) => prev.map((s) => (s.id === sec.id ? { ...s, permissions: nextPerms } : s)))
    const { error } = await db.rpc('doctor_manage_secretary', {
      p_sec_id: sec.id,
      p_action: 'update_permissions',
      p_permissions: nextPerms,
    })
    if (error) {
      setErr(error.message)
      await loadSecretaries()
    } else {
      setMsg(`Droits mis à jour pour ${sec.full_name || sec.email}.`)
    }
  }

  async function handleDelete(sec: Secretary) {
    if (demo) return
    if (!window.confirm(`Supprimer le compte secrétariat de "${sec.full_name || sec.email}" ?`)) return
    setBusy(true)
    const { error } = await db.rpc('doctor_manage_secretary', {
      p_sec_id: sec.id,
      p_action: 'delete',
    })
    setBusy(false)
    if (error) {
      setErr(error.message)
    } else {
      setMsg('Compte secrétariat supprimé.')
      await loadSecretaries()
    }
  }

  return (
    <div className={`${card} space-y-5 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Shield className="h-5 w-5 text-sky-600" />
            Équipe Secrétariat & Droits d’accès ({list.length}/2)
          </h2>
          <p className="text-sm text-muted">
            Créez jusqu’à 2 comptes pour vos secrétaires et cochez les accès autorisés pour chacun.
          </p>
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700">{err}</div>}

      {loading ? (
        <p className="text-sm text-muted">Chargement de l’équipe...</p>
      ) : list.length > 0 ? (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
          {list.map((sec) => (
            <div key={sec.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-extrabold text-slate-900">{sec.full_name || 'Secrétariat'}</div>
                  <div className="text-xs font-medium text-slate-500">{sec.email}</div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(sec)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Supprimer
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {PERM_LABELS.map(({ key, label }) => {
                  const active = Boolean(sec.permissions?.[key])
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => void togglePermission(sec, key)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Aucun compte secrétariat créé pour le moment.</p>
      )}

      {list.length < 2 && (
        <form onSubmit={handleCreate} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <UserPlus className="h-4 w-4 text-sky-600" />
            Ajouter un compte secrétariat ({2 - list.length} place{2 - list.length > 1 ? 's' : ''} restante{2 - list.length > 1 ? 's' : ''})
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Nom complet (ex: Salma)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={field}
            />
            <input
              required
              type="email"
              placeholder="Email de connexion"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
            />
            <input
              required
              type="text"
              minLength={6}
              placeholder="Mot de passe (min 6 car.)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-600">Droits accordés à cet utilisateur :</div>
            <div className="flex flex-wrap gap-3">
              {PERM_LABELS.map(({ key, label }) => (
                <label key={key} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={perms[key]}
                    onChange={(e) => setPerms({ ...perms, [key]: e.target.checked })}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
          <button type="submit" disabled={busy} className={primary}>
            {busy ? 'Création...' : 'Créer le compte secrétariat'}
          </button>
        </form>
      )}
    </div>
  )
}
