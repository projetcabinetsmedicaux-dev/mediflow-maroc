import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'POST,OPTIONS', 'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type' }
const json = (status:number,body:object) => Response.json(body,{status,headers:cors})
const failure = (status:number,stage:string,error:{message:string;code?:string}) =>
  json(status,{stage,message:error.message,code:error.code})
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  if(req.method!=='POST')return json(405,{error:'Method not allowed'})
  const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if(!token)return json(401,{error:'Unauthorized'})
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data:{user},error:authError}=await db.auth.getUser(token)
  if(authError||!user)return failure(401,'Session Supabase',authError??{message:'Session utilisateur introuvable.'})
  const {data:profile,error:profileError}=await db.from('profiles').select('role').eq('id',user.id).maybeSingle()
  if(profileError){
    console.error('Profil administrateur inaccessible',profileError.code)
    return failure(500,'Vérification du rôle',{message:'Impossible de vérifier le rôle administrateur.',code:profileError.code})
  }
  if(profile?.role!=='super_admin')return json(403,{error:'Le rôle super_admin est requis.'})
  const body=await req.json().catch(()=>null)
  if(!body||typeof body!=='object')return json(400,{error:'Invalid body'})
  const val=(key:string)=>typeof body[key]==='string'?body[key].trim():''
  const [name,slug,city,specialty,expiry,email]=['name','slug','city','specialty','expiry','email'].map(val)
  const phone=val('phone').replace(/[\s().-]/g,'').replace(/^00/,'+').replace(/^0(?=\d{9}$)/,'+212')
  if(phone&&!/^\+[1-9]\d{7,14}$/.test(phone))return json(400,{error:'Numéro de téléphone professionnel invalide.'})
  const password=typeof body.password==='string'?body.password:''
  if(!name||name.length>120||!city||city.length>120||slug.length>80||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ||!['Généraliste','Dentiste','Kinésithérapeute','Pédiatre'].includes(specialty)||!/^\d{4}-\d{2}-\d{2}$/.test(expiry)
    ||!email||email.length>254||password.length<12||new TextEncoder().encode(password).length>72)return json(400,{error:'Invalid fields'})
  const {data,error}=await db.auth.admin.createUser({email,password,email_confirm:true})
  if(error||!data.user)return failure(error?.status??500,'Création du compte médecin',error??{message:'Supabase Auth n’a renvoyé aucun utilisateur.'})
  const {data:cabinet,error:provisionError}=await db.rpc('provision_cabinet',{p_user:data.user.id,p_name:name,p_slug:slug,p_city:city,p_specialty:specialty,p_expiry:expiry,p_phone:phone})
  if(provisionError){
    const {error:cleanup}=await db.auth.admin.deleteUser(data.user.id)
    if(cleanup)console.error('Provisioning rollback incomplete for user',data.user.id)
    return failure(provisionError.code==='23505'?409:422,'Enregistrement du cabinet et du profil',provisionError)
  }
  return json(201,{id:cabinet})
})
