import { lazy,Suspense } from 'react'
import { createBrowserRouter,Link,Outlet,RouterProvider,useLocation } from 'react-router'
import { useEffect } from 'react'
import Landing from './Landing'
import { DemoProvider } from './demo'
import { Brand,Notice,secondary } from './ui'

const Dashboard=lazy(()=>import('./Dashboard')), Admin=lazy(()=>import('./Admin'))
const Directory=lazy(()=>import('./Directory'))
const AuthLayout=lazy(async()=>{
  const {AuthProvider,useAuth}=await import('./session')
  function AccountNavigation(){
    const {session}=useAuth()
    return <>{session&&<nav aria-label="Navigation du compte" className="border-b border-line bg-white"><div className="mx-auto flex max-w-[1450px] justify-end px-5 py-2"><Link className={secondary} to="/super-admin">Accéder au Panneau Super-Admin</Link></div></nav>}<Outlet/></>
  }
  return {default:()=> <AuthProvider><AccountNavigation/></AuthProvider>}
})
const PublicBooking=lazy(async()=>({default:(await import('./Public')).PublicBooking}))
const Privacy=lazy(async()=>({default:(await import('./Public')).Privacy}))
const SignIn=lazy(async()=>({default:(await import('./Public')).SignIn}))
function Root(){
  const {pathname}=useLocation()
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[pathname])
  return <DemoProvider><Suspense fallback={<main className="p-5"><Notice>Chargement de la vue…</Notice></main>}><Outlet/></Suspense></DemoProvider>
}
function NotFound(){return <main className="mx-auto max-w-xl space-y-5 p-6"><Brand/><h1 className="text-3xl font-extrabold">Page introuvable</h1><Link to="/" className={secondary}>Retour à l’accueil</Link></main>}
const router=createBrowserRouter([{Component:Root,children:[{index:true,Component:Landing},{path:'trouver-un-medecin',Component:Directory},{path:'c/:slug',Component:PublicBooking},{Component:AuthLayout,children:[{path:'connexion',Component:SignIn},{path:'dashboard',Component:Dashboard},{path:'super-admin',Component:Admin}]},{path:'confidentialite-cndp',Component:Privacy},{path:'*',Component:NotFound}]}])
export default function App(){return <RouterProvider router={router}/>}
