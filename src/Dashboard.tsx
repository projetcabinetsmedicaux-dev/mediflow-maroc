import { ArrowLeft, ArrowRight, CalendarDays, CircleCheck, ClipboardList, ExternalLink, LayoutGrid, LogOut, MessageCircle, Plus, Settings2, ShieldCheck, UsersRound, Wallet, KeyRound } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import QRCode from 'qrcode'
import { MOROCCAN_CITIES, MEDICAL_SPECIALTIES } from './constants'
import { MEDICAL_CATALOG, POSOLOGIE_OPTIONS } from './medicalCatalog'
import { SecretariesPanel, type SecPermissions } from './SecretariesPanel'
import { CheckoutModal, printReceipt } from './CheckoutModal'
import { printModernPrescription } from './prescriptionPrint'
import { ChangePasswordModal } from './ChangePasswordModal'
import { blankPatient, cabinetTelephone, day, id, insurances, labelDate, money, payments, reasons, shiftDay, specialties, statuses, telephone, validCabinetTelephone, whatsapp, type Appointment, type Audit, type Cabinet, type Patient } from './data'
import { db } from './db'
import { useDemo } from './demo'
import { toPublicCabinet } from './publicCabinets'
import { useAuth } from './session'
import { Avatar,Brand,Label,Modal,Notice,Status,card,field,formValues,primary,readableColor,secondary } from './ui'
const sections = [['today','Aujourd’hui',LayoutGrid],['agenda','Agenda',CalendarDays],['patients','Dossiers patients',UsersRound],['cash','Caisse',Wallet],['settings','Mon cabinet',Settings2],['audit','Journal d’audit',ShieldCheck]] as const
const dayNames = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam']
function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000)}
function printReport(title:string,lines:string[]){
  const win=window.open('','_blank','popup,width=760,height=650')
  if(!win)return false
  win.opener=null
  win.document.title=title
  const main=win.document.createElement('main'), heading=win.document.createElement('h1'), content=win.document.createElement('pre')
  heading.textContent=title;content.textContent=lines.join('\n');content.style.cssText='font: 15px/1.6 system-ui;white-space:pre-wrap;overflow-wrap:anywhere';main.style.cssText='margin:2rem;color:#101e38;font-family:system-ui';main.append(heading,content);win.document.body.append(main);win.focus();win.print();return true
}
const csvCell=(v:string|number)=>{const s=String(v);return `"${(/^\s*[=+\-@\t\r]/.test(s)?"'"+s:s).replace(/"/g,'""')}"`}

export default function Dashboard(){
  const [q]=useSearchParams(), demo=q.get('demo')==='1', auth=useAuth()
  if(!demo&&auth.loading) return <main className="p-6"><Notice>Vérification de votre session…</Notice></main>
  if(!demo&&!auth.session) return <Navigate replace to="/connexion"/>
  if(!demo&&auth.profile?.role==='super_admin') return <Navigate replace to="/super-admin"/>
  if(!demo&&!auth.profile?.cabinet_id) return <main className="mx-auto max-w-xl space-y-5 p-6"><Brand/><h1 className="text-3xl font-extrabold">Espace en cours d’activation</h1><Notice>Votre espace est temporairement indisponible. Contactez l’administrateur de la plateforme.</Notice><button className={secondary} onClick={()=>void auth.logout()}>Déconnexion</button></main>
  return <Workspace key={demo?'demo':auth.profile?.cabinet_id} demo={demo} cabinetId={auth.profile?.cabinet_id??''} role={auth.profile?.role}/>
}

