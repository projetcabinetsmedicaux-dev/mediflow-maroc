import { lazy, Suspense, useEffect, useState, FormEvent } from 'react'
import { createBrowserRouter, Link, Outlet, RouterProvider, useLocation, useNavigate, useParams } from 'react-router'
import Landing from './Landing'
import { DemoProvider } from './demo'
import { Brand, Notice, secondary } from './ui'
import { Admin as AdminView } from './Admin'
import { Directory as DirectoryView } from './Directory'
import { Public as PublicView } from './Public'
import { supabase } from './db'

const Dashboard = lazy(() => import('./Dashboard'))

function AdminPage() {
  const navigate = useNavigate()
  return <AdminView navigate={(to) => navigate(to)} />
}

function DirectoryPage() {
  const navigate = useNavigate()
  return <DirectoryView navigate={(to) => navigate(to)} />
}

function PublicBookingPage() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  return <PublicView slug={slug} navigate={(to) => navigate(to)} />
}

function SignInPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) {
      setMode('reset')
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset')
      }
    })
    return () => {
      sub.subscription.unsubscribe()
    }
  }, [])

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setInfo('')
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err || !data.user) {
      setLoading(false)
      setError('Email ou mot de passe incorrect.')
      return
    }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle()
    setLoading(false)
    if (profile?.role === 'super_admin') {
      navigate('/super-admin')
    } else {
      navigate('/dashboard')
    }
  }

  async function handleSendReset(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setError('')
    setInfo('')
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/connexion`,
    })
    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    setInfo('Un lien de réinitialisation vient d’être envoyé à votre adresse email (vérifiez vos spams si besoin).')
  }

  async function handleUpdatePassword(e: FormEvent) {
    e.preventDefault()
    if (newPassword.trim().length < 6) {
      setError('Le nouveau mot de passe doit contenir au moins 6 caractères.')
      return
    }
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.updateUser({ password: newPassword.trim() })
    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    setInfo('Mot de passe mis à jour avec succès ! Vous pouvez maintenant vous connecter.')
    setNewPassword('')
    setMode('login')
  }

  return (
    <div
      className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-gradient-to-br from-sky-50 via-teal-50/40 to-slate-100"
      style={{
                backgroundImage: `radial-gradient(circle at 15% 20%, rgba(14, 165, 233, 0.1) 0%, transparent 45%), radial-gradient(circle at 85% 80%, rgba(20, 184, 166, 0.1) 0%, transparent 45%), url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://w3.org d='M27 18h6v9h9v6h-9v9h-6v-9h-9v-6h9v-9z' fill='%230284c7' fill-opacity='0.07'/%3E%3C/svg%3E")`,
      }}
    >
      <div className="relative z-10 bg-white/95 backdrop-blur-sm rounded-2xl border border-sky-100 max-w-md w-full p-7 shadow-lg shadow-sky-900/5 space-y-5">
        <div className="flex items-center justify-between">
          <Brand />
          <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">Accueil</Link>
        </div>

        {mode === 'login' && (
          <>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Connexion Espace Praticien</h1>
              <p className="text-xs text-slate-500 mt-1">Accédez à votre agenda, salle d'attente et dossiers patients.</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Adresse email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="medecin@cabinet.ma" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Mot de passe</label>
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setInfo(''); }}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}
              {info && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">{info}</div>}
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer">
                {loading ? 'Connexion en cours...' : 'Se connecter'}
              </button>
            </form>
          </>
        )}

        {mode === 'forgot' && (
          <>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Mot de passe oublié</h1>
              <p className="text-xs text-slate-500 mt-1">Saisissez votre adresse email pour recevoir un lien de réinitialisation.</p>
            </div>
            <form onSubmit={handleSendReset} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Adresse email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="medecin@cabinet.ma" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}
              {info && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">{info}</div>}
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer">
                {loading ? 'Envoi en cours...' : 'Envoyer le lien de réinitialisation'}
              </button>
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setInfo(''); }}
                className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                ← Retour à la connexion
              </button>
            </form>
          </>
        )}

        {mode === 'reset' && (
          <>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Nouveau mot de passe</h1>
              <p className="text-xs text-slate-500 mt-1">Choisissez un nouveau mot de passe sécurisé (minimum 6 caractères).</p>
            </div>
            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nouveau mot de passe</label>
                <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer">
                {loading ? 'Enregistrement...' : 'Enregistrer le nouveau mot de passe'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6 text-sm text-slate-700">
      <Brand />
      <h1 className="text-2xl font-bold text-slate-900">Confidentialité & Conformité CNDP (Loi 09-08)</h1>
      <p>Les données collectées lors de la prise de rendez-vous sont strictement réservées à la gestion médicale du cabinet choisi, conformément à la loi marocaine n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel.</p>
      <Link to="/" className={secondary}>Retour à l’accueil</Link>
    </main>
  )
}

const AuthLayout = lazy(async () => {
  const { AuthProvider, useAuth } = await import('./session')
  function AccountNavigation() {
    const { session } = useAuth()
    const [isSuperAdmin, setIsSuperAdmin] = useState(false)

    useEffect(() => {
      let live = true
      if (!session?.user?.id) {
        setIsSuperAdmin(false)
        return
      }
      supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (live) setIsSuperAdmin(data?.role === 'super_admin')
        })
      return () => {
        live = false
      }
    }, [session?.user?.id])

    return (
      <>
        {session && isSuperAdmin && (
          <nav aria-label="Navigation du compte" className="border-b border-line bg-white">
            <div className="mx-auto flex max-w-[1450px] justify-end px-5 py-2">
              <Link className={secondary} to="/super-admin">Accéder au Panneau Super-Admin</Link>
            </div>
          </nav>
        )}
        <Outlet />
      </>
    )
  }
  return { default: () => <AuthProvider><AccountNavigation /></AuthProvider> }
})

function Root() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  return <DemoProvider><Suspense fallback={<main className="p-5"><Notice>Chargement de la vue…</Notice></main>}><Outlet /></Suspense></DemoProvider>
}

function NotFound() {
  return <main className="mx-auto max-w-xl space-y-5 p-6"><Brand /><h1 className="text-3xl font-extrabold">Page introuvable</h1><Link to="/" className={secondary}>Retour à l’accueil</Link></main>
}

const router = createBrowserRouter([
  {
    Component: Root,
    children: [
      { index: true, Component: Landing },
      { path: 'trouver-un-medecin', Component: DirectoryPage },
      { path: 'c/:slug', Component: PublicBookingPage },
      {
        Component: AuthLayout,
        children: [
          { path: 'connexion', Component: SignInPage },
          { path: 'dashboard', Component: Dashboard },
          { path: 'super-admin', Component: AdminPage },
        ],
      },
      { path: 'confidentialite-cndp', Component: PrivacyPage },
      { path: '*', Component: NotFound },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
