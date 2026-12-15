"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/supabase/client";
import { LIBELLES_STATUT, PLANS, abonnementActif, estPlan } from "@/lib/plans";

export type EntrepriseClient = {
  id: number | string;
  nom: string | null;
  lien_google_avis: string | null;
  plan: string | null;
  subscription_status: string | null;
  stripe_customer_id: string | null;
  trial_end: string | null;
};

type ContexteEspace = {
  entreprise: EntrepriseClient;
  email: string;
  recharger: () => Promise<EntrepriseClient | null>;
};

const Contexte = createContext<ContexteEspace | null>(null);

export function useEspace() {
  const valeur = useContext(Contexte);
  if (!valeur) throw new Error("useEspace doit être utilisé dans l'espace salon");
  return valeur;
}

const NAVIGATION = [
  { href: "/dashboard", libelle: "Tableau de bord", icone: "📊" },
  { href: "/clients", libelle: "Clients", icone: "👥" },
  { href: "/retours", libelle: "Retours privés", icone: "💬" },
  { href: "/parametres", libelle: "Paramètres", icone: "⚙️" },
];

export default function EspaceLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const chemin = usePathname();
  const [entreprise, setEntreprise] = useState<EntrepriseClient | null>(null);
  const [email, setEmail] = useState("");
  const [erreur, setErreur] = useState("");

  const recharger = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from("entreprises")
      .select("id, nom, lien_google_avis, plan, subscription_status, stripe_customer_id, trial_end")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      setErreur(
        "Votre salon n'a pas pu être chargé. Rechargez la page ou contactez le support."
      );
      return null;
    }
    setEntreprise(data);
    return data as EntrepriseClient;
  }, []);

  useEffect(() => {
    let actif = true;

    async function demarrer() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.replace(`/inscription?suite=${encodeURIComponent(chemin)}`);
        return;
      }
      if (!actif) return;
      setEmail(session.user.email ?? "");
      await recharger();
    }
    demarrer();

    const { data: ecoute } = supabase.auth.onAuthStateChange((evenement) => {
      if (evenement === "SIGNED_OUT") router.replace("/inscription");
    });

    return () => {
      actif = false;
      ecoute.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function deconnecter() {
    await supabase.auth.signOut();
    router.replace("/inscription");
  }

  if (erreur) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7F3] px-6">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
          <p className="font-semibold text-slate-800">{erreur}</p>
          <button
            onClick={deconnecter}
            className="mt-6 rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    );
  }

  if (!entreprise) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7F3]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
      </div>
    );
  }

  const actif = abonnementActif(entreprise.subscription_status, entreprise.trial_end);
  const plan = estPlan(entreprise.plan) ? PLANS[entreprise.plan] : null;

  return (
    <Contexte.Provider value={{ entreprise, email, recharger }}>
      <div className="min-h-screen bg-[#F6F7F3] text-[#1E2622] lg:flex">
        {/* Barre latérale (ordinateur) / barre du haut (mobile) */}
        <aside className="bg-[#36403B] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:p-6">
          <div className="flex items-center justify-between px-5 py-4 lg:mb-10 lg:p-0">
            <Link href="/dashboard" className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 font-bold">
                ★
              </span>
              <span className="text-2xl font-bold">Tayvia</span>
            </Link>
            <button
              onClick={deconnecter}
              className="text-sm text-white/60 hover:text-white lg:hidden"
            >
              Déconnexion
            </button>
          </div>

          <nav className="flex gap-2 overflow-x-auto px-4 pb-4 lg:block lg:space-y-2 lg:overflow-visible lg:p-0">
            {NAVIGATION.map((lien) => {
              const courant = chemin === lien.href || chemin.startsWith(`${lien.href}/`);
              return (
                <Link
                  key={lien.href}
                  href={lien.href}
                  className={`block shrink-0 whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    courant ? "bg-violet-600" : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <span className="mr-2">{lien.icone}</span>
                  {lien.libelle}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:mt-auto lg:block">
            <Link
              href="/parametres#abonnement"
              className="block rounded-2xl bg-white/10 p-5 transition hover:bg-white/15"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-violet-300">
                Abonnement
              </p>
              {plan && actif ? (
                <>
                  <p className="mt-2 text-2xl font-bold">{plan.nom}</p>
                  <p className="text-sm text-white/60">
                    {LIBELLES_STATUT[entreprise.subscription_status ?? ""] ?? ""} ·{" "}
                    {plan.prix} €/mois
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 text-lg font-bold">Aucun abonnement actif</p>
                  <p className="text-sm text-violet-200">Choisir une formule →</p>
                </>
              )}
            </Link>
            <p className="mt-4 truncate text-xs text-white/50">{email}</p>
            <button
              onClick={deconnecter}
              className="mt-2 text-sm text-white/60 hover:text-white"
            >
              Se déconnecter
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          {!actif && chemin !== "/parametres" && (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium text-amber-900">
                {entreprise.subscription_status === "past_due" ||
                entreprise.subscription_status === "unpaid"
                  ? "Votre dernier paiement a échoué : les envois sont suspendus."
                  : entreprise.trial_end || entreprise.stripe_customer_id
                    ? "Votre essai gratuit est terminé : choisissez une formule pour continuer vos envois."
                    : "Activez votre essai gratuit de 7 jours pour envoyer vos demandes d’avis."}
              </p>
              <Link
                href="/parametres#abonnement"
                className="shrink-0 rounded-full bg-amber-900 px-4 py-2 text-center text-sm font-bold text-white"
              >
                {entreprise.stripe_customer_id ? "Régler" : "Choisir une formule"}
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>
    </Contexte.Provider>
  );
}
