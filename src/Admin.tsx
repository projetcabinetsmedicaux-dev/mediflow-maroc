import React, { useEffect, useState } from "react";
import { Plus, Building2, CheckCircle2, Ban, ExternalLink, LogOut, Phone, MapPin, Trash2, MessageCircle, CreditCard, KeyRound, Pencil } from "lucide-react";
import { supabase } from "./db";
import { Cabinet, normalizeCabinet } from "./data";
import { provisionCabinet } from "./provision";
import { MOROCCAN_CITIES, MEDICAL_SPECIALTIES } from "./constants";

type Props = { navigate: (to: string) => void };

export function Admin({ navigate }: Props) {
  const [cabinets, setCabinets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [editingCab, setEditingCab] = useState<any | null>(null);
const [editForm, setEditForm] = useState({ name: "", slug: "", city: "Casablanca", specialty: "Médecine Générale", phone: "", subscription_price: "300", subscription_end_date: "", subscription_status: "active" });

function startEdit(cab: any) {
  setErrorMsg("");
  setEditingCab(cab);
  setEditForm({
    name: cab.name || "",
    slug: cab.slug || "",
    city: cab.city || "Casablanca",
    specialty: cab.specialty || "Médecine Générale",
    phone: cab.phone || "",
    subscription_price: String(cab.subscription_price ?? 300),
    subscription_end_date: cab.subscription_end_date || "",
    subscription_status: cab.subscription_status || "active",
  });
}

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCab) return;
    setSubmitting(true);
    setErrorMsg("");
    const { error } = await supabase.rpc("admin_update_cabinet", {
      p_id: editingCab.id,
      p_name: editForm.name.trim(),
      p_slug: editForm.slug.trim(),
      p_city: editForm.city,
      p_specialty: editForm.specialty,
      p_phone: editForm.phone.trim(),
      p_subscription_price: Number(editForm.subscription_price || 0),
      p_subscription_end_date: editForm.subscription_end_date || null,
      p_subscription_status: editForm.subscription_status,
    });
    setSubmitting(false);
    if (error) {
      setErrorMsg(`Erreur modification : ${error.message}`);
    } else {
      setSuccessMsg(`Cabinet "${editForm.name}" mis à jour avec succès.`);
      setEditingCab(null);
      await loadCabinets();
    }
  }
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [lastCreated, setLastCreated] = useState<{ name: string; phone: string; email: string; password: string; slug: string } | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [city, setCity] = useState("Casablanca");
  const [specialty, setSpecialty] = useState("Médecine Générale");
  const [phone, setPhone] = useState("+212 6 ");
  const [subPrice, setSubPrice] = useState("300");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });

  async function loadCabinets() {
    setLoading(true);
    const { data } = await supabase.from("cabinets").select("*").order("created_at", { ascending: false });
    if (data) setCabinets(data.map((r) => ({ ...normalizeCabinet(r), subscription_price: Number(r.subscription_price ?? 300), last_payment_date: r.last_payment_date })));
    setLoading(false);
  }

  useEffect(() => { loadCabinets(); }, []);

  function handleNameChange(val: string) {
    setName(val);
    setSlug(val.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
  }

  function sendWhatsAppCredentials(cabName: string, cabPhone: string, cabEmail: string, cabPass: string, cabSlug: string) {
    const appUrl = window.location.origin;
    const msg = `Bonjour ${cabName},\n\nVotre espace MediFlow Maroc est prêt !\n\n🔗 Connexion Médecin : ${appUrl}/connexion\n📧 Email : ${cabEmail}\n🔑 Mot de passe : ${cabPass}\n\n🌐 Lien de réservation patients : ${appUrl}/c/${cabSlug}\n\nÀ votre disposition pour la mise en route.`;
    const clean = (cabPhone || "").replace(/\s+/g, "").replace(/^0/, "212").replace(/^\+/, "");
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(msg)}`, "_blank");
  }

      async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      let finalName = name.trim();
      let finalSlug = slug.trim();
      let counter = 2;

      while (
        cabinets.some(
          (c) =>
            c.slug.toLowerCase() === finalSlug.toLowerCase() ||
            c.name.trim().toLowerCase() === finalName.toLowerCase()
        )
      ) {
        finalSlug = `${slug.trim()}-${counter}`;
        finalName = `${name.trim()} (${counter})`;
        counter++;
      }

      await provisionCabinet({
        name: finalName,
        slug: finalSlug,
        city,
        specialty,
        phone,
        subscription_end_date: endDate,
        email,
        password,
      });

      const { data: createdRow } = await supabase
        .from("cabinets")
        .select("id")
        .eq("name", finalName)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (createdRow?.id) {
        await supabase.rpc("admin_update_cabinet", {
          p_id: createdRow.id,
          p_name: finalName,
          p_slug: finalSlug,
          p_city: city,
          p_specialty: specialty,
          p_phone: phone.trim(),
          p_subscription_price: Number(subPrice || 300),
          p_subscription_end_date: endDate || null,
          p_subscription_status: "active",
        });
      }

      setLastCreated({ name: finalName, phone, email, password, slug: finalSlug });
      setSuccessMsg(`Cabinet "${finalName}" créé avec succès !`);
      setOpenModal(false);
      setName("");
      setSlug("");
      setEmail("");
      setPassword("");
      await loadCabinets();
    } catch (err: any) {
      setErrorMsg(err?.message || "Erreur lors de la création.");
    } finally {
      setSubmitting(false);
    }
  }

  async function renewSubscription(cab: any) {
    const base = cab.subscription_end_date && cab.subscription_end_date > new Date().toISOString().slice(0, 10)
      ? new Date(`${cab.subscription_end_date}T12:00:00`)
      : new Date();
    base.setDate(base.getDate() + 30);
    const nextEnd = base.toISOString().slice(0, 10);
    await supabase.from("cabinets").update({
      subscription_status: "active",
      subscription_end_date: nextEnd,
      last_payment_date: new Date().toISOString().slice(0, 10),
    }).eq("id", cab.id);
    setSuccessMsg(`Abonnement de "${cab.name}" prolongé jusqu'au ${nextEnd} (+${cab.subscription_price} MAD).`);
    await loadCabinets();
  }

  async function toggleStatus(cab: Cabinet) {
    const next = cab.subscription_status === "suspended" ? "active" : "suspended";
    await supabase.from("cabinets").update({ subscription_status: next }).eq("id", cab.id);
    await loadCabinets();
  }
