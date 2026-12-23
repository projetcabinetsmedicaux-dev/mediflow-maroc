import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db } from './db'
export type Profile = {id:string; cabinet_id:string|null; role:'doctor'|'secretary'|'super_admin'}
type ProfileResult = {profile:Profile|null;error:string}
const Auth = createContext<{session:Session|null;profile:Profile|null;loading:boolean;error:string;signIn:(email:string,password:string)=>Promise<ProfileResult>;logout:()=>Promise<void>} >({session:null,profile:null,loading:true,error:'',signIn:async()=>({profile:null,error:'Connexion indisponible.'}),logout:async()=>{}})
export const useAuth = () => useContext(Auth)
export const profileDestination = (role:Profile['role']) => role==='super_admin'?'/super-admin':'/dashboard'

async function readProfile(userId:string):Promise<ProfileResult>{
  try{
    const {data,error}=await db.from('profiles').select('id,cabinet_id,role').eq('id',userId).single()
    if(error?.code==='PGRST116'||(!error&&!data))return {profile:null,error:"Connexion réussie, mais aucun profil n’est accessible pour ce compte. Demandez à votre administrateur de vérifier votre profil et vos droits d’accès."}
    if(error)return {profile:null,error:`Connexion réussie, mais la lecture du profil a échoué : ${error.message}`}
    if(data.role!=='super_admin'&&data.role!=='doctor'&&data.role!=='secretary')return {profile:null,error:"Connexion réussie, mais votre profil n’a pas de rôle reconnu. Contactez votre administrateur."}
    return {profile:data as Profile,error:''}
  }catch{
    return {profile:null,error:'Connexion réussie, mais le profil est inaccessible. Vérifiez votre connexion réseau et réessayez.'}
  }
}
export function AuthProvider({children}:{children:ReactNode}) {
  const [session,setSession] = useState<Session|null>(null), [ready,setReady] = useState(false)
  const [result,setResult]=useState<(ProfileResult & {id:string})|null>(null)
  const lookup=useRef<{id:string;promise:Promise<ProfileResult>}|null>(null)
  const isCurrentLookup=(promise:Promise<ProfileResult>)=>lookup.current?.promise===promise
  const loadProfile=useCallback((id:string)=>{
    if(lookup.current?.id===id)return lookup.current.promise
    const promise=readProfile(id)
    lookup.current={id,promise}
    return promise
  },[])
  useEffect(()=>{ let live=true; const {data:{subscription}}=db.auth.onAuthStateChange((event,s)=>{if(live){if(event==='SIGNED_OUT'){lookup.current=null;setResult(null)}setSession(s);setReady(true)}});return()=>{live=false;subscription.unsubscribe()} },[])
  const uid=session?.user.id
  useEffect(()=>{if(!uid)return;let live=true;const promise=loadProfile(uid);void promise.then(resolved=>{if(live&&lookup.current?.promise===promise)setResult({id:uid,...resolved})});return()=>{live=false}},[uid,loadProfile])
  async function signIn(email:string,password:string):Promise<ProfileResult>{
    lookup.current=null
    const {data,error}=await db.auth.signInWithPassword({email,password})
    if(error||!data.session||!data.user)return {profile:null,error:'Connexion impossible. Vérifiez vos identifiants et réessayez.'}
    const id=data.user.id
    const promise=loadProfile(id)
    setSession(data.session);setReady(true)
    const resolved=await promise
    if(!isCurrentLookup(promise))return {profile:null,error:'La session a pris fin. Reconnectez-vous.'}
    setResult({id,...resolved})
    return resolved
  }
  async function logout(){lookup.current=null;setSession(null);setResult(null);await db.auth.signOut({scope:'local'})}
  useEffect(()=>{
    if(!uid)return
    let last=Date.now(), timer:number
    const limit=15*60*1000
    const check=()=>{ if(Date.now()-last>=limit){clearTimeout(timer);void logout()} }
    const activity=()=>{if(Date.now()-last>=limit){check();return}last=Date.now();clearTimeout(timer);timer=window.setTimeout(check,limit)}
    timer=window.setTimeout(check,limit)
    const events=['pointerdown','keydown','wheel','touchstart']
    events.forEach(ev=>window.addEventListener(ev,activity,{passive:true}));document.addEventListener('visibilitychange',check)
    return()=>{clearTimeout(timer);events.forEach(ev=>window.removeEventListener(ev,activity));document.removeEventListener('visibilitychange',check)}
  },[uid])
  const current=result?.id===uid?result:null
  return <Auth.Provider value={{session,profile:current?.profile??null,loading:!ready||Boolean(uid&&!current),error:current?.error??'',signIn,logout}}>{children}</Auth.Provider>
}
