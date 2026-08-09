"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/supabase/client";
import Link from "next/link";


const statistiques = [
  {
    label: "Clients aujourd’hui",
    valeur: "52",
    evolution: "+8 %",
    couleur: "text-violet-700",
    fond: "bg-violet-50",
  },
  {
    label: "Demandes envoyées",
    valeur: "41",
    evolution: "+12 %",
    couleur: "text-blue-700",
    fond: "bg-blue-50",
  },
  {
    label: "Clics vers Google",
    valeur: "27",
    evolution: "+6 %",
    couleur: "text-emerald-700",
    fond: "bg-emerald-50",
  },
  {
    label: "Retours privés",
    valeur: "4",
    evolution: "À traiter",
    couleur: "text-orange-700",
    fond: "bg-orange-50",
  },
];

const prochainsEnvois = [
  {
    heure: "11:00",
    client: "Marie Dupont",
    canal: "SMS simulé",
    statut: "Dans 25 min",
  },
  {
    heure: "12:00",
    client: "Lucas Martin",
    canal: "E-mail",
    statut: "Dans 1 h 25",
  },
  {
    heure: "13:30",
    client: "Sarah Bernard",
    canal: "SMS simulé",
    statut: "Dans 2 h 55",
  },
];

const derniersAvis = [
  {
    nom: "Marie Dupont",
    commentaire: "Accueil chaleureux et résultat parfait.",
    date: "Il y a 2 h",
  },
  {
    nom: "Lucas Martin",
    commentaire: "Équipe très professionnelle, je recommande.",
    date: "Il y a 5 h",
  },
  {
    nom: "Sarah Bernard",
    commentaire: "Toujours ravie de mes rendez-vous.",
    date: "Hier",
  },
];

const retoursPrives = [
  {
    nom: "Camille Robert",
    message: "J’ai attendu environ vingt minutes avant mon rendez-vous.",
    date: "Il y a 1 h",
  },
  {
    nom: "Sophie Leroy",
    message: "Très satisfaite, mais le salon était un peu bruyant.",
    date: "Hier",
  },
];

const graphique = [38, 52, 44, 61, 73, 67, 85, 78, 96, 88, 105, 98];

export default function DashboardPage() {
    const router = useRouter();
const [emailUtilisateur, setEmailUtilisateur] = useState("");
const [chargement, setChargement] = useState(true);
const [nombreClients, setNombreClients] = useState(0);
const [demandesEnvoyees, setDemandesEnvoyees] = useState(0);
const [nombreretoursPrives, setNombreRetoursPrives] = useState(0);
const [listeRetoursPrives, setListeRetoursPrives] = useState<any[]>([]);
const [lienGoogleAvis, setLienGoogleAvis] = useState("");
const [nouveauLienGoogle, setNouveauLienGoogle] = useState("");
const [messageLienGoogle, setMessageLienGoogle] = useState("");
const [plan, setPlan] = useState<string | null>(null);
const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
const [trialEnd, setTrialEnd] = useState<string | null>(null);

async function marquerCommeTraite(id: number) {
  await supabase
    .from("retours_prives")
    .update({ traite: true })
    .eq("id", id);

  setListeRetoursPrives(
    listeRetoursPrives.filter((retour) => retour.id !== id)
  );

  setNombreRetoursPrives((n) => Math.max(0, n - 1));
}
async function enregistrerLienGoogle() {
  setMessageLienGoogle("");

  const lien = nouveauLienGoogle.trim();

  if (!lien.startsWith("http://") && !lien.startsWith("https://")) {
    setMessageLienGoogle("Le lien doit commencer par http:// ou https://");
    return;
  }

 const { error } = await supabase
  .from("entreprises")
  .update({ lien_google_avis: lien })
  .eq("id", 1);

  if (error) {
    setMessageLienGoogle(error.message);
    return;
  }

  setLienGoogleAvis(lien);
  setNouveauLienGoogle("");
  setMessageLienGoogle("Lien Google enregistré.");
}

useEffect(() => {
  async function verifierUtilisateur() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/inscription");
      return;
    }

    setEmailUtilisateur(user.email ?? "");
   const { data, error } = await supabase
  .from("clients")
  .select("*");
 const { data: entreprise } = await supabase
  .from("entreprises")
  .select("lien_google_avis, plan, subscription_status, trial_end")
  .eq("user_id", user.id)
  .single();

setLienGoogleAvis(entreprise?.lien_google_avis ?? "");
setPlan(entreprise?.plan ?? null);
setSubscriptionStatus(entreprise?.subscription_status ?? null);
setTrialEnd(entreprise?.trial_end ?? null);
 const {
  data: retoursData,
  count: nombreRetours,
} = await supabase
  .from("retours_prives")
  .select("*", { count: "exact" });
  const aujourdHui = new Date().toISOString().split("T")[0];

const clientsAujourdHui = data?.filter((client) =>
  client.rendez_vous?.startsWith(aujourdHui)
);
const demandesDejaEnvoyees = data?.filter(
  (client) =>
    client.statut?.trim().toLowerCase() === "envoyé"
);
setNombreRetoursPrives(nombreRetours ?? 0);
setListeRetoursPrives(retoursData ?? []);



setNombreClients(clientsAujourdHui?.length ?? 0);

console.log("DATA :", data);
console.log("PREMIER CLIENT :", data?.[0]);
console.log("PREMIER RDV :", data?.[0]?.rdv);
console.log("ERROR :", error);

setDemandesEnvoyees(demandesDejaEnvoyees?.length ?? 0);




    setChargement(false);
  }

  verifierUtilisateur();
}, [router]);

