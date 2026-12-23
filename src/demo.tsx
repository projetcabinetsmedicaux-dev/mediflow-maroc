import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { demoAppointments,demoCabinet,demoPatients,type Cabinet,type Patient,type Appointment,type Audit } from './data'
type Set<T> = Dispatch<SetStateAction<T>>
type Data = {cabinet:Cabinet;setCabinet:Set<Cabinet>; patients:Patient[];setPatients:Set<Patient[]>;appointments:Appointment[];setAppointments:Set<Appointment[]>; audit:Audit[];setAudit:Set<Audit[]>}
const Demo = createContext<Data|null>(null)
export function useDemo() { const value=useContext(Demo); if(!value) throw new Error('Démo indisponible'); return value }
export function DemoProvider({children}:{children:ReactNode}){
  const [cabinet,setCabinet]=useState(demoCabinet),[patients,setPatients]=useState(demoPatients),[appointments,setAppointments]=useState(demoAppointments),[audit,setAudit]=useState<Audit[]>([])
  return <Demo.Provider value={{cabinet,setCabinet,patients,setPatients,appointments,setAppointments,audit,setAudit}}>{children}</Demo.Provider>
}
