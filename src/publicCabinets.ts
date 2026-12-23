import { day, type Cabinet } from './data'

export type PublicCabinetRow = Partial<Cabinet> & {
  doctor_name?: string | null
  logo_url?: string | null
  consultation_price?: number | null
  subscription_status?: Cabinet['subscription'] | null
  subscription_end_date?: string | null
  working_hours?: {start?: string; end?: string} | null
}

export function toPublicCabinet(row: PublicCabinetRow, slug: string): Cabinet | null {
  const subscription=row.subscription??row.subscription_status??'trial'
  const expiry=row.expires_on??row.subscription_end_date??null
  if(subscription==='suspended'||(expiry&&expiry.slice(0,10)<day()))return null
  return {
    id:row.id??'',slug,name:row.doctor_name?.trim()||row.name||'Cabinet médical',
    specialty:row.specialty??'',city:row.city??'',address:row.address??'',phone:row.phone??'',
    photo:row.photo||row.logo_url||'',primary_color:row.primary_color??'#1265d6',
    languages:row.languages??'',fee:row.fee??row.consultation_price??0,
    starts:row.starts??row.working_hours?.start??null,ends:row.ends??row.working_hours?.end??null,
    days:row.days??[],subscription,expires_on:expiry,
  }
}
