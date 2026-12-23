import React, { useState } from "react";
import { Search, MapPin, Stethoscope } from "lucide-react";
import { MOROCCAN_CITIES, MEDICAL_SPECIALTIES } from "./constants";
export function directoryPath(params?: { city?: string; specialty?: string; query?: string }): string {
  const sp = new URLSearchParams();
  if (params?.city) sp.set("city", params.city);
  if (params?.specialty) sp.set("specialty", params.specialty);
  if (params?.query) sp.set("q", params.query);
  const qs = sp.toString();
  return qs ? `/trouver-un-medecin?${qs}` : "/trouver-un-medecin";
}

type Props = {
  initialCity?: string;
  initialSpecialty?: string;
  initialQuery?: string;
  onSearch: (params: { city: string; specialty: string; query: string }) => void;
};

export function PractitionerSearch({
  initialCity = "",
  initialSpecialty = "",
  initialQuery = "",
  onSearch,
}: Props) {
  const [city, setCity] = useState(initialCity);
  const [specialty, setSpecialty] = useState(initialSpecialty);
  const [query, setQuery] = useState(initialQuery);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearch({ city, specialty, query });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-2"
    >
      <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-transparent focus-within:border-sky-500 focus-within:bg-white">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nom du médecin ou du cabinet..."
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-transparent focus-within:border-sky-500 focus-within:bg-white">
        <Stethoscope className="w-4 h-4 text-slate-400 shrink-0" />
        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          className="w-full bg-transparent text-sm text-slate-900 focus:outline-none cursor-pointer"
        >
          <option value="">Toutes les spécialités</option>
          {MEDICAL_SPECIALTIES.map((sp) => (
            <option key={sp} value={sp}>
              {sp}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-transparent focus-within:border-sky-500 focus-within:bg-white">
        <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="w-full bg-transparent text-sm text-slate-900 focus:outline-none cursor-pointer"
        >
          <option value="">Toutes les villes</option>
          {MOROCCAN_CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition cursor-pointer shrink-0"
      >
        Rechercher
      </button>
    </form>
  );
}