function Workspace({demo,cabinetId,role}:{demo:boolean;cabinetId:string;role?:string}){
  const auth=useAuth(),d=useDemo(),[query,setQuery]=useSearchParams(), section=query.get('vue')??'today'
  const [remote,setRemote]=useState<{cabinet:Cabinet|null; patients:Patient[]; appointments:Appointment[]; audit:Audit[]}>({cabinet:null,patients:[],appointments:[],audit:[]})
  const [dataError,setDataError]=useState('')
  const [notice,setNotice]=useState(''),[date,setDate]=useState(day()),[mode,setMode]=useState('Jour'),[filter,setFilter]=useState(''),[search,setSearch]=useState(''),[cashDate,setCashDate]=useState(day()),[dialog,setDialog]=useState(''),[editing,setEditing]=useState<Patient|null>(null),[settling,setSettling]=useState<Appointment|null>(null),[busy,setBusy]=useState(false),[arabic,setArabic]=useState(false),[today,setToday]=useState(day())
  const [secPerms, setSecPerms] = useState<SecPermissions>({ agenda: true, patients: true, cash: true, block: true });
  const [secName, setSecName] = useState<string>('');
  useEffect(()=>{const t=window.setInterval(()=>setToday(day()),30000);return()=>clearInterval(t)},[])
  const specParam=query.get('specialite')
  const c=demo?{...d.cabinet,specialty:specParam!==null?specialties[Number(specParam)]??d.cabinet.specialty:d.cabinet.specialty}:remote.cabinet
  const patients=demo?d.patients:remote.patients, appointments=demo?d.appointments:remote.appointments, audit=demo?d.audit:remote.audit
  const weekStart=shiftDay(date,-((new Date(`${date}T12:00:00Z`).getUTCDay()+6)%7))
  const weekEnd=shiftDay(weekStart,6)
  const load=useCallback(async()=>{
    if(demo||!cabinetId)return
    const start=[today,weekStart,cashDate].sort()[0], end=[today,weekEnd,cashDate].sort().at(-1)!
    const [c,p,a,l]=await Promise.all([
      db.from('cabinets').select('*').eq('id',cabinetId).maybeSingle(),
      db.from('patients').select('*').eq('cabinet_id',cabinetId).order('name').range(0,499),
      db.from('appointments').select('*').eq('cabinet_id',cabinetId).gte('date',start).lte('date',end).order('date').order('time').range(0,999),
      role==='doctor'?db.from('audit_logs').select('*').eq('cabinet_id',cabinetId).order('created_at',{ascending:false}).limit(100):Promise.resolve({data:[],error:null}),
    ])
    if(c.error){setNotice('Impossible de charger le cabinet. Vérifiez votre connexion et les migrations.');return}
    const cabinet=c.data&&toPublicCabinet(c.data,c.data.slug)
    if (cabinet && c.data) { (cabinet as any).consultation_duration = Number(c.data.consultation_duration ?? 30); (cabinet as any).control_duration = Number(c.data.control_duration ?? 15); (cabinet as any).weekly_hours = c.data.weekly_hours ?? null; }
    if (role === 'secretary') {
      const { data: uData } = await db.auth.getUser();
      const uid = uData?.user?.id;
      if (uid) {
        const { data: prof } = await db.from('profiles').select('permissions, full_name').eq('id', uid).maybeSingle();
        if (prof?.permissions) {
          setSecPerms({
            agenda: Boolean(prof.permissions.agenda),
            patients: Boolean(prof.permissions.patients),
            cash: Boolean(prof.permissions.cash),
            block: Boolean(prof.permissions.block),
          });
        }
        if (prof?.full_name) {
          setSecName(prof.full_name);
        }
      }
    }
    if(!cabinet){setNotice('Le cabinet est inaccessible, suspendu ou expiré.');setRemote({cabinet:null,patients:[],appointments:[],audit:[]});return}
    setDataError(p.error||a.error||l.error?'Certains dossiers ou rendez-vous n’ont pas pu être chargés.':'')
    const statusToNum: Record<string, number> = { confirmed: 0, waiting: 1, in_consultation: 2, completed: 3, no_show: 4, cancelled: 4 };
const payToFr: Record<string, string> = {
  paid_cash: 'Espèces',
  paid_card: 'Carte bancaire',
  paid_cheque: 'Chèque',
  paid_mutuelle: 'Mutuelle / Tiers payant',
};
const normAppts = (a.data ?? []).map((row: any) => ({
  ...row,
  status: typeof row.status === 'number' ? row.status : (statusToNum[String(row.status)] ?? 0),
  payment: row.payment ?? (row.payment_status && row.payment_status !== 'unpaid' ? (payToFr[row.payment_status] ?? row.payment_status) : null),
  ticket: row.ticket ?? row.queue_number ?? 1,
  amount: Number(row.amount ?? row.price ?? 0),
}));
setRemote(previous=>({cabinet,patients:p.error?previous.patients:p.data??[],appointments:a.error?previous.appointments:normAppts,audit:l.error?previous.audit:l.data??[]}))
  },[demo,cabinetId,today,weekStart,weekEnd,cashDate,role])
  useEffect(()=>{
    if(demo)return
    void load()
    const interval=window.setInterval(()=>void load(),12000)
    return()=>clearInterval(interval)
  },[demo,load])
  function go(key:string){setNotice('');const next=new URLSearchParams(query);if(key==='today')next.delete('vue');else next.set('vue',key);setQuery(next)}
  function close(){setDialog('');setSettling(null);setEditing(null)}
  const allToday=appointments.filter(a=>a.date===today&&!a.blocked).sort((a,b)=>a.time.localeCompare(b.time))
  const visibleAgenda=appointments.filter(a=>(mode==='Jour'?a.date===date:a.date>=weekStart&&a.date<=weekEnd)&&(filter===''||(!a.blocked&&a.status===Number(filter)))).sort((a,b)=>`${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  const cash=appointments.filter(a=>a.date===cashDate&&a.status===3&&a.payment&&!a.blocked)
  const total=(list:Appointment[])=>list.reduce((sum,a)=>sum+(a.payment&&a.status===3?a.amount:0),0)
  const lookup=(pid:string|null)=>patients.find(p=>p.id===pid)
  const errorMessage=(message:string)=>setNotice(message)
   async function updateAppointment(a:Appointment,values:Partial<Appointment>){
    if(busy)return false;setBusy(true);setNotice('')
    if(demo)d.setAppointments(list=>list.map(item=>item.id===a.id?{...item,...values}:item))
    else{
      const numToStatus = ['confirmed', 'waiting', 'in_consultation', 'completed', 'no_show'];
      const dbValues: any = { ...values };
      if (typeof values.status === 'number') dbValues.status = numToStatus[values.status] ?? 'confirmed';
      if ('payment' in values) {
              if ('payment' in values) {
        const frToPay: Record<string, string> = {
          'Espèces': 'paid_cash',
          'Carte bancaire': 'paid_card',
          'Chèque': 'paid_cheque',
          'Mutuelle / Tiers payant': 'paid_mutuelle',
        };
        dbValues.payment_status = values.payment ? (frToPay[String(values.payment)] ?? 'paid_cash') : 'unpaid';
        delete dbValues.payment;
      }
        delete dbValues.payment;
      }
      if ('amount' in values) dbValues.price = values.amount;
      const {error}=await db.from('appointments').update(dbValues).eq('id',a.id).eq('cabinet_id',cabinetId).select('id').single();
      if(error){errorMessage('Mise à jour impossible. Réessayez.');setBusy(false);return false}
      await load()
    }
    setBusy(false);return true
  }
    const [blockDates, setBlockDates] = useState<string[]>([]);
  const [blockTimes, setBlockTimes] = useState<string[]>([]);
  const [blockMonth, setBlockMonth] = useState<string>(() => today.slice(0, 7));

  function openBlockModal() {
    setNotice('');
    const baseDate = section === 'agenda' ? date : today;
    setBlockDates([baseDate]);
    setBlockTimes([]);
    setBlockMonth(baseDate.slice(0, 7));
    setDialog('block');
  }

  function generateCabinetSlots(): string[] {
    if (!c) return [];
    const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
    const toStr = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const start = toMin(c.starts ? c.starts.slice(0, 5) : '09:00');
    const end = toMin(c.ends ? c.ends.slice(0, 5) : '18:00');
    const step = Number((c as any).consultation_duration || 30);
    const list: string[] = [];
    for (let t = start; t + step <= end; t += step) list.push(toStr(t));
    return list;
  }

  async function saveMultiBlock(e: FormEvent<HTMLFormElement>) {
    const f = formValues(e);
    if (!c || busy) return;
    if (!blockDates.length || !blockTimes.length) {
      errorMessage('Sélectionnez au moins un jour sur le calendrier et un créneau horaire.');
      return;
    }
    const reason = String(f.get('reason') || 'Créneau bloqué').trim();
    setBusy(true);
    setNotice('');

    try {
      if (demo) {
        for (const dStr of blockDates) {
          for (const tStr of blockTimes) {
            if (!appointments.some((a) => a.date === dStr && a.time.slice(0, 5) === tStr)) {
              d.setAppointments((list) => [
                ...list,
                { id: id(), date: dStr, time: tStr, patient_id: null, reason, status: 0, blocked: true, amount: 0, payment: null, ticket: 0 },
              ]);
            }
          }
        }
        close();
        setNotice('Créneau(x) bloqué(s) en mode démo.');
      } else {
        const { data: count, error } = await db.rpc('doctor_block_slots', {
          p_cabinet_id: c.id,
          p_dates: blockDates,
          p_times: blockTimes,
          p_reason: reason,
        });
        if (error) {
          errorMessage(`Erreur blocage : ${error.message}`);
          return;
        }
        await load();
        close();
        setNotice(`${Number(count ?? 0)} créneau(x) bloqué(s) sur ${blockDates.length} jour(s).`);
      }
    } finally {
      setBusy(false);
    }
  }
  async function addAppointment(e:FormEvent<HTMLFormElement>){
    const f=formValues(e);if(!c||busy)return
    const block=dialog==='block', rdvDate=String(f.get('date')),time=String(f.get('time')),patientId=String(f.get('patient')??'')
    const name=String(f.get('name')??'').trim(),phone=telephone(String(f.get('phone')??''))
    const validTime=/^\d\d:(00|30)$/.test(time)
    if(!validTime){errorMessage('Utilisez un horaire à l’heure ou à la demi-heure.');return}
    if(!block&&!patientId&&(name.length<2||!(/^\+212[67]\d{8}$/.test(phone)))){errorMessage('Sélectionnez un patient ou renseignez son nom et son mobile marocain.');return}
    if(appointments.some(a=>a.date===rdvDate&&a.time.slice(0,5)===time)){errorMessage('Ce créneau est déjà occupé.');return}
    setBusy(true);setNotice('')
    const reason=String(f.get('reason')), amount=block?0:Number(f.get('amount'))
    if(demo){
      const pid=block?null:patientId||id(),ticket=block?0:Math.max(0,...appointments.filter(a=>a.date===rdvDate).map(a=>a.ticket))+1
      if(pid&&!patientId){d.setPatients(list=>[...list,{...blankPatient,id:pid,name,phone}]);logDemo('INSERT',pid)}
      d.setAppointments(list=>[...list,{id:id(),date:rdvDate,time,patient_id:pid,reason,status:0,blocked:block,amount,payment:null,ticket}])
            } else {
          const { error } = await db.from('appointments').insert({
            cabinet_id: c.id,
            date: dStr,
            time: tStr,
            patient_id: null,
            reason,
            status: 'confirmed',
            blocked: true,
            amount: 0,
            price: 0,
          });
          if (!error) createdCount++;
        }
    setBusy(false);close();setNotice(block?'Créneau bloqué.':'Rendez-vous ajouté.')
  }
  async function removeBlock(a:Appointment){
    if(demo)d.setAppointments(list=>list.filter(item=>item.id!==a.id))
    else{const {error}=await db.from('appointments').delete().eq('id',a.id).eq('cabinet_id',cabinetId).select('id').single();if(error){errorMessage('Suppression impossible.');return}await load()}
    setNotice('Créneau débloqué.')
  }
  function logDemo(action:string,patientId:string){d.setAudit(list=>[{id:id(),actor_id:'Équipe démo',action,patient_id:patientId,created_at:new Date().toISOString()},...list])}
  async function savePatient(e:FormEvent<HTMLFormElement>){
    const f=formValues(e);if(busy)return
    const value={...blankPatient,name:String(f.get('name')).trim(),phone:telephone(String(f.get('phone'))),cin:String(f.get('cin')),insurance:String(f.get('insurance')),allergies:String(f.get('allergies')),history:String(f.get('history')),notes:String(f.get('notes')),sessions:Number(f.get('sessions')??editing?.sessions??0),package_total:Number(f.get('total')??editing?.package_total??10)}
    if(value.name.length<2||!(/^\+212[67]\d{8}$/.test(value.phone))||value.sessions>value.package_total){errorMessage('Vérifiez le nom, le mobile marocain et le nombre de séances.');return}
    setBusy(true);setNotice('')
    if(demo){const pid=editing?.id??id();d.setPatients(list=>editing?list.map(p=>p.id===pid?{...value,id:pid}:p):[...list,{...value,id:pid}]);logDemo(editing?'UPDATE':'INSERT',pid)}
    else{const operation=editing?db.from('patients').update(value).eq('id',editing.id).eq('cabinet_id',cabinetId):db.from('patients').insert({...value,cabinet_id:cabinetId});const {error}=await operation.select('id').single();if(error){errorMessage('Impossible d’enregistrer ce dossier.');setBusy(false);return}await load()}
    setBusy(false);close();setNotice('Dossier patient enregistré.')
  }
  async function deletePatient(){
    if(!editing||busy)return
    if(!window.confirm('Supprimer le dossier patient ? Les rendez-vous sont conservés sans lien avec le dossier.'))return
    setBusy(true)
    if(demo){const pid=editing.id;d.setPatients(list=>list.filter(p=>p.id!==pid));d.setAppointments(list=>list.map(a=>a.patient_id===pid?{...a,patient_id:null}:a));logDemo('DELETE',pid)}
    else{const {error}=await db.from('patients').delete().eq('id',editing.id).eq('cabinet_id',cabinetId).select('id').single();if(error){errorMessage('Suppression impossible.');setBusy(false);return}await load()}
    setBusy(false);close();setNotice('Dossier supprimé.')
  }
  const [photoData, setPhotoData] = useState<string>('');
  useEffect(() => { if (c?.photo) setPhotoData(c.photo); }, [c?.photo]);

  function handlePhotoUpload(e: any) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 280;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoData(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }
    async function saveCabinet(e:FormEvent<HTMLFormElement>){
    const f=formValues(e);if(!c||busy)return
    const weekly_hours: Record<string, { open: boolean; starts: string; ends: string }> = {};
    const openDays: number[] = [];
    for (let i = 0; i < 7; i++) {
      const isOpen = f.get(`day_open_${i}`) === 'on';
      const s = String(f.get(`day_starts_${i}`) || '09:00');
      const endVal = String(f.get(`day_ends_${i}`) || '18:00');
      if (isOpen && s >= endVal) {
        errorMessage(`Vérifiez les horaires du ${dayNames[i]} : l'ouverture doit être avant la fermeture.`);
        return;
      }
      weekly_hours[String(i)] = { open: isOpen, starts: s, ends: endVal };
      if (isOpen) openDays.push(i);
    }
    if (!openDays.length) {
      errorMessage('Activez au moins un jour d’ouverture.');
      return;
    }
    const value={
      name: c.name,
      slug: c.slug,
      specialty: c.specialty,
      city:String(f.get('city')),
      address:String(f.get('address')),
      languages:String(f.get('languages')),
      photo:photoData || c.photo || '',
      primary_color:String(f.get('color')),
      starts: weekly_hours['1']?.starts || '09:00',
      ends: weekly_hours['1']?.ends || '18:00',
      fee:Number(f.get('fee')),
      show_fee: f.get('show_fee') === 'on',
      control_is_free: f.get('control_is_free') === 'on',
      control_fee: Number(f.get('control_fee') || 0),
      consultation_duration: Number(f.get('slot_duration') || 30),
      control_duration: Number(f.get('slot_duration') || 30),
      header_notes: String(f.get('header_notes') ?? ''),
      days: openDays,
      weekly_hours,
    }
    setBusy(true)
    if(demo){d.setCabinet({...c,...value});const next=new URLSearchParams(query);next.delete('specialite');setQuery(next)}
    else {const {error}=await db.from('cabinets').update(value).eq('id',c.id).select('id').single();if(error){errorMessage(`Modification refusée : ${error.message}`);setBusy(false);return}await load()}
    setBusy(false);setNotice('Paramètres du cabinet enregistrés.')
  }
  async function saveCabinetPhone(e:FormEvent<HTMLFormElement>){
    const f=formValues(e);if(!c||busy)return
    const phone=cabinetTelephone(String(f.get('phone')??''))
    if(phone&&!validCabinetTelephone(phone)){errorMessage('Saisissez un numéro valide, par exemple au format 05 XX XX XX XX ou +212…');return}
    setBusy(true);setNotice('')
    try{
      if(demo)d.setCabinet(previous=>({...previous,phone}))
      else {
        const {error}=await db.from('cabinets').update({phone}).eq('id',c.id).select('id').single()
        if(error){errorMessage(`Téléphone non enregistré : ${error.message}`);return}
        setRemote(previous=>({...previous,cabinet:previous.cabinet?{...previous.cabinet,phone}:null}))
      }
      setNotice(phone?'Téléphone du cabinet enregistré.':'Téléphone du cabinet retiré.')
    }catch{
      errorMessage('Téléphone non enregistré : connexion à Supabase impossible.')
    }finally{setBusy(false)}
  }
  if(!c)return <main className="space-y-4 p-6"><Brand/><Notice>{notice||'Chargement de votre cabinet…'}</Notice><button className={secondary} onClick={()=>void auth.logout()}>Déconnexion</button></main>
  const canManage=demo||role==='doctor', publicPath=`/c/${c.slug}${demo?'?demo=1':''}`
  const metrics=[['Attendus',allToday.filter(a=>a.status===0).length,CalendarDays,'bg-blue-100 text-blue-800'],['En salle',allToday.filter(a=>a.status===1).length,UsersRound,'bg-amber-100 text-amber-900'],['Consultés',allToday.filter(a=>a.status===3).length,CircleCheck,'bg-emerald-100 text-emerald-900'],['Recette du jour',money(total(allToday)),Wallet,'bg-violet-100 text-violet-900']] as const
  const titles:Record<string,string>={today: role === 'secretary' && secName ? `Bonjour, ${secName}` : `Bonjour, ${c.name.replace(/^Dr[.]?\s*/,'Dr. ')}`,agenda:'Agenda du cabinet',patients:'Dossiers patients',cash:'Caisse et facturation',settings:'Mon cabinet',audit:'Journal d’audit'}
  const showRows=(list:Appointment[],showDate=false)=><div className={`${card} divide-y divide-line`}>
    {!list.length&&<p className="p-5 text-sm text-muted">Aucun rendez-vous pour cette sélection.</p>}
    {list.map(a=>{const p=lookup(a.patient_id);return <article key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4"><div className="w-20 shrink-0 text-sm font-extrabold">{a.time.slice(0,5)}{showDate&&<span className="block text-xs font-semibold text-muted">{a.date.slice(8)}/{a.date.slice(5,7)}</span>}</div><div className="min-w-[135px] grow"><div className="font-bold">{a.blocked?'Créneau bloqué':p?.name??'Patient non associé'}</div><div className="mt-1 text-sm text-muted">{a.reason}{!a.blocked&&` · Ticket ${a.ticket}`}</div></div>{a.blocked?<button className={secondary} onClick={()=>void removeBlock(a)}>Débloquer</button>:<><Status value={a.status}/>{a.status<3&&(canManage||secPerms.cash||a.status<2)&&<button disabled={busy} className={secondary} onClick={()=>{if(a.status===2){setSettling(a);setDialog('pay')}else void updateAppointment(a,{status:a.status+1})}}>{['Marquer arrivé','Démarrer','Terminer & encaisser'][a.status]}</button>}{a.status<2&&<button disabled={busy} className={secondary} onClick={()=>void updateAppointment(a,{status:4})}>Absent</button>}{a.status===4&&<button disabled={busy} className={secondary} onClick={()=>void updateAppointment(a,{status:0})}>Rétablir</button>}{p?.phone&&<a aria-label={`Rappel WhatsApp pour ${p.name}`} title="Rappel WhatsApp" className={`${secondary} px-3 text-emerald-800`} href={whatsapp(p.phone,arabic?`تذكير بموعدكم يوم ${a.date} الساعة ${a.time.slice(0,5)}.`:`Bonjour, rappel de votre rendez-vous le ${a.date} à ${a.time.slice(0,5)}.`)} target="_blank" rel="noreferrer"><MessageCircle size={17}/></a>}</>}</article>})}
  </div>
  return <div className="min-h-screen bg-[#f5f8fd]" style={{'--accent':readableColor(c.primary_color)} as CSSProperties}>
    <header className="border-b border-line bg-white"><div className="mx-auto flex max-w-[1450px] flex-wrap items-center justify-between gap-2 px-5 py-3"><Brand/><div className="flex flex-wrap items-center gap-2"><Link className={secondary} to={publicPath}>Page patient <ExternalLink size={15}/></Link><button type="button" className={secondary} onClick={()=>{setNotice('');setDialog('password')}}><KeyRound size={16}/> Mot de passe</button>{demo?<Link className={secondary} to="/"><LogOut size={17}/> Quitter la démo</Link>:<button className={secondary} onClick={()=>void auth.logout()}><LogOut size={17}/> Déconnexion</button>}</div></div></header>
    <div className="mx-auto grid max-w-[1450px] gap-5 px-5 py-6 lg:grid-cols-[220px_minmax(0,1fr)]"><aside className={`${card} h-fit p-3`}><div className="mb-3 flex items-center gap-2 px-1 py-2"><Avatar name={c.name} photo={c.photo}/><div className="min-w-0"><div className="break-words text-sm font-extrabold">{c.name}</div><div className="text-xs font-bold text-muted">{c.specialty}</div></div></div><nav className="flex flex-wrap gap-1 lg:grid" aria-label="Navigation du cabinet">{sections.filter(([key])=>canManage || (!['audit','settings'].includes(key) && (key==='today' || (key==='agenda'&&secPerms.agenda) || (key==='patients'&&secPerms.patients) || (key==='cash'&&secPerms.cash)))).map(([key,name,Icon])=><button key={key} aria-current={section===key?'page':undefined} className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-sm font-bold ${section===key?'bg-blue-100 text-blue-900':'text-muted hover:bg-slate-100'}`} onClick={()=>go(key)}><Icon size={17}/>{name}</button>)}</nav></aside>
    <main className="min-w-0 space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold capitalize text-muted">{labelDate(today)}</p><h1 className="mt-1 text-[clamp(1.7rem,4vw,2.45rem)] leading-tight font-extrabold tracking-tight">{titles[section]??'Cabinet'}</h1></div>{(section==='today'||section==='agenda')&&<button className={primary} onClick={()=>{setNotice('');setDialog('new')}}><Plus size={18}/> RDV téléphonique / sans RDV</button>}</div>
    {role === 'secretary' && section === 'today' && (
  <p className="mt-1 text-sm font-bold text-sky-700">Cabinet {c.name.replace(/^Dr[.]?\s*/i, 'Dr. ')}</p>
)}
    {demo&&<Notice>Mode démo · Données fictives, conservées uniquement pendant cette session de navigation.</Notice>}
    {section!=='settings'&&<Notice>{dataError}</Notice>}
    {!dialog&&<Notice>{notice}</Notice>}
    {section==='today'&&<><div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{metrics.filter(([name])=>canManage||secPerms.cash||name!=='Recette du jour').map(([name,value,Icon,color])=><div key={name} className={`${card} p-4`}><span className={`inline-flex rounded-lg p-2 ${color}`}><Icon size={19}/></span><div className="mt-3 text-2xl font-extrabold">{value}</div><div className="mt-1 text-sm font-bold text-muted">{name}</div></div>)}</div><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold">Salle d’attente</h2><button className={secondary} aria-pressed={arabic} onClick={()=>setArabic(!arabic)}>Rappel WhatsApp : {arabic?'العربية':'Français'}</button></div>{showRows(allToday)}</>}
    {section==='agenda'&&(canManage||secPerms.agenda)&&<><div className={`${card} flex flex-wrap items-center gap-2 p-3`}><button aria-label="Période précédente" className={secondary} onClick={()=>setDate(shiftDay(date,mode==='Jour'?-1:-7))}><ArrowLeft size={17}/></button><input aria-label="Date d’agenda" type="date" className={`${field} w-auto`} value={date} onChange={e=>{if(e.target.value)setDate(e.target.value)}}/><button aria-label="Période suivante" className={secondary} onClick={()=>setDate(shiftDay(date,mode==='Jour'?1:7))}><ArrowRight size={17}/></button>{['Jour','Semaine'].map(m=><button key={m} aria-pressed={m===mode} className={m===mode?primary:secondary} onClick={()=>setMode(m)}>{m}</button>)}<select aria-label="Filtrer par statut" className={`${field} w-auto max-w-full`} value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Tous les statuts</option>{statuses.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>{(canManage || secPerms.block) && <button className={secondary} onClick={openBlockModal}>Bloquer un créneau</button>}</div>{mode==='Jour'?showRows(visibleAgenda):<div className="grid gap-3">{Array.from({length:7},(_,i)=>shiftDay(weekStart,i)).map(dt=><section key={dt}><h2 className="mb-2 text-sm font-extrabold capitalize">{labelDate(dt)}</h2>{showRows(visibleAgenda.filter(a=>a.date===dt))}</section>)}</div>}</>}
    {section==='patients'&&(canManage||secPerms.patients)&&<><div className="flex flex-wrap gap-3"><input aria-label="Rechercher un patient" placeholder="Nom, CIN ou téléphone" className={`${field} max-w-sm`} value={search} onChange={e=>setSearch(e.target.value)}/><button className={primary} onClick={()=>{setNotice('');setDialog('patient')}}><Plus size={17}/> Nouveau patient</button></div><div className={`${card} divide-y divide-line`}>{patients.filter(p=>`${p.name??''} ${p.cin??''} ${p.phone??''}`.toLowerCase().includes((search??'').toLowerCase())).map(p=><div key={p.id} className="flex flex-wrap items-center gap-3 p-4"><Avatar name={p.name??'Patient'}/><div className="min-w-28 grow"><div className="font-extrabold">{p.name}</div><div className="text-sm text-muted">{p.phone||'Téléphone non renseigné'} · {p.insurance}</div></div><button className={secondary} onClick={()=>{setNotice('');setEditing(p);setDialog('patient')}}>Ouvrir le dossier</button></div>)}{!patients.some(p=>`${p.name??''} ${p.cin??''} ${p.phone??''}`.toLowerCase().includes((search??'').toLowerCase()))&&<p className="p-4 text-sm text-muted">Aucun patient trouvé.</p>}</div></>}
    {section==='cash'&&(canManage||secPerms.cash)&&<><div className={`${card} flex flex-wrap items-end gap-3 p-4`}><Label name="Date des encaissements"><input className={field} value={cashDate} type="date" onChange={e=>{if(e.target.value)setCashDate(e.target.value)}}/></Label><button className={secondary} onClick={()=>download(new Blob(['\ufeff'+[['Heure','Ticket','Moyen','Montant MAD'],...cash.map(a=>[a.time,a.ticket,a.payment??'',a.amount])].map(row=>row.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),`caisse-${cashDate}.csv`)}>Exporter CSV</button><button className={secondary} onClick={()=>{if(!printReport(`Caisse · ${cashDate}`,[c.name,...cash.map(a=>`${a.time.slice(0,5)} · Ticket ${a.ticket} · ${a.payment} · ${money(a.amount)}`),`Total : ${money(total(cash))}`]))errorMessage('Autorisez les fenêtres contextuelles pour imprimer.')}}>Imprimer / PDF</button></div><div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{payments.map(p=><div className={`${card} p-4`} key={p}><div className="text-sm font-bold text-muted">{p}</div><strong>{money(total(cash.filter(a=>a.payment===p)))}</strong></div>)}</div><div className={`${card} divide-y divide-line`}><div className="p-4 font-extrabold">Total encaissé : {money(total(cash))}</div>{cash.map(a=><div className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm font-bold" key={a.id}><div><div>{a.time.slice(0,5)} · Ticket {a.ticket} · {lookup(a.patient_id)?.name ?? 'Patient'}</div>{(a as any).invoice_details&&<div className="text-xs font-medium text-muted mt-0.5">{(a as any).invoice_details}</div>}</div><div className="flex items-center gap-2"><span>{a.payment} · {money(a.amount)}</span><button type="button" className={secondary} onClick={()=>{if(!printReceipt({cabinet:c,appointment:a,patientName:lookup(a.patient_id)?.name ?? 'Patient'}))errorMessage('Autorisez les fenêtres contextuelles pour imprimer.')}}>Reçu</button></div></div>)}{!cash.length&&<p className="p-4 text-sm text-muted">Aucun encaissement pour cette date.</p>}</div></>}
    {section==='settings'&&canManage&&<><form onSubmit={saveCabinetPhone} className={`${card} grid items-end gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_auto]`}>
      <Label name="Téléphone du cabinet / Secrétariat"><input key={c.phone??''} name="phone" type="tel" autoComplete="tel" maxLength={32} defaultValue={c.phone??''} placeholder="+212…" className={field}/></Label>
      <button className={primary} disabled={busy}>Enregistrer le téléphone</button>
      <p className="text-sm text-muted sm:col-span-2">Ce numéro professionnel est visible dans l’annuaire et sur la page de rendez-vous.</p>
    </form><form onSubmit={saveCabinet} className={`${card} grid gap-4 p-5 sm:grid-cols-2`}>
      <Label name="Nom du cabinet (géré par l'administrateur)"><input value={c.name} disabled className={`${field} bg-slate-100 text-slate-500 cursor-not-allowed`}/></Label><Label name="Identifiant URL (géré par l'administrateur)"><input value={c.slug} disabled className={`${field} bg-slate-100 text-slate-500 cursor-not-allowed`}/></Label>      <Label name="Spécialité (gérée par l'administrateur)"><input value={c.specialty} disabled className={`${field} bg-slate-100 text-slate-500 cursor-not-allowed`}/></Label><Label name="Ville"><select name="city" defaultValue={c.city} className={field}>{MOROCCAN_CITIES.map(v=><option key={v}>{v}</option>)}</select></Label>
<Label name="Adresse exacte"><input name="address" defaultValue={c.address} required className={field}/></Label><Label name="Langues"><input name="languages" defaultValue={c.languages} required className={field}/></Label><Label name="Photo du médecin ou Logo du cabinet">
  <div className="flex items-center gap-3">
    {(photoData || c.photo) && (
      <img src={photoData || c.photo} alt="Aperçu" className="h-11 w-11 rounded-full object-cover border border-slate-200 shrink-0" />
    )}
    <input type="file" accept="image/*" onChange={handlePhotoUpload} className={`${field} py-1.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-sky-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-sky-700 hover:file:bg-sky-100`} />
  </div>
</Label>
<Label name="Couleur principale"><input name="color" type="color" defaultValue={c.primary_color} className={`${field} p-1`}/></Label>
      <div className="sm:col-span-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <div className="text-sm font-extrabold text-slate-900">Horaires d'ouverture et de fermeture par jour</div>
        <div className="divide-y divide-slate-200/70">
          {[1, 2, 3, 4, 5, 6, 0].map((dayIdx) => {
            const wh = (c as any).weekly_hours?.[String(dayIdx)];
            const isOpen = wh ? wh.open : (c.days ?? [1, 2, 3, 4, 5]).includes(dayIdx);
            const defStart = wh?.starts || c.starts?.slice(0, 5) || '09:00';
            const defEnd = wh?.ends || c.ends?.slice(0, 5) || '18:00';
            return (
              <div key={dayIdx} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <label className="inline-flex items-center gap-2.5 min-w-[130px] text-sm font-bold cursor-pointer">
                  <input type="checkbox" name={`day_open_${dayIdx}`} defaultChecked={isOpen} />
                  <span>{dayNames[dayIdx]}</span>
                </label>
                <div className="flex items-center gap-2">
                  <input type="time" name={`day_starts_${dayIdx}`} defaultValue={defStart} className={`${field} w-auto py-1.5 text-xs`} />
                  <span className="text-xs font-semibold text-slate-500">à</span>
                  <input type="time" name={`day_ends_${dayIdx}`} defaultValue={defEnd} className={`${field} w-auto py-1.5 text-xs`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Label name="Tarif de consultation (MAD)"><input name="fee" type="number" min="0" max="100000" step="0.01" defaultValue={c.fee} required className={field}/></Label><Label name="Tarif du contrôle (MAD) — si payant"><input name="control_fee" type="number" min="0" max="100000" step="0.01" defaultValue={c.control_fee ?? 100} className={field}/></Label>
<Label name="Durée d'un créneau (Consultation & Contrôle)">
<select key={(c as any).consultation_duration ?? 30} name="slot_duration" defaultValue={(c as any).consultation_duration ?? 30} className={field}>
    <option value="5">5 minutes</option>
    <option value="10">10 minutes</option>
    <option value="15">15 minutes</option>
    <option value="20">20 minutes</option>
    <option value="25">25 minutes</option>
    <option value="30">30 minutes</option>
    <option value="35">35 minutes</option>
    <option value="40">40 minutes</option>
    <option value="45">45 minutes</option>
    <option value="50">50 minutes</option>
    <option value="55">55 minutes</option>
    <option value="60">60 minutes (1 h)</option>
  </select>
</Label>
      <div className="sm:col-span-2"><Label name="En-tête d'impression / Cachet (INPE, diplômes, mention fiscale)"><textarea name="header_notes" rows={2} defaultValue={(c as any).header_notes ?? ''} placeholder="Ex: Docteur en Médecine • Lauréat Faculté de Casablanca • INPE : 123456789" className={field}/></Label></div>
<div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
    <input name="show_fee" type="checkbox" defaultChecked={c.show_fee !== false}/> Afficher les tarifs publiquement
  </label>
  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
    <input name="control_is_free" type="checkbox" defaultChecked={c.control_is_free !== false}/> Le contrôle est gratuit
  </label>
</div>
      <div className="flex flex-wrap gap-2 sm:col-span-2"><button className={primary} disabled={busy}>Enregistrer les paramètres</button><button type="button" className={secondary} onClick={async()=>{try{const url=await QRCode.toDataURL(new URL(publicPath,location.origin).href,{width:650,margin:4});const a=document.createElement('a');a.href=url;a.download=`qr-${c.slug}.png`;a.click()}catch{errorMessage('Impossible de générer le QR code.')}}}>Télécharger le QR code</button></div>
    </form><SecretariesPanel demo={demo} /></>}
    {section==='audit'&&canManage&&<div className={`${card} divide-y divide-line`}>{audit.map(l=><div key={l.id} className="flex flex-wrap justify-between gap-2 p-4 text-sm"><strong>{({INSERT:'Création',UPDATE:'Modification',DELETE:'Suppression'} as Record<string,string>)[l.action]??l.action}</strong><span className="break-all">Patient : {l.patient_id}</span><span className="break-all">Auteur : {l.actor_id??'Réservation publique'}</span><time dateTime={l.created_at}>{new Date(l.created_at).toLocaleString('fr-MA',{timeZone:'Africa/Casablanca'})}</time></div>)}{!audit.length&&<p className="p-4 text-sm text-muted">Aucune opération enregistrée.</p>}</div>}
    {!titles[section]||(!canManage&&['audit','settings'].includes(section))?<Notice>Vue indisponible pour votre rôle.</Notice>:null}
    </main></div>
    {dialog==='new'&&<Modal title="Ajouter un rendez-vous" onClose={close}><form onSubmit={addAppointment} className="grid gap-3">
    <Label name="Patient existant"><select name="patient" className={field}><option value="">Nouveau patient</option>{patients.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Label><Label name="Nom (nouveau patient)"><input name="name" className={field} maxLength={120}/></Label><Label name="Mobile (nouveau patient)"><input name="phone" type="tel" className={field}/></Label>
    <div className="grid grid-cols-2 gap-3"><Label name="Date"><input name="date" type="date" defaultValue={section==='agenda'?date:today} required className={field}/></Label><Label name="Heure"><input name="time" type="time" step={1800} defaultValue={c.starts?.slice(0,5)??'09:00'} required className={field}/></Label></div>
    <Label name="Motif"><input name="reason" defaultValue={reasons(c)[0]} maxLength={120} required className={field}/></Label><Label name="Montant (MAD)"><input className={field} name="amount" type="number" min="0" max="100000" step="0.01" required defaultValue={c.fee}/></Label><Notice>{notice}</Notice><button className={primary} disabled={busy}>Ajouter le rendez-vous</button></form></Modal>}
    {dialog==='block'&&<Modal title="Bloquer des créneaux (Calendrier)" onClose={close}>
      <form onSubmit={saveMultiBlock} className="grid gap-4">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-600">1. Sélectionnez les jours ({blockDates.length} sélectionné{blockDates.length > 1 ? 's' : ''})</span>
            <div className="flex items-center gap-1">
              <button type="button" className={`${secondary} px-2 py-1 text-xs`} onClick={() => {
                const [y, m] = blockMonth.split('-').map(Number);
                const prev = new Date(y, m - 2, 1);
                setBlockMonth(`${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`);
              }}>◀</button>
              <span className="px-2 text-xs font-bold capitalize">
                {new Date(`${blockMonth}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
              </span>
              <button type="button" className={`${secondary} px-2 py-1 text-xs`} onClick={() => {
                const [y, m] = blockMonth.split('-').map(Number);
                const next = new Date(y, m, 1);
                setBlockMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`);
              }}>▶</button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500 mb-1">
              {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((j) => <div key={j}>{j}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {(() => {
                const [y, m] = blockMonth.split('-').map(Number);
                const firstDay = new Date(y, m - 1, 1).getDay();
                const offset = firstDay === 0 ? 6 : firstDay - 1;
                const daysInMonth = new Date(y, m, 0).getDate();
                const cells = [];
                for (let i = 0; i < offset; i++) cells.push(<div key={`empty-${i}`} />);
                for (let dNum = 1; dNum <= daysInMonth; dNum++) {
                  const iso = `${blockMonth}-${String(dNum).padStart(2, '0')}`;
                  const active = blockDates.includes(iso);
                  cells.push(
                    <button
                      type="button"
                      key={iso}
                      onClick={() => setBlockDates((prev) => prev.includes(iso) ? prev.filter((x) => x !== iso) : [...prev, iso])}
                      className={`h-8 rounded-lg text-xs font-bold transition cursor-pointer ${active ? 'bg-sky-600 text-white shadow-xs' : 'bg-white text-slate-700 hover:bg-sky-50 border border-slate-200/70'}`}
                    >
                      {dNum}
                    </button>
                  );
                }
                return cells;
              })()}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-600">2. Cochez les créneaux ({blockTimes.length})</span>
            <div className="flex gap-1.5">
              <button type="button" className="text-xs font-bold text-sky-700 hover:underline cursor-pointer" onClick={() => setBlockTimes(generateCabinetSlots())}>Tout cocher</button>
              <span className="text-slate-300">|</span>
              <button type="button" className="text-xs font-medium text-slate-500 hover:underline cursor-pointer" onClick={() => setBlockTimes([])}>Vider</button>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto rounded-xl border border-slate-200 p-2 bg-white">
            {generateCabinetSlots().map((slot) => {
              const checked = blockTimes.includes(slot);
              return (
                <button
                  type="button"
                  key={slot}
                  onClick={() => setBlockTimes((prev) => prev.includes(slot) ? prev.filter((x) => x !== slot) : [...prev, slot])}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition cursor-pointer ${checked ? 'bg-amber-500 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-300'}`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        <Label name="Motif du blocage"><input name="reason" defaultValue="Indisponible / Pause" maxLength={120} required className={field}/></Label>
        <Notice>{notice}</Notice>
        <button className={primary} disabled={busy || !blockDates.length || !blockTimes.length}>
          {busy ? 'Blocage en cours...' : `Bloquer ${blockTimes.length * blockDates.length} créneau(x)`}
        </button>
      </form>
    </Modal>}
    {dialog==='password'&&<Modal title="Changer mon mot de passe" onClose={close}><ChangePasswordModal demo={demo} onSuccess={()=>{close();setNotice('Votre mot de passe a été modifié avec succès.')}}/></Modal>}    
    {dialog==='pay'&&settling&&<Modal title="Terminer et encaisser" onClose={close}>
      <CheckoutModal
        settling={settling}
        cabinet={c}
        busy={busy}
        notice={notice}
        onConfirm={async (payment, totalAmount, detailsSummary) => {
          if (await updateAppointment(settling, { status: 3, payment, amount: totalAmount })) {
            if (!demo) {
              await db.from('appointments').update({ invoice_details: detailsSummary }).eq('id', settling.id);
              await load();
            }
            close();
            setNotice(`Consultation terminée et encaissée (${money(totalAmount)}).`);
          }
        }}
      />
    </Modal>}
    {dialog==='patient'&&<Modal title={editing?.name??'Nouveau patient'} onClose={close}><PatientForm editing={editing} c={c} demo={demo} canManage={canManage} busy={busy} save={savePatient} remove={deletePatient} notice={notice} reportError={errorMessage}/></Modal>}
  </div>
}

function PatientForm({editing,c,demo,canManage,busy,save,remove,notice,reportError}:{editing:Patient|null;c:Cabinet;demo:boolean;canManage:boolean;busy:boolean;save:(event:FormEvent<HTMLFormElement>)=>void;remove:()=>void;notice:string;reportError:(message:string)=>void}){
  const [teeth,setTeeth]=useState<number[]>([]),[documentText,setDocumentText]=useState(''),[visits,setVisits]=useState<Appointment[]>([]),[visitError,setVisitError]=useState(''), d=useDemo()
    const [medName,setMedName]=useState(''),[medQty,setMedQty]=useState(POSOLOGIE_OPTIONS.quantites[1]),[medFreq,setMedFreq]=useState(POSOLOGIE_OPTIONS.frequences[2]),[medMeal,setMedMeal]=useState(POSOLOGIE_OPTIONS.repas[2]),[medDur,setMedDur]=useState(POSOLOGIE_OPTIONS.durees[1])
  useEffect(()=>{if(demo||!editing)return;let live=true;void db.from('appointments').select('*').eq('cabinet_id',c.id).eq('patient_id',editing.id).order('date',{ascending:false}).limit(100).then(({data,error})=>{if(live){setVisits(data??[]);setVisitError(error?'Historique indisponible.':'')}});return()=>{live=false}},[demo,editing,c.id])
  const dental=(c.specialty ?? '').includes('Dentiste'),physio=(c.specialty ?? '').includes('Kinésithérapeute'),history=demo?d.appointments.filter(a=>editing&&a.patient_id===editing.id):visits
  const teethNumbers=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28,48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38]
  return <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
    <Label name="Nom complet"><input className={field} name="name" required maxLength={120} defaultValue={editing?.name}/></Label>
    <Label name="Téléphone"><input className={field} name="phone" type="tel" required defaultValue={editing?.phone} placeholder="+212 6…"/></Label>
    <Label name="CIN"><input className={field} name="cin" maxLength={25} defaultValue={editing?.cin}/></Label>
    <Label name="Mutuelle"><select className={field} name="insurance" defaultValue={editing?.insurance??'Aucune'}>{insurances.map(p=><option key={p}>{p}</option>)}</select></Label>
        {([['allergies','Allergies'],['history','Antécédents'],['notes','Notes du dossier']] as const).map(([key,title])=><div className="sm:col-span-2" key={key}><Label name={title}><textarea className={field} name={key} rows={2} maxLength={4000} defaultValue={editing?.[key]}/></Label></div>)}
        {physio?<><Label name="Séances réalisées"><input name="sessions" className={field} type="number" min="0" max="1000" defaultValue={editing?.sessions??0} required/></Label><Label name="Total du forfait"><input name="total" className={field} type="number" min="1" max="1000" defaultValue={editing?.package_total??10} required/></Label></>:canManage&&editing&&<fieldset className="grid gap-3 rounded-xl border border-sky-200 bg-sky-50/40 p-3.5 sm:col-span-2">
      <legend className="px-1.5 text-sm font-extrabold text-sky-900">{dental?'Schéma dentaire, actes et devis':'Ordonnance & Prescriptions rapides'}</legend>
      {dental&&<div className="grid grid-cols-4 gap-1 sm:grid-cols-8">{teethNumbers.map(t=><button type="button" key={t} aria-pressed={teeth.includes(t)} className={`${teeth.includes(t)?primary:secondary} px-1`} onClick={()=>setTeeth(v=>v.includes(t)?v.filter(x=>x!==t):[...v,t])}>{t}</button>)}</div>}
      <div className="grid gap-2 rounded-xl border border-sky-200/80 bg-white p-3">
        <div className="text-xs font-extrabold uppercase tracking-wide text-sky-800">Prescription de médicament (Maroc)</div>
        <select aria-label="Choisir un médicament" className={field} value={medName} onChange={e=>setMedName(e.target.value)}>
          <option value="">1. Sélectionner un médicament...</option>
          {MEDICAL_CATALOG.medicaments.map(m=><option key={m} value={m}>{m}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <select aria-label="Quantité par prise" className={field} value={medQty} onChange={e=>setMedQty(e.target.value)}>
            {POSOLOGIE_OPTIONS.quantites.map(q=><option key={q} value={q}>{q}</option>)}
          </select>
          <select aria-label="Nombre de prises par jour" className={field} value={medFreq} onChange={e=>setMedFreq(e.target.value)}>
            {POSOLOGIE_OPTIONS.frequences.map(fr=><option key={fr} value={fr}>{fr}</option>)}
          </select>
          <select aria-label="Avant ou après le repas" className={field} value={medMeal} onChange={e=>setMedMeal(e.target.value)}>
            {POSOLOGIE_OPTIONS.repas.map(rp=><option key={rp} value={rp}>{rp}</option>)}
          </select>
          <select aria-label="Durée du traitement" className={field} value={medDur} onChange={e=>setMedDur(e.target.value)}>
            {POSOLOGIE_OPTIONS.durees.map(du=><option key={du} value={du}>{du}</option>)}
          </select>
        </div>
        <button type="button" disabled={!medName} className={primary} onClick={()=>{const line=`${medName} — ${medQty}, ${medFreq}, ${medMeal}, ${medDur}`;setDocumentText(prev=>prev?`${prev}\n${line}`:line);setMedName('')}}>+ Ajouter ce médicament à l’ordonnance</button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select aria-label="Ajouter une analyse biologique" className={field} value="" onChange={e=>{if(e.target.value){const val=e.target.value;setDocumentText(prev=>prev?`${prev}\n[Analyse biologique] ${val}`:`[Analyse biologique] ${val}`)}}}>
          <option value="">+ Analyse (B100–B591)...</option>
          {MEDICAL_CATALOG.analyses.map(a=><option key={a} value={a}>{a}</option>)}
        </select>
        <select aria-label="Ajouter une radio ou scanner" className={field} value="" onChange={e=>{if(e.target.value){const val=e.target.value;setDocumentText(prev=>prev?`${prev}\n[Imagerie] ${val}`:`[Imagerie] ${val}`)}}}>
          <option value="">+ Radio / Scanner / IRM...</option>
          {MEDICAL_CATALOG.imagerie.map(r=><option key={r} value={r}>{r}</option>)}
        </select>
        <select aria-label="Ajouter un acte médical" className={field} value="" onChange={e=>{if(e.target.value){const val=e.target.value;setDocumentText(prev=>prev?`${prev}\n[Acte / Soin] ${val}`:`[Acte / Soin] ${val}`)}}}>
          <option value="">+ Acte médical / Certificat...</option>
          {MEDICAL_CATALOG.actes.map(act=><option key={act} value={act}>{act}</option>)}
        </select>
      </div>
      <Label name={dental?'Actes, prescriptions et devis (MAD)':'Contenu de l’ordonnance (modifiable librement)'}><textarea className={`${field} bg-white`} rows={4} value={documentText} onChange={e=>setDocumentText(e.target.value)} placeholder="Sélectionnez un médicament, une analyse ou un examen ci-dessus..."/></Label>
      <div className="flex flex-wrap gap-2">
        <button className={primary} type="button" disabled={!documentText.trim()} onClick={()=>{if(!printModernPrescription({title:dental?'Devis & Prescription Dentaire':'Ordonnance Médicale',cabinetName:c.name,specialty:c.specialty,address:c.address,city:c.city,phone:c.phone,headerNotes:(c as any).header_notes||'',accentColor:c.primary_color,dateLabel:labelDate(day()),patientName:editing.name,patientCin:editing.cin,patientInsurance:editing.insurance,teeth:dental?teeth:undefined,content:documentText}))reportError('Autorisez les fenêtres contextuelles pour imprimer.')}}>Imprimer l’ordonnance couleur</button>
        {documentText.trim()&&<button type="button" className={secondary} onClick={()=>setDocumentText('')}>Effacer</button>}
      </div>
    </fieldset>}
    {editing&&<div className="sm:col-span-2"><h3 className="flex items-center gap-2 font-extrabold"><ClipboardList size={17}/> Historique des rendez-vous</h3><ul className="mt-2 space-y-1 text-sm text-muted">{history.map(a=><li key={a.id}>{a.date} · {a.reason} · {statuses[a.status]}</li>)}</ul>{!history.length&&<p className="mt-2 text-sm text-muted">{visitError||'Aucun rendez-vous associé.'}</p>}</div>}
    <div className="sm:col-span-2"><Notice>{notice}</Notice></div><button className={primary} disabled={busy}>Enregistrer le dossier</button>{editing&&canManage&&<button type="button" className={`${secondary} text-rose-800`} disabled={busy} onClick={remove}>Supprimer le dossier</button>}
  </form>
}
