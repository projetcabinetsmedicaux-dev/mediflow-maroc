import { supabase } from "./db";

export type Specialty = string;
export type Status = "confirmed" | "waiting" | "in_consultation" | "completed" | "no_show" | "cancelled";
export type Payment = "unpaid" | "paid_cash" | "paid_card" | "paid_cheque" | "paid_mutuelle";
export type Subscription = "trial" | "active" | "suspended";

export type Cabinet = {
  id: string;
  slug: string;
  name: string;
  doctor_name?: string;
  specialty: Specialty;
  city: string;
  address?: string;
  maps_url?: string;
  phone: string;
  fee: number;
  consultation_price?: number;
  show_fee: boolean;
  control_is_free: boolean;
  control_fee: number;
  slot_duration?: number;
  primary_color: string;
  subscription_status: Subscription;
  subscription_end_date: string;
  starts?: string;
  ends?: string;
  break_starts?: string;
  break_ends?: string;
  days?: number;
};

export type Patient = {
  id: string;
  cabinet_id?: string;
  name: string;
  full_name?: string;
  phone: string;
  insurance: string;
  mutuelle?: string;
  cin?: string;
  allergies?: string;
  history?: string;
  notes?: string;
  sessions?: number;
  package_total?: number;
  teeth?: Record<string, string>;
  prescription?: string;
  consent_at?: string;
};

export type Appointment = {
  id: string;
  cabinet_id?: string;
  patient_id?: string;
  patient_name?: string;
  patient_phone?: string;
  date: string;
  time: string;
  reason: string;
  status: Status;
  amount: number;
  payment_status: Payment;
  ticket: number;
  duration_minutes?: number;
};

export async function logAudit(cabinetId: string, action: string, targetTable: string, targetId?: string) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("audit_logs").insert({
      cabinet_id: cabinetId,
      user_id: user?.id ?? null,
      action,
      target_table: targetTable,
      target_id: targetId ?? null,
    });
  } catch {
    // Non bloquant
  }
}

export function normalizeCabinet(row: any): Cabinet {
  return {
    ...row,
    fee: Number(row.fee ?? row.consultation_price ?? 200),
    show_fee: row.show_fee ?? true,
    control_is_free: row.control_is_free ?? true,
    control_fee: Number(row.control_fee ?? 100),
    consultation_duration: Number(row.consultation_duration ?? 30),
    control_duration: Number(row.control_duration ?? 15),
    weekly_hours: row.weekly_hours ?? null,
    phone: row.phone ?? "+212 6 00 00 00 00",
    primary_color: row.primary_color ?? "#0284C7",
  };
}
import { MEDICAL_SPECIALTIES } from "./constants";

export const specialties = MEDICAL_SPECIALTIES;

export function day(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function labelDate(isoDate: string): string {
  try {
    return new Date(`${isoDate}T12:00:00`).toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return isoDate;
  }
}

export function blankPatient(cabinetId = ""): Patient {
  return {
    id: crypto.randomUUID(),
    cabinet_id: cabinetId,
    name: "",
    phone: "",
    insurance: "CNSS",
    cin: "",
    allergies: "",
    history: "",
    notes: "",
    sessions: 0,
    package_total: 10,
    teeth: {},
    prescription: "",
  };
}

export const demoCabinet: Cabinet = {
  id: "demo-cab",
  slug: "dr-amine-bennani",
  name: "Cabinet Dr. Amine Bennani",
  specialty: "Dentiste / Chirurgien-Dentiste",
  city: "Casablanca",
  address: "Boulevard d'Anfa, Casablanca",
  phone: "+212 5 22 48 12 34",
  fee: 250,
  show_fee: true,
  control_is_free: true,
  control_fee: 100,
  primary_color: "#0284C7",
  subscription_status: "active",
  subscription_end_date: "2027-12-31",
};

export const demoPatients: Patient[] = [];
export const demoAppointments: Appointment[] = [];
export function id(): string {
  return crypto.randomUUID();
}

export const insurances = ["CNSS", "CNOPS", "Assurance Privée", "FAR", "Aucune"];

export function reasons(_c?: any): string[] {
  return ["Consultation", "Contrôle"];
}

export const payments = [
  "Espèces",
  "Carte bancaire",
  "Chèque",
  "Mutuelle / Tiers payant",
];

export const statuses = [
  "Confirmé",
  "En salle d'attente",
  "En consultation",
  "Terminé",
  "Absent",
];

export function money(amount: number): string {
  return `${Number(amount || 0).toLocaleString("fr-FR")} MAD`;
}

export function shiftDay(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function telephone(raw: string): string {
  return (raw || "").trim();
}

export function cabinetTelephone(raw: string): string {
  return (raw || "").trim();
}

export function validCabinetTelephone(raw: string): boolean {
  const digits = (raw || "").replace(/\D/g, "");
  return digits.length >= 9;
}

export function whatsapp(phone: string, text: string): string {
  const clean = (phone || "").replace(/\s+/g, "").replace(/^0/, "212").replace(/^\+/, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}
export const statusColors: Record<Status, string> = {
  confirmed: "bg-sky-50 text-sky-700 border-sky-200",
  waiting: "bg-amber-50 text-amber-800 border-amber-200",
  in_consultation: "bg-indigo-50 text-indigo-700 border-indigo-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  no_show: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};
