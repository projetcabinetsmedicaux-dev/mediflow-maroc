import { Activity, UserRound } from 'lucide-react'
import { useState, type ReactNode, type FormEvent } from 'react'
import { Link } from 'react-router'
import { statuses, statusColors } from './data'

export const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60'
export const primary = `${btn} bg-[var(--accent,#1265d6)] text-white`
export const secondary = `${btn} border border-line bg-white text-ink hover:bg-slate-50`
export const card = 'rounded-2xl border border-line bg-white shadow-[0_4px_18px_#132d5010]'
export const field = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-ink'
export function Brand() { return <Link to="/" className="inline-flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap text-[21px] font-extrabold tracking-tight"><span className="grid size-9 place-items-center rounded-[10px] bg-brand text-white"><Activity size={23}/></span><span>MediFlow <span className="text-brand">Maroc</span></span></Link> }
export function Status({value}: {value:number}) { return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${statusColors[value]}`}><span className="size-1.5 rounded-full bg-current"/>{statuses[value]}</span> }
export function Avatar({name, photo, size = 'size-10'}: {name:string;photo?:string;size?:string}) {
  const [failed,setFailed] = useState('')
  return <span className={`${size} inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-blue-100 text-sm font-bold text-blue-800`}>{photo && failed !== photo ? <img className="size-full object-cover" src={photo} alt={name} onError={()=>setFailed(photo)}/> : name ? name.split(' ').slice(0,2).map(s=>s[0]).join('') : <UserRound size={18}/>}</span>
}
export function Label({name, children}: {name:string;children:ReactNode}) { return <label className="grid content-start gap-1.5 text-sm font-bold">{name}{children}</label> }
export function Notice({children}: {children:ReactNode}) { return children ? <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">{children}</p> : null }
export function Modal({title,children,onClose}: {title:string;children:ReactNode;onClose:()=>void}) {
  return <dialog aria-label={title} ref={el=>{if(el && !el.open) el.showModal()}} onCancel={e=>{e.preventDefault();onClose()}} className="m-auto max-h-[90vh] w-[min(94%,38rem)] overflow-auto rounded-2xl border border-line bg-white p-5 text-ink shadow-2xl backdrop:bg-slate-950/45 sm:p-7"><div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-xl font-extrabold">{title}</h2><button type="button" className={secondary} onClick={onClose}>Fermer</button></div>{children}</dialog>
}
export function formValues(e: FormEvent<HTMLFormElement>) { e.preventDefault(); return new FormData(e.currentTarget) }
export function readableColor(color: string) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return '#1265d6'
  const rgb = [1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
  const lum = (channels:number[]) => channels.reduce((n,v,i)=>n+[.2126,.7152,.0722][i]*(v/255<=.04045?v/255/12.92:((v/255+.055)/1.055)**2.4),0)
  let values = rgb
  while (lum(values) > .18) values = values.map(v=>Math.floor(v*.94))
  return `rgb(${values.join(',')})`
}
