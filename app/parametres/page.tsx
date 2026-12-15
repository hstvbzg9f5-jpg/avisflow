"use client";

import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/supabase/client";
import { useEspace } from "@/components/EspaceLayout";
import { ouvrirStripe } from "@/lib/api-client";
import {
  JOURS_ESSAI,
  LIBELLES_STATUT,
  PLANS,
  abonnementActif,
  estPlan,
  type Plan,
} from "@/lib/plans";

function lienGoogleValide(lien: string) {
  try {
    const url = new URL(lien);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function Parametres() {
  const { entreprise, email, recharger } = useEspace();
  const params = useSearchParams();

  const [nom, setNom] = useState(entreprise.nom ?? "");
  const [lien, setLien] = useState(entreprise.lien_google_avis ?? "");
  const [enregistrement, setEnregistrement] = useState(false);
  const [messageSalon, setMessageSalon] = useState<{ ok: boolean; texte: string } | null>(null);

  const [planEnCours, setPlanEnCours] = useState<Plan | "portail" | null>(null);
  const [messageAbo, setMessageAbo] = useState(
    params.get("abonnement") === "annule" ? "Paiement annulé : aucun montant n’a été prélevé." : ""
  );

  async function enregistrerSalon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessageSalon(null);

    const nomPropre = nom.trim();
    const lienPropre = lien.trim();

    if (nomPropre.length < 2) {
      setMessageSalon({ ok: false, texte: "Indiquez le nom de votre salon." });
      return;
    }
    if (lienPropre && !lienGoogleValide(lienPropre)) {
      setMessageSalon({ ok: false, texte: "Le lien doit commencer par https://" });
      return;
    }

    setEnregistrement(true);
    const { error } = await supabase
      .from("entreprises")
      .update({ nom: nomPropre, lien_google_avis: lienPropre || null })
      .eq("id", entreprise.id);
    setEnregistrement(false);

    if (error) {
      setMessageSalon({ ok: false, texte: "Enregistrement impossible. Réessayez." });
      return;
    }
    await recharger();
    setMessageSalon({ ok: true, texte: "Modifications enregistrées." });
  }

  async function choisirPlan(plan: Plan) {
    setPlanEnCours(plan);
    setMessageAbo("");
    const erreur = await ouvrirStripe("/api/checkout", { plan });
    if (erreur) {
      setMessageAbo(erreur);
      setPlanEnCours(null);
    }
  }

  async function ouvrirPortail() {
    setPlanEnCours("portail");
    setMessageAbo("");
    const erreur = await ouvrirStripe("/api/portail");
    if (erreur) {
      setMessageAbo(erreur);
      setPlanEnCours(null);
    }
  }

  const actif = abonnementActif(entreprise.subscription_status, entreprise.trial_end);
  const planActuel = estPlan(entreprise.plan) ? entreprise.plan : null;
  const finEssai =
    actif && entreprise.subscription_status === "trialing" && entreprise.trial_end
      ? new Date(entreprise.trial_end).toLocaleDateString("fr-FR", { dateStyle: "long" })
      : null;
  const essaiDejaUtilise = Boolean(entreprise.stripe_customer_id || entreprise.trial_end);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">Paramètres</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Votre salon</h1>
      </header>

      {/* Salon */}
      <form
        onSubmit={enregistrerSalon}
        className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-xl font-bold">Informations affichées à vos clients</h2>

        <label className="mt-6 block text-sm font-semibold text-slate-700" htmlFor="nom">
          Nom du salon
        </label>
        <input
          id="nom"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          maxLength={60}
          placeholder="Ex. : Studio Élégance"
          className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:border-violet-500"
        />
        <p className="mt-1 text-xs text-slate-500">
          Apparaît comme expéditeur et en titre des e-mails envoyés à vos clients.
        </p>

        <label className="mt-6 block text-sm font-semibold text-slate-700" htmlFor="lien">
          Lien pour laisser un avis Google
        </label>
        <input
          id="lien"
          type="url"
          value={lien}
          onChange={(e) => setLien(e.target.value)}
          placeholder="https://g.page/r/..."
          className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:border-violet-500"
        />
        <details className="mt-2 text-sm text-slate-600">
          <summary className="cursor-pointer font-semibold text-violet-700">
            Où trouver ce lien ?
          </summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Ouvrez Google Maps ou cherchez le nom de votre salon sur Google, connecté au compte qui gère la fiche.</li>
            <li>Dans votre fiche d’établissement, cliquez sur « Demander des avis » (ou « Obtenir plus d’avis »).</li>
            <li>Copiez le lien proposé et collez-le ici.</li>
          </ol>
        </details>
        {lien && lienGoogleValide(lien) && (
          <a
            href={lien}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-semibold text-violet-700 underline"
          >
            Tester le lien ↗
          </a>
        )}

        {messageSalon && (
          <p
            className={`mt-4 rounded-xl px-4 py-3 text-sm ${
              messageSalon.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
            }`}
          >
            {messageSalon.texte}
          </p>
        )}

        <button
          type="submit"
          disabled={enregistrement}
          className="mt-5 rounded-2xl bg-violet-600 px-6 py-3 font-bold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {enregistrement ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>

      {/* Abonnement */}
      <section
        id="abonnement"
        className="scroll-mt-6 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-xl font-bold">Abonnement</h2>

        {entreprise.stripe_customer_id && entreprise.subscription_status && (
          <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-bold">
                {planActuel ? `Formule ${PLANS[planActuel].nom}` : "Formule"} ·{" "}
                {actif || entreprise.subscription_status !== "trialing"
                  ? LIBELLES_STATUT[entreprise.subscription_status] ?? entreprise.subscription_status
                  : "Essai terminé"}
              </p>
              {finEssai && (
                <p className="mt-1 text-sm text-slate-600">
                  Essai gratuit jusqu’au {finEssai}. Pour continuer ensuite, ajoutez un moyen de paiement via « Gérer mon abonnement » avant cette date. Sans carte, l’essai s’arrête simplement, sans frais.
                </p>
              )}
            </div>
            <button
              onClick={ouvrirPortail}
              disabled={planEnCours !== null}
              className="rounded-full bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {planEnCours === "portail" ? "Ouverture…" : "Gérer mon abonnement"}
            </button>
          </div>
        )}

        {messageAbo && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {messageAbo}
          </p>
        )}

        {!actif && (
          <>
            <p className="mt-4 text-slate-600">
              {essaiDejaUtilise
                ? "Choisissez une formule pour réactiver vos envois."
                : `${JOURS_ESSAI} jours d’essai gratuit, sans engagement. Vous pouvez résilier avant la fin de l’essai sans être prélevé.`}
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {(Object.keys(PLANS) as Plan[]).map((cle) => {
                const plan = PLANS[cle];
                const misEnAvant = cle === "pro";
                return (
                  <div
                    key={cle}
                    className={`flex flex-col rounded-2xl border p-5 ${
                      misEnAvant ? "border-violet-400 ring-2 ring-violet-100" : "border-slate-200"
                    }`}
                  >
                    <p className="font-bold">{plan.nom}</p>
                    <p className="mt-2 text-3xl font-extrabold">
                      {plan.prix} €<span className="text-sm font-medium text-slate-500"> /mois</span>
                    </p>
                    <p className="mt-2 text-sm font-semibold text-violet-700">
                      {plan.quota === null
                        ? "Demandes illimitées"
                        : `${plan.quota} demandes / mois`}
                    </p>
                    <p className="mt-2 flex-1 text-sm text-slate-600">{plan.description}</p>
                    <button
                      onClick={() => choisirPlan(cle)}
                      disabled={planEnCours !== null}
                      className={`mt-4 rounded-full px-4 py-3 text-sm font-bold disabled:opacity-50 ${
                        misEnAvant
                          ? "bg-violet-600 text-white hover:bg-violet-700"
                          : "border border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {planEnCours === cle
                        ? "Redirection…"
                        : essaiDejaUtilise
                          ? "Choisir"
                          : "Démarrer l’essai"}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Compte */}
      <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">Compte</h2>
        <p className="mt-3 text-slate-600">
          Connecté avec <strong>{email}</strong>
        </p>
        <a
          href="/mot-de-passe"
          className="mt-4 inline-block rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold hover:bg-slate-50"
        >
          Changer mon mot de passe
        </a>
      </section>
    </div>
  );
}

export default function ParametresPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Chargement…</p>}>
      <Parametres />
    </Suspense>
  );
}
