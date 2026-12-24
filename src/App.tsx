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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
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

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <Brand />
          <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">Accueil</Link>
        </div>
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mot de passe</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}
          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer">
            {loading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>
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
