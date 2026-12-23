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
    phone: row.phone ?? "+212 6 00 00 00 00",
    primary_color: row.primary_color ?? "#0284C7",
  };
}
