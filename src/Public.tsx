import React, { useEffect, useState } from "react";
import {
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  ArrowLeft,
  Users,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { supabase } from "./db";
import { Cabinet, normalizeCabinet } from "./data";

type Props = {
  slug: string;
  navigate: (to: string) => void;
};

export function Public({ slug, navigate }: Props) {
  const [cabinet, setCabinet] = useState<Cabinet | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState("");

  const [currentTicket, setCurrentTicket] = useState<number>(0);
  const [waitingCount, setWaitingCount] = useState<number>(0);

  const [reason, setReason] = useState<"Consultation" | "Contrôle">("Consultation");
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("+212 ");
  const [insurance, setInsurance] = useState("CNSS");
  const [consent, setConsent] = useState(false);

  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [ticketNumber, setTicketNumber] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function loadCabinet() {
      setLoading(true);
      setErrorText("");
      const { data, error } = await supabase
        .from("cabinets")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (!active) return;
      if (error || !data) {
        setErrorText(error?.message || "Cabinet introuvable ou suspendu.");
        setLoading(false);
        return;
      }

      const norm = normalizeCabinet(data);
      setCabinet(norm);

      const today = new Date().toISOString().slice(0, 10);
      const { data: appts } = await supabase
        .from("appointments")
        .select("status, ticket, queue_number")
        .eq("cabinet_id", norm.id)
        .eq("date", today);

      if (appts && active) {
        const inConsult = appts.find((a) => a.status === "in_consultation");
        const waiting = appts.filter((a) => a.status === "waiting").length;
        setCurrentTicket(inConsult ? Number(inConsult.ticket ?? inConsult.queue_number ?? 0) : 0);
        setWaitingCount(waiting);
      }
      setLoading(false);
    }
    loadCabinet();
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!slug || !date) return;
    let active = true;
    async function loadSlots() {
      setLoadingSlots(true);
      setSelectedTime("");
      const { data, error } = await supabase.rpc("public_slots", { p_slug: slug, p_date: date });
      if (!active) return;
      setSlots(!error && Array.isArray(data) ? data : []);
      setLoadingSlots(false);
    }
    loadSlots();
    return () => { active = false; };
  }, [slug, date]);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!cabinet || !selectedTime || !consent) return;
    setBooking(true);
    setBookingError("");

    const { data, error } = await supabase.rpc("public_book_appointment", {
      p_slug: cabinet.slug,
      p_date: date,
      p_time: selectedTime,
      p_reason: reason,
      p_name: patientName.trim(),
      p_phone: patientPhone.trim(),
      p_insurance: insurance,
      p_consent: consent,
    });

    setBooking(false);
    if (error) {
      setBookingError("La réservation n'a pas abouti. Le créneau a pu être pris ou vous avez déjà un RDV ce jour.");
      return;
    }
    setTicketNumber(Number(data ?? 1));
  }

  function openWhatsAppConfirmation() {
    if (!cabinet || ticketNumber === null) return;
    const msg = `Bonjour, je confirme ma réservation chez ${cabinet.name} (${reason}) le ${date} à ${selectedTime}. Ticket n°${ticketNumber}. Patient : ${patientName}.`;
    const cleanPhone = cabinet.phone.replace(/\s+/g, "").replace(/^0/, "212").replace(/^\+/, "");
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, "_blank");
  }
          <form onSubmit={handleBook} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 mb-3">1. Quel est le motif de votre visite ?</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReason("Consultation")}
                  style={reason === "Consultation" ? { borderColor: accent, backgroundColor: `${accent}08` } : {}}
                  className={`p-4 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                    reason === "Consultation" ? "border-2" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">Consultation</div>
                    <div className="text-xs text-slate-500 mt-0.5">Première visite ou nouveau motif</div>
                  </div>
                  {cabinet.show_fee && cabinet.fee > 0 && (
                    <span className="text-sm font-bold text-slate-900">{cabinet.fee} MAD</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setReason("Contrôle")}
                  style={reason === "Contrôle" ? { borderColor: accent, backgroundColor: `${accent}08` } : {}}
                  className={`p-4 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                    reason === "Contrôle" ? "border-2" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">Contrôle</div>
                    <div className="text-xs text-slate-500 mt-0.5">Suivi d'une consultation récente</div>
                  </div>
                  {cabinet.control_is_free ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                      Gratuit
                    </span>
                  ) : (
                    cabinet.show_fee &&
                    cabinet.control_fee > 0 && (
                      <span className="text-sm font-bold text-slate-900">{cabinet.control_fee} MAD</span>
                    )
                  )}
                </button>
              </div>
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900 mb-3">2. Choisissez la date et l'heure</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date souhaitée</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Créneaux disponibles ({slots.length})
                  </label>
                  {loadingSlots ? (
                    <div className="text-xs text-slate-500 py-3">Recherche des créneaux libres...</div>
                  ) : slots.length === 0 ? (
                    <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                      Aucun créneau disponible à cette date. Essayez un autre jour.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                      {slots.map((slot) => {
                        const active = selectedTime === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedTime(slot)}
                            style={active ? { backgroundColor: accent, borderColor: accent } : {}}
                            className={`py-2 px-3 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1 cursor-pointer ${
                              active ? "text-white" : "border-slate-200 text-slate-700 hover:border-slate-400 bg-white"
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>    
              
            {selectedTime && (
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <h2 className="text-base font-bold text-slate-900">
                  3. Vos coordonnées (Créneau sélectionné : {selectedTime})
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nom et Prénom *</label>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Ex: Karim Alaoui"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Téléphone (WhatsApp) *</label>
                    <input
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="+212 6 00 00 00 00"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mutuelle / Couverture</label>
                    <select
                      value={insurance}
                      onChange={(e) => setInsurance(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="CNSS">CNSS / AMO</option>
                      <option value="CNOPS">CNOPS</option>
                      <option value="Assurance Privée">Assurance Privée (AXA, Wafa, RMA...)</option>
                      <option value="FAR">Mutuelle FAR</option>
                      <option value="Aucune">Sans mutuelle</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-xs text-slate-600">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    J'accepte que mes données personnelles soient traitées par le cabinet uniquement pour la gestion de
                    mon rendez-vous médical, conformément à la <strong>loi marocaine 09-08 (CNDP)</strong>.
                  </span>
                </label>

                {bookingError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {bookingError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={booking || !consent}
                  style={{ backgroundColor: accent }}
                  className="w-full py-3.5 px-6 rounded-xl text-white font-bold text-sm shadow-sm hover:opacity-95 disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  {booking ? "Confirmation en cours..." : "Confirmer mon rendez-vous"}
                </button>
              </div>
            )}
          </form>
        )}

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Données médicales protégées — Conformité Loi 09-08 (CNDP Maroc)
        </div>
      </main>
    </div>
  );
}
