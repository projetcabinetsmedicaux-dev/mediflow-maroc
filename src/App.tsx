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
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-gradient-to-br from-sky-900 via-cyan-900 to-teal-900">
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full scale-105 blur-[6px] opacity-85"
      >
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="50%" stopColor="#f0fdfa" />
            <stop offset="100%" stopColor="#bae6fd" />
          </linearGradient>
          <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#wall)" />
        <rect x="80" y="90" width="460" height="520" rx="24" fill="url(#glass)" stroke="#ffffff" strokeWidth="6" />
        <line x1="310" y1="90" x2="310" y2="610" stroke="#ffffff" strokeWidth="6" />
        <line x1="80" y1="350" x2="540" y2="350" stroke="#ffffff" strokeWidth="6" />
        <rect x="0" y="650" width="1440" height="250" fill="#cbd5e1" opacity="0.55" />
        <rect x="640" y="470" width="560" height="190" rx="22" fill="#ffffff" />
        <rect x="680" y="430" width="480" height="55" rx="16" fill="#0284c7" opacity="0.85" />
        <rect x="130" y="510" width="380" height="160" rx="18" fill="#ffffff" />
        <rect x="160" y="445" width="110" height="75" rx="8" fill="#0f172a" />
        <rect x="168" y="453" width="94" height="55" rx="4" fill="#38bdf8" />
        <circle cx="1160" cy="210" r="85" fill="#0ea5e9" opacity="0.2" />
        <rect x="1142" y="165" width="36" height="90" rx="8" fill="#0284c7" opacity="0.55" />
        <rect x="1115" y="192" width="90" height="36" rx="8" fill="#0284c7" opacity="0.55" />
        <path d="M580 260 H720 L745 210 L775 315 L805 190 L835 285 L860 260 H1020" fill="none" stroke="#0d9488" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />
      </svg>
      <div aria-hidden="true" className="absolute inset-0 bg-sky-950/20" />
      <div className="relative z-10 bg-white/95 backdrop-blur-md rounded-2xl border border-white/80 max-w-md w-full p-7 shadow-2xl space-y-5">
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
