"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { supabase } from "@/supabase/client";
import Papa from "papaparse";
type Client = {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  dateRendezVous: string;
  statut: string;
};



export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [modalOuverte, setModalOuverte] = useState(false);
  const [clientEnModification, setClientEnModification] = useState<Client | null>(null);
  const [recherche, setRecherche] = useState("");
  const [clientEnCoursEnvoi, setClientEnCoursEnvoi] = useState<number | null>(null);
useEffect(() => {
    
    
  chargerClients();
}, []);
function lireFichierCSV(event: ChangeEvent<HTMLInputElement>) {
  const fichier = event.target.files?.[0];

  if (!fichier) return;

  Papa.parse(fichier, {
    header: true,
    skipEmptyLines: true,
    complete: async (resultat) => {
  const lignes = resultat.data as Record<string, string>[];
  const {
  data: { user },
} = await supabase.auth.getUser();

if (!user) {
  alert("Utilisateur non connecté");
  return;
}

const { data: entreprise, error: entrepriseError } = await supabase
  .from("entreprises")
  .select("id")
  .eq("user_id", user.id)
  .single();

if (entrepriseError || !entreprise) {
  alert("Entreprise introuvable");
  return;
}

  const clientsAImporter = lignes.map((ligne) => ({
    prenom: ligne.prenom || "",
    nom: ligne.nom || "",
    email: ligne.email || "",
    telephone: ligne.telephone || "",
    rendez_vous: ligne.dateRendezVous || null,
    statut: "Nouveau",
  }));
for (const clientImporte of clientsAImporter) {
  const { data: clientExistant } = await supabase
    .from("clients")
    .select("id")
    .eq("telephone", clientImporte.telephone)
    .maybeSingle();

  if (clientExistant) {
    await supabase
      .from("clients")
      .update(clientImporte)
      .eq("id", clientExistant.id);
  } else {
    await supabase
      .from("clients")
      .insert({
  ...clientImporte,
  entreprise_id: entreprise.id,
});
  }
}
  


  await chargerClients();

  alert(`${clientsAImporter.length} clients importés avec succès`);
},
  });
}
async function chargerClients() {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error("Erreur chargement clients :", error);
    return;
  }

  const clientsFormates: Client[] = (data ?? []).map((client) => ({
    id: client.id,
    prenom: client.prenom,
    nom: client.nom,
    email: client.email ?? "",
    telephone: client.telephone ?? "",
    dateRendezVous: client.rendez_vous ?? "",
    statut: client.statut ?? "Nouveau",
  }));

  setClients(clientsFormates);
}
async function envoyerDemandeAvis(client: Client) {
    if (clientEnCoursEnvoi === client.id) return;

setClientEnCoursEnvoi(client.id);
const {
  data: { session },
} = await supabase.auth.getSession();

if (!session) {
  alert("Utilisateur non authentifié.");
  setClientEnCoursEnvoi(null);
  return;
}
    const response = await fetch("/api/envoyer-avis", {
  method: "POST",
 headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${session.access_token}`,
},
  body: JSON.stringify({
    clientId: client.id,
    prenom: client.prenom,
    nom: client.nom,
    email: client.email,
    telephone: client.telephone,
  }),
});

const texte = await response.text();
console.log("Réponse API :", texte);

const resultat = texte ? JSON.parse(texte) : {};

if (!response.ok) {
  console.error(resultat);
  alert(resultat.message || "Erreur pendant l'appel de l'API.");
  return;
}
  const { error } = await supabase
    .from("clients")
    .update({ statut: "Envoyé" })
    .eq("id", client.id);

  if (error) {
    console.error(error);
    return;
  }

  await chargerClients();
  await new Promise((resolve) => setTimeout(resolve, 2000));
  setClientEnCoursEnvoi(null);
}
async function supprimerClient(id: number) {
  const confirmation = window.confirm(
    "Voulez-vous vraiment supprimer ce client ?"
  );

  if (!confirmation) return;

  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", id);

  if (error) {
    console.error(error);
    alert("Impossible de supprimer le client.");
    return;
  }

  await chargerClients();
}
  async function ajouterClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formulaire = new FormData(form) ;
    const {
  data: { user },
} = await supabase.auth.getUser();

if (!user) {
  alert("Utilisateur non connecté");
  return;
}

const { data: entreprise, error: entrepriseError } = await supabase
  .from("entreprises")
  .select("id")
  .eq("user_id", user.id)
  .single();

if (entrepriseError || !entreprise) {
  alert("Entreprise introuvable");
  return;
}


    const nouveauClient: Client = {
      id: Date.now(),
      prenom: String(formulaire.get("prenom") || ""),
      nom: String(formulaire.get("nom") || ""),
      email: String(formulaire.get("email") || ""),
      telephone: String(formulaire.get("telephone") || ""),
      dateRendezVous: String(formulaire.get("dateRendezVous") || ""),
      statut: "Nouveau",
    };

    let error;

if (clientEnModification) {
  ({ error } = await supabase
    .from("clients")
    .update({
      prenom: nouveauClient.prenom,
      nom: nouveauClient.nom,
      telephone: nouveauClient.telephone,
      email: nouveauClient.email,
      rendez_vous: nouveauClient.dateRendezVous || null,
    })
    .eq("id", clientEnModification.id));
} else {
  ({ error } = await supabase
    .from("clients")
    .insert({
      prenom: nouveauClient.prenom,
      nom: nouveauClient.nom,
      telephone: nouveauClient.telephone,
      email: nouveauClient.email,
      rendez_vous: nouveauClient.dateRendezVous || null,
      statut: "Nouveau",
      entreprise_id: entreprise.id,
    }));
}

if (error) {
  console.log(error);
console.log(JSON.stringify(error, null, 2));
alert(JSON.stringify(error, null, 2));
  return;
}

await chargerClients();
setClientEnModification(null);
setModalOuverte(false);
form.reset();
  }

  return (
    <main className="min-h-screen bg-[#f7f7fb] text-[#17152d]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-lg">
              ★
            </span>
            <span className="text-xl font-bold">Tayvia</span>
          </a>

          <div className="text-sm text-slate-500">Studio Élégance</div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-violet-600">
              Gestion des rendez-vous
            </p>

            <h1 className="mt-3 text-4xl font-bold tracking-tight">Clients</h1>

            <p className="mt-3 max-w-xl text-slate-500">
              Importez toute votre journée en une fois, ou ajoutez
              exceptionnellement un client à la main.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setModalOuverte(true)}
              className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-600"
            >
              + Ajouter un client
            </button>

            <label className="cursor-pointer rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5">
              Importer ma journée
        <input
  type="file"
  accept=".csv"
  onClick={(event) => {
    event.currentTarget.value = "";
  }}
  onChange={lireFichierCSV}
  className="hidden"
/>
            </label>
          </div>
        </div>

        <section className="mt-10 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
            <div>
              <h2 className="font-bold">Clients récents</h2>
              <p className="mt-1 text-sm text-slate-500">
                {clients.length} client{clients.length > 1 ? "s" : ""}
              </p>
            </div>

            <input
              type="search"
              placeholder="Rechercher…"
              value={recherche}
onChange={(event) => setRecherche(event.target.value)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead className="bg-[#faf9ff] text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-semibold">Client</th>
                  <th className="px-6 py-4 font-semibold">Téléphone</th>
                  <th className="px-6 py-4 font-semibold">E-mail</th>
                  <th className="px-6 py-4 font-semibold">
                    Dernier rendez-vous
                  </th>
                  <th className="px-6 py-4 font-semibold">Statut</th>
                  <th className="px-6 py-4 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {clients
  .filter((client) =>
    `${client.prenom} ${client.nom}`
      .toLowerCase()
      .includes(recherche.toLowerCase())
  )
  .map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-5">
                      <div className="font-semibold">
                        {client.prenom} {client.nom}
                      </div>
                    </td>

                    <td className="px-6 py-5 text-sm text-slate-600">
                      {client.telephone || "—"}
                    </td>

                    <td className="px-6 py-5 text-sm text-slate-600">
                      {client.email || "—"}
                    </td>

                    <td className="px-6 py-5 text-sm text-slate-600">
                      {client.dateRendezVous
  ? new Date(client.dateRendezVous).toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  : "Non renseigné"}
                    </td>

                 <td className="px-6 py-5">
 <span
  className={`rounded-full px-3 py-1 text-xs font-medium ${
    client.statut === "Envoyé"
      ? "bg-green-100 text-green-700"
      : "bg-yellow-100 text-yellow-700"
  }`}
>
  {client.statut === "Envoyé" ? "Envoyé" : "En attente"}
</span>
</td>
                    <td className="px-6 py-5">
  <div className="flex gap-2">
    <button
  onClick={() => envoyerDemandeAvis(client)}
  disabled={clientEnCoursEnvoi === client.id}
  className="rounded-lg bg-violet-600 px-3 py-1 text-sm text-white hover:bg-violet-700"
>
  {clientEnCoursEnvoi === client.id ? "Envoi..." : "📩"}
</button>
    <button
  onClick={() => {
    setClientEnModification(client);
    setModalOuverte(true);
  }}
  className="rounded-lg bg-slate-100 px-3 py-1 text-sm hover:..."
>
      ✏️
    </button>

    <button
    onClick={() => supprimerClient(client.id)}
      className="rounded-lg bg-red-100 px-3 py-1 text-sm text-red-600 hover:bg-red-200"
    >
      🗑️
    </button>
  </div>
</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {modalOuverte && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111127]/55 px-5 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[30px] bg-white p-7 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold">Ajouter un client</h2>
                <p className="mt-2 text-sm text-slate-500">
                  À utiliser pour un rendez-vous exceptionnel ou ajouté
                  manuellement.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOuverte(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-500 hover:bg-slate-200"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <form onSubmit={ajouterClient} className="mt-7 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Prénom
                  <input
                    name="prenom"
                    required
                    defaultValue={clientEnModification?.prenom || ""}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-violet-500"
        
                  />
                </label>

                <label className="text-sm font-semibold">
                  Nom
                  <input
                    name="nom"
                    required
                    defaultValue={clientEnModification?.nom || ""}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-violet-500"
                  />
                </label>
              </div>

              <label className="block text-sm font-semibold">
                Téléphone
                <input
                  name="telephone"
                  type="tel"
                  defaultValue={clientEnModification?.telephone || ""}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-violet-500"
                />
              </label>

              <label className="block text-sm font-semibold">
                E-mail
                <input
                  name="email"
                  type="email"
                  defaultValue={clientEnModification?.email || ""}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-violet-500"
                />
              </label>

              <label className="block text-sm font-semibold">
                Date du rendez-vous
                <input
                  name="dateRendezVous"
                  type="date"
                  defaultValue={
  clientEnModification?.dateRendezVous
    ? clientEnModification.dateRendezVous.slice(0, 16)
    : ""
}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-violet-500"
                />
              </label>

              <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOuverte(false)}
                  className="rounded-full border border-slate-200 px-5 py-3 font-semibold text-slate-600"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3 font-semibold text-white shadow-lg shadow-violet-200"
                >
                  Ajouter le client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
