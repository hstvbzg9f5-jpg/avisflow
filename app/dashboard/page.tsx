"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/supabase/client";
import { useEspace } from "@/components/EspaceLayout";
import { PLANS, abonnementActif, debutMoisParis, estPlan } from "@/lib/plans";
import { chargerRetours, type RetourPrive } from "@/lib/retours";
import { statutClient, type Client } from "@/lib/clients";

type Demande = {
  envoye_at: string;
  ouvert_at: string | null;
  clic_google_at: string | null;
  retour_prive_at: string | null;
};

function cleJour(date: Date) {
  return date.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" }); // AAAA-MM-JJ
}

function TableauDeBord() {
  const { entreprise, email, recharger } = useEspace();
  const params = useSearchParams();
  const [chargement, setChargement] = useState(true);
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [demandesMois, setDemandesMois] = useState(0);
  const [nbClients, setNbClients] = useState(0);
  const [clientsAujourdhui, setClientsAujourdhui] = useState(0);
  const [aEnvoyer, setAEnvoyer] = useState(0);
  const [retours, setRetours] = useState<RetourPrive[]>([]);
  const [nbRetours, setNbRetours] = useState(0);
  const [attenteStripe, setAttenteStripe] = useState(params.get("abonnement") === "ok");

  // Retour de Stripe : le webhook peut prendre quelques secondes
  useEffect(() => {
    if (!attenteStripe) return;
    if (abonnementActif(entreprise.subscription_status, entreprise.trial_end)) {
      setAttenteStripe(false);
      return;
    }
    let essais = 0;
    const minuterie = setInterval(async () => {
      essais += 1;
      const e = await recharger();
      if (abonnementActif(e?.subscription_status, e?.trial_end) || essais >= 10) {
        clearInterval(minuterie);
        setAttenteStripe(false);
      }
    }, 2000);
    return () => clearInterval(minuterie);
  }, [attenteStripe, entreprise.subscription_status, recharger]);

  useEffect(() => {
    async function charger() {
      const il30Jours = new Date(Date.now() - 29 * 24 * 3600 * 1000);
      il30Jours.setHours(0, 0, 0, 0);
      const debutJour = new Date();
      debutJour.setHours(0, 0, 0, 0);
      const finJour = new Date(debutJour.getTime() + 24 * 3600 * 1000);

      const [d30, mois, tous, jour, eligibles, retoursRes] = await Promise.all([
        supabase
          .from("demandes_avis")
          .select("envoye_at, ouvert_at, clic_google_at, retour_prive_at")
          .eq("entreprise_id", entreprise.id)
          .gte("envoye_at", il30Jours.toISOString())
          .order("envoye_at", { ascending: true })
          .limit(5000),
        supabase
          .from("demandes_avis")
          .select("id", { count: "exact", head: true })
          .eq("entreprise_id", entreprise.id)
          .gte("envoye_at", debutMoisParis()),
        supabase
          .from("clients")
          .select("id", { count: "exact", head: true })
          .eq("entreprise_id", entreprise.id),
        supabase
          .from("clients")
          .select("id", { count: "exact", head: true })
          .eq("entreprise_id", entreprise.id)
          .gte("rendez_vous", debutJour.toISOString())
          .lt("rendez_vous", finJour.toISOString()),
        supabase
          .from("clients")
          .select("id, prenom, nom, email, telephone, rendez_vous, avis_envoye_at, desabonne")
          .eq("entreprise_id", entreprise.id)
          .limit(5000),
        chargerRetours(entreprise.id, { traite: false, limite: 3 }),
      ]);

      setDemandes((d30.data as Demande[]) ?? []);
      setDemandesMois(mois.count ?? 0);
      setNbClients(tous.count ?? 0);
      setClientsAujourdhui(jour.count ?? 0);
      setAEnvoyer(
        ((eligibles.data as Client[]) ?? []).filter((c) => statutClient(c) === "a_solliciter").length
      );
      setRetours(retoursRes.retours);
      setNbRetours(retoursRes.total);
      setChargement(false);
    }
    charger();
  }, [entreprise.id]);

  const stats = useMemo(() => {
    const total = demandes.length;
    const ouverts = demandes.filter((d) => d.ouvert_at).length;
    const clics = demandes.filter((d) => d.clic_google_at).length;
    const retoursPrives = demandes.filter((d) => d.retour_prive_at).length;

    const jours: { cle: string; libelle: string; envois: number; clics: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 3600 * 1000);
      jours.push({
        cle: cleJour(date),
        libelle: date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
        envois: 0,
        clics: 0,
      });
    }
    const index = new Map(jours.map((j) => [j.cle, j]));
    for (const d of demandes) {
      const jour = index.get(cleJour(new Date(d.envoye_at)));
      if (!jour) continue;
      jour.envois += 1;
      if (d.clic_google_at) jour.clics += 1;
    }
    const max = Math.max(1, ...jours.map((j) => j.envois));
    return { total, ouverts, clics, retoursPrives, jours, max };
  }, [demandes]);

  const plan = estPlan(entreprise.plan) ? PLANS[entreprise.plan] : null;
  const quota = plan?.quota ?? null;
  const actif = abonnementActif(entreprise.subscription_status, entreprise.trial_end);
  const pourcent = (n: number) => (stats.total ? Math.round((n / stats.total) * 100) : 0);

  const etapes = [
    { fait: Boolean(entreprise.nom), libelle: "Renseigner le nom du salon", href: "/parametres" },
    { fait: Boolean(entreprise.lien_google_avis), libelle: "Ajouter le lien d’avis Google", href: "/parametres" },
    { fait: actif, libelle: "Activer l’essai gratuit", href: "/parametres#abonnement" },
    { fait: nbClients > 0, libelle: "Importer vos clients", href: "/clients" },
    { fait: demandesMois > 0 || stats.total > 0, libelle: "Envoyer une première demande", href: "/clients" },
  ];
  const configurationTerminee = etapes.every((e) => e.fait);

  if (chargement) {
    return <p className="text-slate-500">Chargement du tableau de bord…</p>;
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">
          Tableau de bord
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#08091f] sm:text-4xl">
          {entreprise.nom ? `Bonjour, ${entreprise.nom}` : "Bonjour"} 👋
        </h1>
        <p className="mt-2 text-slate-600">{email}</p>
      </header>

      {attenteStripe && (
        <div className="mt-6 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4 text-sm font-medium text-violet-900">
          Paiement reçu, activation de votre abonnement en cours…
        </div>
      )}

      {!configurationTerminee && (
        <section className="mt-6 rounded-[28px] border border-violet-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">Bien démarrer avec Tayvia</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {etapes.map((etape, i) => (
              <li key={etape.libelle}>
                <Link
                  href={etape.href}
                  className={`flex h-full items-start gap-3 rounded-2xl border p-4 text-sm font-semibold transition ${
                    etape.fait
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 hover:border-violet-300 hover:bg-violet-50"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                      etape.fait ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {etape.fait ? "✓" : i + 1}
                  </span>
                  {etape.libelle}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Carte titre="Demandes ce mois-ci" valeur={demandesMois}>
          {quota !== null ? (
            <>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${demandesMois >= quota ? "bg-red-500" : "bg-violet-600"}`}
                  style={{ width: `${Math.min(100, (demandesMois / quota) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs font-medium text-slate-500">
                {Math.max(0, quota - demandesMois)} restantes sur {quota}
              </p>
            </>
          ) : (
            <p className="mt-3 text-xs font-medium text-slate-500">
              {plan ? "Illimité avec Premium" : "Aucune formule active"}
            </p>
          )}
        </Carte>

        <Carte titre="Clics vers Google (30 j)" valeur={stats.clics}>
          <p className="mt-3 text-xs font-medium text-slate-500">
            {pourcent(stats.clics)} % des demandes envoyées
          </p>
        </Carte>

        <Carte titre="Clients à solliciter" valeur={aEnvoyer}>
          <p className="mt-3 text-xs font-medium text-slate-500">
            {clientsAujourdhui} rendez-vous aujourd’hui · {nbClients} clients au total
          </p>
        </Carte>

        <Carte titre="Retours à traiter" valeur={nbRetours} alerte={nbRetours > 0}>
          <Link href="/retours" className="mt-3 inline-block text-xs font-bold text-violet-700">
            Voir les retours →
          </Link>
        </Carte>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">30 derniers jours</h2>
          <p className="mt-1 text-sm text-slate-500">
            {stats.total} demande{stats.total > 1 ? "s" : ""} · {pourcent(stats.ouverts)} % ouvertes ·{" "}
            {pourcent(stats.clics)} % vers Google · {stats.retoursPrives} retour
            {stats.retoursPrives > 1 ? "s" : ""} privé{stats.retoursPrives > 1 ? "s" : ""}
          </p>

          {stats.total === 0 ? (
            <div className="mt-6 flex h-56 items-center justify-center rounded-2xl bg-[#faf9ff] text-center text-sm text-slate-500">
              Vos statistiques apparaîtront après vos premiers envois.
            </div>
          ) : (
            <>
              <div className="mt-6 flex h-56 items-end gap-[3px] rounded-2xl bg-[#faf9ff] px-3 pb-3 pt-6">
                {stats.jours.map((j) => (
                  <div
                    key={j.cle}
                    className="group relative flex h-full flex-1 items-end"
                    title={`${j.libelle} : ${j.envois} envoi(s), ${j.clics} clic(s)`}
                  >
                    <div
                      className="relative w-full rounded-t-md bg-violet-200"
                      style={{ height: `${(j.envois / stats.max) * 100}%` }}
                    >
                      <div
                        className="absolute inset-x-0 bottom-0 rounded-t-md bg-violet-600"
                        style={{ height: j.envois ? `${(j.clics / j.envois) * 100}%` : 0 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-400">
                <span>{stats.jours[0].libelle}</span>
                <span>Aujourd’hui</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-5 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-violet-200" /> Demandes envoyées
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-violet-600" /> Dont clics vers Google
                </span>
              </div>
            </>
          )}
        </article>

        <article className="rounded-[28px] border border-orange-200 bg-orange-50 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Retours privés</h2>
            <Link href="/retours" className="text-sm font-bold text-orange-700">
              Tout voir
            </Link>
          </div>
          {retours.length === 0 ? (
            <p className="mt-6 text-sm text-slate-600">
              Aucun retour en attente. Les clients mécontents peuvent vous écrire en privé
              plutôt que de laisser un avis négatif.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {retours.map((r) => (
                <li key={r.id} className="rounded-2xl border border-orange-200 bg-white p-4">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-bold">
                      {[r.client?.prenom, r.client?.nom].filter(Boolean).join(" ") || "Client"}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(r.created_at).toLocaleDateString("fr-FR")}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm text-slate-600">{r.message}</p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}

function Carte({
  titre,
  valeur,
  alerte,
  children,
}: {
  titre: string;
  valeur: number;
  alerte?: boolean;
  children?: ReactNode;
}) {
  return (
    <article
      className={`rounded-[24px] border bg-white p-5 shadow-sm ${
        alerte ? "border-orange-300" : "border-slate-200"
      }`}
    >
      <p className="text-sm font-semibold text-slate-500">{titre}</p>
      <p className="mt-2 text-4xl font-bold tracking-tight text-[#08091f]">{valeur}</p>
      {children}
    </article>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Chargement…</p>}>
      <TableauDeBord />
    </Suspense>
  );
}
