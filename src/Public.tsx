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
    if (!cabinet || !date) return;
    let active = true;

    async function loadSlots() {
      setLoadingSlots(true);
      setSelectedTime("");
      try {
        const dayOfWeek = new Date(`${date}T12:00:00`).getDay();
        const dayConfig = (cabinet as any).weekly_hours?.[String(dayOfWeek)];
        const openDays: number[] =
          Array.isArray((cabinet as any).days) && (cabinet as any).days.length
            ? (cabinet as any).days
: new Array(1, 2, 3, 4, 5);

        const isDayOpen = dayConfig ? Boolean(dayConfig.open) : openDays.includes(dayOfWeek);
        if (!isDayOpen) {
          if (active) setSlots([]);
          return;
        }

        const toMinutes = (hhmm: string) => {
          const [h, m] = hhmm.split(":").map(Number);
          return (h || 0) * 60 + (m || 0);
        };
        const toHHMM = (totalMin: number) => {
          const h = String(Math.floor(totalMin / 60)).padStart(2, "0");
          const m = String(totalMin % 60).padStart(2, "0");
          return `${h}:${m}`;
        };

        const startStr = dayConfig?.starts
          ? String(dayConfig.starts).slice(0, 5)
          : (cabinet as any).starts ? String((cabinet as any).starts).slice(0, 5) : "09:00";
        const endStr = dayConfig?.ends
          ? String(dayConfig.ends).slice(0, 5)
          : (cabinet as any).ends ? String((cabinet as any).ends).slice(0, 5) : "18:00";

        const startMin = toMinutes(startStr);
        const endMin = toMinutes(endStr);
        const step = Math.max(5, Number((cabinet as any).consultation_duration || 30));

        const { data: existing } = await supabase
          .from("appointments")
          .select("time, reason, status")
          .eq("cabinet_id", cabinet!.id)
          .eq("date", date)
          .not("status", "in", '("cancelled","no_show")');

        if (!active) return;

        const busyRanges = (existing ?? []).map((a: any) => {
          const s = toMinutes(String(a.time).slice(0, 5));
          return { start: s, end: s + step };
        });

        const available: string[] = [];
        for (let t = startMin; t + step <= endMin; t += step) {
          const slotEnd = t + step;
          const overlaps = busyRanges.some((b) => t < b.end && slotEnd > b.start);
          if (!overlaps) {
            available.push(toHHMM(t));
          }
        }

        setSlots(available);
      } catch {
        if (active) setSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    }
    return () => { active = false; };
  }, [cabinet, date, reason]);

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
    window.open(`https://wa.me{cleanPhone}?text=${encodeURIComponent(msg)}`, "_blank");
  }
    if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        Chargement de la page du cabinet...
      </div>
    );
  }

  if (!cabinet) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-center">
        <p className="text-lg font-semibold text-slate-800 mb-2">Impossible de charger ce cabinet pour le moment.</p>
        {errorText && <p className="text-xs text-slate-500 mb-4">{errorText}</p>}
        <button
          onClick={() => navigate("/trouver-un-medecin")}
          className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium cursor-pointer"
        >
          Retour à l'annuaire des médecins
        </button>
      </div>
    );
  }

  const accent = cabinet.primary_color || "#0284C7";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            onClick={() => navigate("/trouver-un-medecin")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Annuaire
          </button>
          <span className="text-xs font-semibold text-slate-400">Prise de rendez-vous en ligne</span>
          <button onClick={() => navigate("/")} className="text-xs font-bold text-sky-700 cursor-pointer">
            MediFlow
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-6 space-y-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <span
                style={{ backgroundColor: `${accent}15`, color: accent }}
                className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-2"
              >
                {cabinet.specialty}
              </span>
              <h1 className="text-2xl font-bold text-slate-900">{cabinet.name}</h1>

              <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    {cabinet.city}
                    {cabinet.address ? ` — ${cabinet.address}` : ""}
                  </span>
                  {cabinet.maps_url && (
                    <a
                      href={cabinet.maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-sky-600 hover:underline inline-flex items-center gap-0.5"
                    >
                      Google Maps <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {cabinet.phone && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      <Phone className="w-4 h-4 text-slate-400" />
                      {cabinet.phone}
                    </span>
                    <a
                      href={`tel:${cabinet.phone.replace(/\s+/g, "")}`}
                      style={{ borderColor: `${accent}40`, color: accent }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold hover:bg-slate-50 transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Appeler le secrétariat
                    </a>
                  </div>
                )}
              </div>
            </div>

            {cabinet.show_fee && cabinet.fee > 0 && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3 text-right shrink-0">
                <div className="text-xl font-bold text-slate-900">{cabinet.fee} MAD</div>
                <div className="text-xs text-slate-500">Consultation</div>
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Salle d'attente en direct :
              <span className="font-bold text-slate-900">
                {currentTicket > 0 ? `Ticket n°${currentTicket} en consultation` : "Cabinet ouvert"}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
              <Users className="w-3.5 h-3.5" />
              {waitingCount} {waitingCount > 1 ? "patients en attente" : "patient en attente"}
            </div>
          </div>
        </section>

        {ticketNumber !== null ? (
          <section className="bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-xs">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Rendez-vous confirmé !</h2>
            <p className="text-slate-600 text-sm mt-1">
              Votre passage est enregistré chez <strong>{cabinet.name}</strong>.
            </p>

            <div className="max-w-sm mx-auto my-6 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-2 text-sm">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Votre ticket</div>
              <div style={{ color: accent }} className="text-4xl font-extrabold">
                n° {ticketNumber}
              </div>
              <div className="pt-2 border-t border-slate-200/70 text-slate-700 font-medium">
                {reason} — {date} à {selectedTime}
              </div>
              <div className="text-xs text-slate-500">Patient : {patientName}</div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {cabinet.phone && (
                <button
                  onClick={openWhatsAppConfirmation}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  Envoyer ma confirmation sur WhatsApp
                </button>
              )}
              <button
                onClick={() => {
                  setTicketNumber(null);
                  setSelectedTime("");
                }}
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Prendre un autre rendez-vous
              </button>
            </div>
          </section>
        ) : (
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