if (chargement) {
  return <p>Chargement...</p>;
}
  return (
    <main className="min-h-screen bg-[#f6f7fb] px-6 py-10 text-[#111127] lg:px-10">
      <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">
            Tableau de bord
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight text-[#08091f] sm:text-5xl">
            Bonjour Taryk 👋
          </h1>

          <p className="mt-3 text-lg font-medium text-slate-700">
            Voici ce qui se passe aujourd’hui dans votre salon.
          </p>
          {plan && (
  <div className="mt-4 flex items-center gap-3">
    <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-semibold text-purple-700">
      Plan {plan}
    </span>

    {subscriptionStatus === "trialing" && (
      <span className="text-sm text-slate-500">
        Essai gratuit actif
      </span>
    )}
  </div>
)}
        </div>

        <div className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="h-16 w-24 rounded-2xl bg-gradient-to-br from-amber-100 via-stone-200 to-violet-100" />

          <div>
            <p className="font-bold text-[#111127]">Studio Élégance</p>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Paris 11ᵉ
            </p>
          </div>
        </div>
      </section>

      <section className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statistiques.map((statistique) => (
          <article
            key={statistique.label}
            className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div
              className={`inline-flex rounded-2xl px-3 py-2 text-sm font-bold ${statistique.fond} ${statistique.couleur}`}
            >
              {statistique.label}
            </div>

            <div className="mt-6 flex items-end justify-between gap-4">
              <p className="text-4xl font-bold tracking-tight text-[#08091f]">
             {statistique.label === "Clients aujourd’hui"
  ? nombreClients
  : statistique.label === "Demandes envoyées"
  ? demandesEnvoyees
  : statistique.label === "Retours privés"
  ? nombreretoursPrives
  : statistique.valeur}
              </p>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${statistique.fond} ${statistique.couleur}`}
              >
                {statistique.evolution}
              </span>
            </div>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <article className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold text-[#08091f]">
                Évolution sur 30 jours
              </h2>

              <p className="mt-1 font-medium text-slate-500">
                Demandes envoyées et clics vers Google
              </p>
            </div>

            <button className="rounded-full border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700">
              30 derniers jours
            </button>
          </div>

          <div className="mt-8 flex h-72 items-end gap-3 rounded-3xl bg-[#faf9ff] px-5 pb-5 pt-8">
            {graphique.map((hauteur, index) => (
              <div
                key={index}
                className="flex flex-1 items-end justify-center gap-1"
              >
                <div
                  className="w-1/2 rounded-t-xl bg-violet-600"
                  style={{ height: `${hauteur}%` }}
                />

                <div
                  className="w-1/2 rounded-t-xl bg-violet-200"
                  style={{ height: `${hauteur * 0.62}%` }}
                />
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-6 text-sm font-semibold text-slate-600">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-violet-600" />
              Demandes envoyées
            </span>

            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-violet-200" />
              Clics vers Google
            </span>
          </div>
        </article>

        <article className="rounded-[30px] bg-[#0b0c2b] p-7 text-white shadow-xl shadow-slate-300">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-violet-300">
            Automatisation active
          </p>

          <h2 className="mt-5 text-3xl font-bold leading-tight">
            11 demandes seront envoyées dans une heure.
          </h2>

          <p className="mt-5 leading-7 text-white/65">
            Les clients importés aujourd’hui recevront automatiquement votre
            message personnalisé.
          </p>

          <div className="mt-8 rounded-3xl bg-white/10 p-5">
            <div className="flex justify-between text-sm">
              <span className="text-white/55">Prochain envoi</span>
              <span className="font-bold">11 h 00</span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" />
            </div>
          </div>

          <button className="mt-8 w-full rounded-2xl bg-white px-5 py-4 font-bold text-[#0b0c2b]">
            Voir les envois
          </button>
        </article>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <article className="rounded-[30px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
            <div>
              <h2 className="text-xl font-bold text-[#08091f]">
                Derniers avis Google
              </h2>

              <p className="mt-1 text-sm font-medium text-slate-500">
                Les retours publics récents
              </p>
            </div>

            <button className="text-sm font-bold text-violet-700">
              Voir tout
            </button>
          </div>

          <div className="divide-y divide-slate-100 px-6">
            {derniersAvis.map((avis) => (
              <div key={avis.nom} className="py-5">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-bold text-slate-900">{avis.nom}</p>
                  <p className="text-xs font-semibold text-slate-400">
                    {avis.date}
                  </p>
                </div>

                <p className="mt-2 text-lg tracking-wider text-amber-400">
                  ★★★★★
                </p>

                <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
                  {avis.commentaire}
                </p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[30px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
            <div>
              <h2 className="text-xl font-bold text-[#08091f]">
                Prochains envois
              </h2>

              <p className="mt-1 text-sm font-medium text-slate-500">
                Messages programmés à +1 h
              </p>
            </div>

            <button className="text-sm font-bold text-violet-700">
              Voir tout
            </button>
          </div>

          <div className="divide-y divide-slate-100 px-6">
            {prochainsEnvois.map((envoi) => (
              <div
                key={`${envoi.heure}-${envoi.client}`}
                className="flex items-center gap-4 py-5"
              >
                <div className="w-14">
                  <p className="font-bold text-violet-700">{envoi.heure}</p>
                </div>

                <div className="flex-1">
                  <p className="font-bold text-slate-900">{envoi.client}</p>
                  <p className="mt-1 text-sm font-medium text-slate-500">
                    {envoi.canal}
                  </p>
                </div>

                <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">
                  {envoi.statut}
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[30px] border border-orange-200 bg-orange-50 shadow-sm">
          <div className="border-b border-orange-200 px-6 py-5">
            <h2 className="text-xl font-bold text-[#08091f]">
              Retours privés à traiter
            </h2>

            <p className="mt-1 text-sm font-medium text-slate-600">
              Répondez rapidement aux clients concernés
            </p>
          </div>

          <div className="space-y-4 p-6">
            {listeRetoursPrives.map((retour) => (
              <div
                key={retour.id}
                className="rounded-2xl border border-orange-200 bg-white p-5"
              >
                <div className="flex justify-between gap-4">
                  <p className="font-bold text-slate-900">Client #{retour.client_id}</p>
                  <p className="text-xs font-semibold text-slate-400">
                    {new Date(retour.created_at).toLocaleDateString("fr-FR")}
                  </p>
                </div>

                <p className="mt-3 text-sm font-medium leading-6 text-slate-600">
                  {retour.message}
                </p>

                <button 
                onClick={() => marquerCommeTraite(retour.id)}
                className="mt-4 rounded-full bg-orange-100 px-4 py-2 text-sm font-bold text-orange-700">
                  Marquer comme traité
                </button>
              </div>
            ))}
          </div>
        </article>
      </section>
      <section className="mt-8 rounded-[30px] border border-slate-200 bg-white p-6 shadow-sm">
  <h2 className="text-2xl font-bold text-slate-900">
    Lien Google Avis
  </h2>

  <p className="mt-2 text-slate-600">
    Collez ici votre lien Google Reviews.
  </p>

  <input
    type="url"
    value={nouveauLienGoogle}
    onChange={(e) => setNouveauLienGoogle(e.target.value)}
    placeholder="https://..."
    className="mt-6 w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:border-violet-500"
  />

  <button
    onClick={enregistrerLienGoogle}
    className="mt-4 rounded-2xl bg-violet-600 px-6 py-3 font-bold text-white"
  >
    Enregistrer
  </button>

  {messageLienGoogle && (
    <p className="mt-4 text-sm text-slate-600">
      {messageLienGoogle}
    </p>
  )}
</section>
    </main>
  );
}