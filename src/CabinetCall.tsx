import { Phone } from 'lucide-react'
import { cabinetTelephone, validCabinetTelephone } from './data'
import { secondary } from './ui'

export function CabinetCall({phone,label,name}:{phone?:string|null;label:string;name:string}){
  const number=cabinetTelephone(phone??'')
  if(!validCabinetTelephone(number))return <p className="text-sm text-muted">Téléphone non renseigné</p>
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="text-sm font-bold text-ink" dir="ltr">{phone}</span><a className={`${secondary} text-blue-800`} aria-label={`${label} — ${name}, ${number}`} href={`tel:${number}`}><Phone aria-hidden="true" size={16}/>{label}</a></div>
}
