import React, { useEffect, useState } from "react";
import { MapPin, Phone, Calendar, ArrowLeft, Stethoscope, ShieldCheck, ExternalLink } from "lucide-react";
import { supabase } from "./db";
import { Cabinet, normalizeCabinet } from "./data";
import { PractitionerSearch } from "./PractitionerSearch";

type Props = {
  navigate: (to: string) => void;
};

export function Directory({ navigate }: Props) {
  const params = new URLSearchParams(window.location.search);
  const [city, setCity] = useState(params.get("city") ?? "");
  const [specialty, setSpecialty] = useState(params.get("specialty") ?? "");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [cabinets, setCabinets] = useState<Cabinet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from("cabinets")
        .select("*")
        .neq("subscription_status", "suspended")
        .order("name", { ascending: true });

      if (!active) return;
      if (!error && data) {
        setCabinets(data.map(normalizeCabinet));
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = cabinets.filter((c) => {
    if (city && c.city.toLowerCase() !== city.toLowerCase()) return false;
    if (specialty && !c.specialty.toLowerCase().includes(specialty.toLowerCase())) return false;
    if (query) {
      const q = query.toLowerCase();
      const matchName = c.name.toLowerCase().includes(q);
      const matchDoc = (c.doctor_name ?? "").toLowerCase().includes(q);
      const matchSpec = c.specialty.toLowerCase().includes(q);
      if (!matchName && !matchDoc && !matchSpec) return false;
    }
    return true;
  });

  function handleSearch(next: { city: string; specialty: string; query: string }) {
    setCity(next.city);
    setSpecialty(next.specialty);
    setQuery(next.query);
    const sp = new URLSearchParams();
    if (next.city) sp.set("city", next.city);
    if (next.specialty) sp.set("specialty", next.specialty);
    if (next.query) sp.set("q", next.query);
    const qs = sp.toString();
    window.history.replaceState({}, "", qs ? `/trouver-un-medecin?${qs}` : "/trouver-un-medecin");
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-slate-900 font-bold text-lg cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-extrabold">
              M
            </div>
            <span>MediFlow Maroc</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à l'accueil
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Trouver un médecin ou un praticien au Maroc
          </h1>
          <p className="text-sm text-slate-600">
            Recherchez par spécialité ou par ville et réservez votre créneau en ligne directement auprès du cabinet.
          </p>
        </div>

        <PractitionerSearch
          initialCity={city}
          initialSpecialty={specialty}
          initialQuery={query}
          onSearch={handleSearch}
        />

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            Chargement des praticiens...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              Aucun praticien ne correspond à votre recherche.
            </p>
            <p className="text-sm text-slate-500">
              Essayez d'élargir votre recherche à toutes les villes ou toutes les spécialités.
            </p>
            <button
              type="button"
              onClick={() => handleSearch({ city: "", specialty: "", query: "" })}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium transition cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500">
              {filtered.length} praticien{filtered.length > 1 ? "s" : ""} trouvé{filtered.length > 1 ? "s" : ""}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((cab) => {
                const accent = cab.primary_color || "#0284C7";
                return (
                  <div
                    key={cab.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                                             {(cab as any).photo ? (
                       <img
                         src={(cab as any).photo}
                         alt={cab.name}
                         className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                       />
                     ) : (
                       <div
                         style={{ backgroundColor: `${accent}15`, color: accent }}
                         className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg shrink-0"
                       >
                         {cab.name.charAt(0).toUpperCase()}
                       </div>
                     )}
                        <div>
                          <h2 className="font-bold text-slate-900 text-base">{cab.name}</h2>
                          <p className="text-xs font-medium text-sky-700 flex items-center gap-1 mt-0.5">
                            <Stethoscope className="w-3.5 h-3.5" />
                            {cab.specialty}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            {cab.city}
                            {cab.address ? ` — ${cab.address}` : ""}
                          </p>
                        </div>
                      </div>

                      {cab.show_fee && cab.fee > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold shrink-0">
                          {cab.fee} MAD
                        </span>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {cab.phone && (
                          <a
                            href={`tel:${cab.phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            {cab.phone}
                          </a>
                        )}
                        {cab.maps_url && (
                          <a
                            href={cab.maps_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            title="Voir sur Google Maps"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/c/${cab.slug}`)}
                        style={{ backgroundColor: accent }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-95 transition cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Prendre rendez-vous
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 px-4 mt-12">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>Annuaire informatif des praticiens utilisant la solution de gestion MediFlow Maroc.</p>
          <p className="flex items-center gap-1 text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Données protégées — Conformité Loi 09-08 (CNDP)
          </p>
        </div>
      </footer>
    </div>
  );
}