async function resetPassword(cab: Cabinet) {
  const nextPass = window.prompt(`Nouveau mot de passe pour "${cab.name}" (6 caractères minimum) :`);
  if (!nextPass) return;
  if (nextPass.trim().length < 6) {
    setErrorMsg("Le mot de passe doit contenir au moins 6 caractères.");
    return;
  }
  setErrorMsg("");
  const { data: userEmail, error } = await supabase.rpc("admin_reset_cabinet_password", {
    p_cabinet_id: cab.id,
    p_new_password: nextPass.trim(),
  });
  if (error) {
    setErrorMsg(`Erreur : ${error.message}`);
  } else {
    setLastCreated({
      name: cab.name,
      phone: cab.phone,
      email: String(userEmail || ""),
      password: nextPass.trim(),
      slug: cab.slug,
    });
    setSuccessMsg(`Mot de passe mis à jour pour "${cab.name}" !`);
  }
}

  async function deleteCabinet(cab: Cabinet) {
    if (!window.confirm(`Supprimer définitivement "${cab.name}" ainsi que ses rendez-vous et patients ?`)) return;
    await supabase.from("appointments").delete().eq("cabinet_id", cab.id);
    await supabase.from("patients").delete().eq("cabinet_id", cab.id);
    await supabase.from("profiles").update({ cabinet_id: null }).eq("cabinet_id", cab.id);
    const { error } = await supabase.from("cabinets").delete().eq("id", cab.id);
    if (error) {
      setErrorMsg(`Erreur suppression : ${error.message}`);
    } else {
      setSuccessMsg(`Cabinet "${cab.name}" supprimé.`);
      await loadCabinets();
    }
  }
  const monthlyRevenue = cabinets
    .filter((c) => c.subscription_status !== "suspended")
    .reduce((sum, c) => sum + Number(c.subscription_price ?? 300), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-bold text-lg text-sky-700">MediFlow Maroc</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Super-Admin
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => navigate("/")} className="text-sm text-slate-600 hover:text-slate-900 cursor-pointer">
              Accueil
            </button>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                navigate("/");
              }}
              className="inline-flex items-center gap-1.5 text-sm text-rose-600 font-medium cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold">Gestion des Cabinets Clients</h1>
            <p className="text-sm text-slate-600">
              {cabinets.length} cabinet(s) • Revenu mensuel estimé :{" "}
              <strong className="text-emerald-700">{monthlyRevenue.toLocaleString("fr-FR")} MAD / mois</strong>
            </p>
          </div>
          <button
            onClick={() => {
              setErrorMsg("");
              setOpenModal(true);
            }}
            className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nouveau cabinet client
          </button>
        </div>

        {lastCreated && (
          <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-emerald-900">
              <strong>{lastCreated.name}</strong> est prêt ({lastCreated.email}). Envoyez ses identifiants en 1 clic :
            </div>
            <button
              onClick={() =>
                sendWhatsAppCredentials(
                  lastCreated.name,
                  lastCreated.phone,
                  lastCreated.email,
                  lastCreated.password,
                  lastCreated.slug
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" /> Envoyer les accès par WhatsApp
            </button>
          </div>
        )}

        {successMsg && !lastCreated && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {successMsg}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">Chargement...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Cabinet / Médecin</th>
                  <th className="py-3 px-4 font-semibold">Spécialité & Ville</th>
                  <th className="py-3 px-4 font-semibold">Abonnement</th>
                  <th className="py-3 px-4 font-semibold">Statut</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cabinets.map((cab) => (
                  <tr key={cab.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-semibold flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-sky-600" /> {cab.name}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span>/c/{cab.slug}</span>
                        <span>• {cab.phone}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div>{cab.specialty}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {cab.city}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{cab.subscription_price} MAD/mois</div>
                      {cab.last_payment_date && (
                        <div className="text-[11px] text-slate-500">Payé le {cab.last_payment_date}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {cab.subscription_status === "suspended" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-rose-100 text-rose-700">
                          <Ban className="w-3 h-3" /> Suspendu
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Jusqu'au {cab.subscription_end_date}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          onClick={() => renewSubscription(cab)}
                          title="Encaisser et prolonger de 30 jours"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> +30j
                        </button>
                        <button
                          onClick={() => navigate(`/c/${cab.slug}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                        >
                          Voir <ExternalLink className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => toggleStatus(cab)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 cursor-pointer"
                        >
                          {cab.subscription_status === "suspended" ? "Activer" : "Suspendre"}
                        </button>
                        <button
                          onClick={() => resetPassword(cab)}
                          title="Changer le mot de passe du médecin"
                          className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 cursor-pointer"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                                                <button
                          onClick={() => startEdit(cab)}
                          title="Modifier toutes les données du cabinet"
                          className="p-1.5 rounded-lg text-sky-700 hover:bg-sky-50 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteCabinet(cab)}
                          title="Supprimer ce cabinet"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
      {openModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold mb-4">Créer un nouveau cabinet client</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Nom du cabinet (ex: Cabinet Dr. Bennani)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="Slug URL"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Téléphone (+212...)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {MOROCCAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {MEDICAL_SPECIALTIES.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Abonnement (MAD/mois)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={subPrice}
                    onChange={(e) => setSubPrice(e.target.value)}
                    placeholder="300"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fin d'essai / période</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email médecin"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mot de passe"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setOpenModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Création..." : "Créer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
       {editingCab && (
     <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
       <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
         <h2 className="text-lg font-bold mb-4">Modifier le cabinet : {editingCab.name}</h2>
         <form onSubmit={handleEditSave} className="space-y-3">
           <div>
             <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nom du cabinet / médecin</label>
             <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
           </div>
           <div className="grid grid-cols-2 gap-3">
             <div>
               <label className="block text-[11px] font-semibold text-slate-600 mb-1">Slug URL</label>
               <input required value={editForm.slug} onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
             </div>
             <div>
               <label className="block text-[11px] font-semibold text-slate-600 mb-1">Téléphone</label>
               <input required value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
             </div>
           </div>
           <div className="grid grid-cols-2 gap-3">
             <div>
               <label className="block text-[11px] font-semibold text-slate-600 mb-1">Ville</label>
               <select value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                 {MOROCCAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
               </select>
             </div>
             <div>
               <label className="block text-[11px] font-semibold text-slate-600 mb-1">Spécialité</label>
               <select value={editForm.specialty} onChange={(e) => setEditForm({ ...editForm, specialty: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                 {MEDICAL_SPECIALTIES.map((sp) => <option key={sp} value={sp}>{sp}</option>)}
               </select>
             </div>
           </div>
           <div className="grid grid-cols-3 gap-3">
             <div>
               <label className="block text-[11px] font-semibold text-slate-600 mb-1">Abonnement (MAD)</label>
               <input type="number" min="0" required value={editForm.subscription_price} onChange={(e) => setEditForm({ ...editForm, subscription_price: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
             </div>
             <div>
               <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date d'expiration</label>
               <input type="date" value={editForm.subscription_end_date} onChange={(e) => setEditForm({ ...editForm, subscription_end_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
             </div>
             <div>
               <label className="block text-[11px] font-semibold text-slate-600 mb-1">Statut</label>
               <select value={editForm.subscription_status} onChange={(e) => setEditForm({ ...editForm, subscription_status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                 <option value="active">Actif</option>
                 <option value="suspended">Suspendu</option>
               </select>
             </div>
           </div>
           {errorMsg && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{errorMsg}</div>}
           <div className="flex justify-end gap-2 pt-3">
             <button type="button" onClick={() => setEditingCab(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer">Annuler</button>
             <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer">
               {submitting ? "Enregistrement..." : "Enregistrer"}
             </button>
           </div>
         </form>
       </div>
     </div>
   )}
    </div>
  );
}
