import { Activity, ArrowDown, ArrowRight, BadgeCheck, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronRight, CirclePlay, Clock3, Globe2, HeartPulse, LayoutGrid, LockKeyhole, ShieldCheck, Stethoscope, UsersRound, Wallet, Settings2, Sparkles, Smile, HandHeart, Baby, Menu, CircleCheck, Phone, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { day, labelDate } from './data'
import { directoryPath, PractitionerSearch } from './PractitionerSearch'
import { Avatar, Brand, Status, card, primary, secondary } from './ui'

const COMMERCIAL_PHONE = '06 61 57 53 50'
const COMMERCIAL_TEL = 'tel:+212661575350'
function commercialWhatsApp(text: string) {
  return `https://wa.me/212661575350?text=${encodeURIComponent(text)}`
}

const metrics = [
  {name:'RDV aujourd’hui', value:'18', icon:CalendarDays, style:'bg-blue-100 text-blue-700'},
  {name:'En salle', value:'4', icon:UsersRound, style:'bg-amber-100 text-amber-800'},
  {name:'Consultés', value:'9', icon:CircleCheck, style:'bg-emerald-100 text-emerald-800'},
  {name:'Recette du jour', value:'2 250 DH', icon:Wallet, style:'bg-violet-100 text-violet-800'},
]
const previewRows = [['09:00','Salma El Mansouri','Consultation générale',3],['09:30','Youssef Benali','Consultation de suivi',2],['10:00','Nadia Berrada','Première consultation',1],['10:30','Karim Alaoui','Consultation générale',0]] as const

function ProductPreview() {
  return <div className="relative mx-auto w-full max-w-[670px]">
    <div aria-hidden="true" className="absolute inset-x-5 inset-y-1 rounded-[32px] bg-blue-300/35 blur-3xl"/>
    <div className="relative overflow-hidden rounded-[19px] border border-[#d6e3f1] bg-white shadow-[0_22px_60px_#21569628]">
      <div className="flex h-11 items-center gap-3 border-b border-line bg-white px-4"><span aria-hidden="true" className="flex gap-1.5"><span className="size-2 rounded-full bg-[#f5818b]"/><span className="size-2 rounded-full bg-[#f6c772]"/><span className="size-2 rounded-full bg-[#66cba8]"/></span><span className="mx-auto inline-flex max-w-full items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 sm:px-9"><LockKeyhole size={11}/> app.mediflow.ma/dashboard</span><span className="w-8"/></div>
      <div className="flex bg-[#f6f9fd]">
        <aside className="hidden w-[27%] shrink-0 flex-col gap-2 border-r border-line bg-white p-3 sm:flex">
          <div className="mb-3 flex items-center gap-2 text-sm font-extrabold"><span className="rounded-lg bg-brand p-1.5 text-white"><Activity size={15}/></span>MediFlow</div>
          {([['Aujourd’hui',LayoutGrid],['Agenda',CalendarDays],['Patients',UsersRound],['Caisse',Wallet],['Mon cabinet',Settings2]] as const).map(([name,Icon],i)=><div key={name} className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold ${i===0?'bg-blue-50 text-blue-800':'text-muted'}`}><Icon size={14}/>{name}</div>)}
          <div className="mt-auto flex items-center gap-2 border-t border-line pt-3"><Avatar name="Amine Bennani" photo="/portrait-medecin.png" size="size-7"/><span className="text-xs font-bold">Dr. A. Bennani</span></div>
        </aside>
        <div className="min-w-0 flex-1 px-3 py-5 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><div className="text-xs font-bold capitalize text-muted">{labelDate(day())}</div><div className="mt-1 text-[21px] font-extrabold tracking-tight">Bonjour, Dr. Bennani</div></div><span className="rounded-lg bg-brand px-2 py-1.5 text-xs font-bold text-white">+ Nouveau RDV</span></div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{metrics.map(({name,value,icon:Icon,style})=><div key={name} className="rounded-xl border border-line bg-white p-2"><span className={`inline-flex rounded-md p-1 ${style}`}><Icon size={13}/></span><div className="mt-1.5 whitespace-nowrap text-sm font-extrabold">{value}</div><div className="mt-1 text-xs font-semibold leading-tight text-muted">{name}</div></div>)}</div>
          <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white"><div className="flex items-center justify-between gap-1 border-b border-line px-2.5 py-3"><span className="text-sm font-extrabold">Salle d’attente</span><span className="text-xs font-bold text-brand">En direct</span></div>{previewRows.map(([time,name,reason,status])=><div key={name} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-line px-2.5 py-2.5 last:border-0"><span className="text-xs font-bold text-muted">{time}</span><span className="min-w-0 text-xs font-extrabold">{name}<span className="mt-0.5 hidden font-medium text-muted min-[430px]:block">{reason}</span></span><Status value={status}/></div>)}</div>
        </div>
      </div>
    </div>
    <div className="absolute -bottom-6 right-1 flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 shadow-[0_10px_30px_#15386b20] sm:right-[-13px]"><span className="grid size-9 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Check size={19}/></span><span className="text-sm font-extrabold">Rendez-vous confirmé<span className="block text-xs font-semibold text-muted">Notification envoyée au patient</span></span></div>
  </div>
}
const features = [
  {icon:CalendarDays,title:'Réservation en ligne 24 h/24',desc:'Une page à votre nom pour remplir votre agenda, même quand le cabinet est fermé.',color:'bg-blue-100 text-blue-800'},
  {icon:UsersRound,title:'Salle d’attente en direct',desc:'Visualisez les arrivées et l’avancement des consultations en un coup d’œil.',color:'bg-emerald-100 text-emerald-800'},
  {icon:HeartPulse,title:'Dossiers patients centralisés',desc:'Retrouvez les informations essentielles et l’historique des consultations au même endroit.',color:'bg-violet-100 text-violet-800'},
]

const specTabs = ['Médecine Générale', 'Dentiste', 'Kinésithérapeute', 'Pédiatre'] as const

const specInfo = [
  {icon:Stethoscope,title:'Toute votre journée, au même endroit.', desc:'De la prise de rendez-vous à l’ordonnance imprimable, retrouvez rapidement les informations utiles pour votre consultation.',items:['Ordonnances imprimables','Historique de consultation','Salle d’attente centralisée']},
  {icon:Smile,title:'Un espace pensé pour les dentistes.',desc:'Sélectionnez les dents sur un schéma interactif et préparez un devis à imprimer.',items:['Schéma dentaire interactif','Devis imprimables','Suivi des consultations']},
  {icon:HandHeart,title:'Suivez chaque séance, sans perdre le fil.',desc:'Consultez le solde de séances et l’avancement du forfait directement depuis le dossier.',items:['Forfaits de séances','Progression par patient','Agenda des suivis']},
  {icon:Baby,title:'Plus de temps pour vos jeunes patients.',desc:'Accédez à l’historique, aux allergies et aux notes avant chaque consultation.',items:['Historique patient','Allergies visibles','Motifs adaptés']},
]

const plans = [
  ['Essentiel',199,'Pour démarrer votre cabinet.','Agenda et salle d’attente','Page de réservation publique','Dossiers patients'],
  ['Cabinet Pro',349,'Pour organiser toute votre équipe.','Tout ce qui est dans Essentiel','Modules de spécialité','Caisse et exports'],
  ['Clinique',599,'Pour les structures en croissance.','Tout ce qui est dans Cabinet Pro','Personnalisation de la marque','Espace de gestion cabinet'],
] as const

export default function Landing() {
  const navigate = useNavigate()
  const [spec,setSpec]=useState(0), [annual,setAnnual]=useState(false), [menu,setMenu]=useState(false)
  const DetailIcon=specInfo[spec].icon
  const nav = [['Fonctionnalités','#fonctionnalites'],['Spécialités','#specialites'],['Tarifs','#tarifs'],['Sécurité','#securite']]

  return <>
    <header className="relative z-10 border-b border-line bg-white">
      <div className="mx-auto flex min-h-[76px] max-w-[1320px] flex-wrap items-center justify-between gap-x-4 gap-y-0 px-5 py-2 sm:px-8 lg:px-10">
        <Brand/>
        <nav aria-label="Navigation principale" className="order-3 flex w-full items-center gap-5 md:order-0 md:w-auto">
          {nav.map(([name,href])=><a key={href} href={href} className="hidden min-h-11 items-center text-sm font-bold text-muted hover:text-brand xl:inline-flex">{name}</a>)}
          <Link to="/trouver-un-medecin" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-sm font-extrabold text-brand"><Stethoscope size={17} aria-hidden="true"/> Trouver un médecin</Link>
        </nav>
        <div className="flex items-center gap-2.5">
          <a href={COMMERCIAL_TEL} className="hidden min-h-11 items-center gap-1.5 px-2 text-xs font-bold text-slate-700 hover:text-brand lg:inline-flex"><Phone size={15} className="text-brand"/> {COMMERCIAL_PHONE}</a>
          <Link className="hidden min-h-11 items-center px-2 text-sm font-bold text-ink sm:flex" to="/connexion">Connexion</Link>
          <a href={commercialWhatsApp("Bonjour, je suis médecin et je souhaite une démonstration gratuite de MediFlow Maroc.")} target="_blank" rel="noreferrer" className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2.5 text-xs font-bold text-white transition"><MessageCircle size={15}/> WhatsApp Pro</a>
          <button aria-label="Menu" aria-expanded={menu} onClick={()=>setMenu(!menu)} className={`${secondary} px-2.5 xl:hidden`}><Menu size={21}/></button>
        </div>
      </div>
      {menu&&<nav aria-label="Menu mobile" className="grid border-t border-line px-5 pb-3 xl:hidden">
        {nav.map(([name,href])=><a key={href} href={href} onClick={()=>setMenu(false)} className="flex min-h-11 items-center text-sm font-bold">{name}</a>)}
        <Link className="flex min-h-11 items-center text-sm font-bold" to="/connexion">Connexion</Link>
        <a href={COMMERCIAL_TEL} className="flex min-h-11 items-center gap-2 text-sm font-bold text-brand"><Phone size={16}/> Appeler : {COMMERCIAL_PHONE}</a>
      </nav>}
    </header>
    <main>
      <section aria-label="Recherche patients" className="border-b border-blue-100 bg-[#f7faff]">
        <div className="mx-auto grid max-w-[1320px] items-center gap-3 px-5 py-4 sm:px-8 lg:grid-cols-[minmax(240px,.8fr)_minmax(0,1.6fr)] lg:px-10">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-800"><CalendarDays size={20} aria-hidden="true"/></span>
            <p className="text-sm font-bold text-muted"><strong className="text-ink">Vous êtes patient ?</strong> Trouvez un praticien et prenez RDV.</p>
          </div>
          <PractitionerSearch onSearch={(params) => navigate(directoryPath(params))} />
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-[#f2f8ff] bg-[radial-gradient(ellipse_at_87%_39%,#dcecff_0%,transparent_61%),linear-gradient(130deg,#f6faff,#ecf5ff)]">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(#78a4d75c_0.8px,transparent_0.8px)] bg-[size:23px_23px] [mask-image:linear-gradient(100deg,transparent_28%,black)]"/>
        <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 pt-12 pb-16 sm:px-8 sm:pt-[72px] sm:pb-[81px] lg:grid-cols-[.91fr_1.09fr] lg:gap-10 lg:px-10">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1.5 text-sm font-extrabold text-blue-800"><span className="size-2 rounded-full bg-brand"/> Pensé pour les cabinets au Maroc</div>
            <h1 className="max-w-[650px] text-[clamp(2.6rem,5vw,4.35rem)] leading-[1.065] font-extrabold tracking-[-0.065em]">Digitalisez votre cabinet médical <span className="text-brand">au Maroc.</span></h1>
            <p className="mt-5 max-w-[510px] text-[17px] leading-[1.75] text-muted sm:text-[18px]">Gérez vos rendez-vous, dossiers patients et encaissements dans un seul espace. Moins d’absences, plus de temps pour soigner.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={commercialWhatsApp("Bonjour, je souhaite démarrer un essai gratuit de 14 jours de MediFlow Maroc pour mon cabinet.")} target="_blank" rel="noreferrer" className={`${primary} min-h-12 px-5 shadow-[0_6px_17px_#1265d63a]`}>Demander mon essai gratuit <ArrowRight size={17}/></a>
              <Link to="/dashboard?demo=1" className={`${secondary} min-h-12 px-4`}><CirclePlay size={19} className="text-brand"/> Explorer la démo interactive</Link>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-emerald-700"/> Sans carte bancaire</span>
              <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-emerald-700"/> Installation rapide au cabinet</span>
              <a href={COMMERCIAL_TEL} className="inline-flex items-center gap-1.5 text-brand font-bold"><Phone size={15}/> {COMMERCIAL_PHONE}</a>
            </div>
          </div>
          <ProductPreview/>
        </div>
      </section>

      <div className="border-y border-line bg-white"><div className="mx-auto grid max-w-[1120px] grid-cols-2 gap-3 px-5 py-5 sm:grid-cols-4 sm:gap-6 sm:px-8">{([[ShieldCheck,'Confidentialité par cabinet'],[Globe2,'Conçu pour le Maroc'],[Clock3,'Réservation 24 h/24'],[LockKeyhole,'Accès sécurisé']] as const).map(([Icon,text])=><div key={text} className="flex items-center justify-center gap-2 text-sm font-bold text-muted"><Icon size={20} className="shrink-0 text-brand"/>{text}</div>)}</div></div>

      <section id="fonctionnalites" className="mx-auto max-w-[1200px] scroll-mt-8 px-5 py-16 text-center sm:px-8 sm:py-20"><div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-800"><Sparkles size={15}/> Un seul espace de travail</div><h2 className="text-3xl font-extrabold tracking-tight sm:text-[42px]">L’essentiel pour votre cabinet, au même endroit</h2><p className="mx-auto mt-4 max-w-[660px] text-base leading-relaxed text-muted">De la réservation en ligne à l’encaissement, simplifiez chaque étape du parcours patient.</p><div className="mt-9 grid gap-4 text-left md:grid-cols-3">{features.map(({icon:Icon,title,desc,color})=><article className={`${card} p-6`} key={title}><span className={`inline-flex rounded-xl p-3 ${color}`}><Icon size={23}/></span><h3 className="mt-4 text-lg font-extrabold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p></article>)}</div></section>
      <section id="specialites" className="scroll-mt-8 border-y border-line bg-[#f6faff] px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-[1020px]">
          <h2 className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">À chaque spécialité, ses outils</h2>
          <div className="mt-7 flex flex-wrap justify-center gap-2" aria-label="Spécialités">
            {specTabs.map((name,i)=><button key={name} aria-pressed={i===spec} onClick={()=>setSpec(i)} className={i===spec?primary:secondary}>{name}</button>)}
          </div>
          <div className={`${card} mt-6 grid items-center gap-6 p-7 md:grid-cols-[1fr_.75fr] md:p-10`}>
            <div>
              <DetailIcon size={30} className="text-brand"/>
              <h3 className="mt-4 text-2xl font-extrabold">{specInfo[spec].title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{specInfo[spec].desc}</p>
              <Link to={`/dashboard?demo=1&specialite=${spec}`} className={`${primary} mt-5`}>Essayer cette spécialité <ChevronRight size={17}/></Link>
            </div>
            <ul className="space-y-2">{specInfo[spec].items.map(item=><li key={item} className="flex items-center gap-3 rounded-xl bg-blue-50 p-3 text-sm font-bold text-blue-900"><BadgeCheck size={19}/>{item}</li>)}</ul>
          </div>
        </div>
      </section>

      <section id="tarifs" className="mx-auto max-w-[1150px] scroll-mt-8 px-5 py-16 sm:px-8 sm:py-20">
        <h2 className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">Des tarifs clairs, en dirhams</h2>
        <div className="mx-auto mt-6 flex w-fit flex-wrap justify-center gap-1 rounded-xl bg-slate-100 p-1">
          <button aria-pressed={!annual} onClick={()=>setAnnual(false)} className={annual?secondary:primary}>Mensuel</button>
          <button aria-pressed={annual} onClick={()=>setAnnual(true)} className={annual?primary:secondary}>Annuel · −20 %</button>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {plans.map(([name,price,desc,...items],i)=>{
            const finalMonthly = annual ? Math.round(price * 0.8) : price
            const waText = `Bonjour, je suis intéressé par l'offre MediFlow Maroc "${name}" (${finalMonthly} MAD/mois${annual ? ' - formule annuelle' : ''}). Pouvons-nous activer mon essai gratuit ?`
            return <article key={name} className={`${card} flex flex-col p-6 ${i===1?'ring-2 ring-brand':''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl font-extrabold">{name}</h3>{i===1&&<span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-bold text-blue-800">Recommandé</span>}</div>
              <p className="mt-2 text-sm text-muted">{desc}</p>
              <div className="mt-5 text-3xl font-extrabold">{finalMonthly.toLocaleString('fr-MA')} <span className="text-sm font-bold text-muted">MAD / mois</span></div>
              <p className="my-2 text-sm text-muted">{annual?`${(price*9.6).toLocaleString('fr-MA')} MAD facturés par an`:'Facturation mensuelle · Sans engagement'}</p>
              <ul className="my-4 grow space-y-3">{items.map(item=><li key={item} className="flex gap-2 text-sm font-semibold"><Check size={17} className="shrink-0 text-emerald-700"/>{item}</li>)}</ul>
              <a className={i===1?primary:secondary} href={commercialWhatsApp(waText)} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Choisir cette offre</a>
            </article>
          })}
        </div>
      </section>

      <section id="securite" className="bg-[#102848] px-5 py-14 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1090px] flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl">
            <ShieldCheck size={30} className="text-sky-300"/>
            <h2 className="mt-3 text-3xl font-extrabold">Le secret médical guide la conception.</h2>
            <p className="mt-3 leading-relaxed text-blue-100">Données cloisonnées par cabinet, traçabilité des dossiers et verrouillage après inactivité. Découvrez les obligations liées à la loi marocaine 09-08 et les droits des patients.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={commercialWhatsApp("Bonjour, j'ai une question concernant MediFlow Maroc.")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-3 text-sm font-bold text-white"><MessageCircle size={17}/> Contacter l'équipe</a>
            <Link className={secondary} to="/confidentialite-cndp">Confidentialité et CNDP <ArrowRight size={17}/></Link>
          </div>
        </div>
      </section>
    </main>

    <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-7 sm:px-8">
      <Brand/>
      <div className="flex flex-wrap items-center gap-4">
        <a href={COMMERCIAL_TEL} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand"><Phone size={15}/> {COMMERCIAL_PHONE}</a>
        <Link className="inline-flex min-h-11 items-center text-sm font-bold text-muted" to="/c/dr-amine-bennani?demo=1">Exemple de page patient <ArrowDown size={15}/></Link>
      </div>
      <span className="flex items-center gap-2 text-sm text-muted"><ChartNoAxesColumnIncreasing size={16}/> MediFlow Maroc · {new Date().getFullYear()}</span>
    </footer>
  </>
}
