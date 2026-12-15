"use client";

import Link from "next/link";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/supabase/client";
import { ouvrirStripe } from "@/lib/api-client";
import { estPlan } from "@/lib/plans";
import { traduireErreurAuth } from "@/lib/erreurs-auth";

function Inscription() {
  const router = useRouter();
  const params = useSearchParams();
  const planDemande = params.get("plan");
  const suite = params.get("suite");

  const [mode, setMode] = useState<"inscription" | "connexion">(
    params.get("mode") === "connexion" || suite ? "connexion" : "inscription"
  );
  const [nomSalon, setNomSalon] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [chargement, setChargement] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);

  // Où aller une fois connecté : paiement si une formule a été choisie, sinon l'espace salon
  async function apresConnexion() {
    if (estPlan(planDemande)) {
      const erreur = await ouvrirStripe("/api/checkout", { plan: planDemande });
      if (!erreur) return;
      router.replace("/parametres#abonnement");
      return;
    }
    const destination = suite && suite.startsWith("/") && !suite.startsWith("//") ? suite : "/dashboard";
    router.replace(destination);
  }

  // Déjà connecté
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) apresConnexion();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function soumettre(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChargement(true);
    setMessage(null);

    if (mode === "inscription") {
      const retour = new URL("/inscription", window.location.origin);
      retour.searchParams.set("mode", "connexion");
      if (estPlan(planDemande)) retour.searchParams.set("plan", planDemande);

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: motDePasse,
        options: {
          emailRedirectTo: retour.toString(),
          data: { nom_salon: nomSalon.trim() },
        },
      });
      setChargement(false);

      if (error) {
        setMessage({ ok: false, texte: traduireErreurAuth(error.message) });
        return;
      }
      // Confirmation d'e-mail désactivée dans Supabase : session immédiate
      if (data.session) {
        await apresConnexion();
        return;
      }
      setMessage({
        ok: true,
        texte: "Compte créé ! Cliquez sur le lien reçu par e-mail pour l’activer, puis connectez-vous.",
      });
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: motDePasse,
    });
    if (error) {
      setChargement(false);
      setMessage({ ok: false, texte: traduireErreurAuth(error.message) });
      return;
    }
    await apresConnexion();
  }

  const inscription = mode === "inscription";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F7F3] px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white">
            ★
          </span>
          <span className="text-2xl font-bold text-[#1E2622]">Tayvia</span>
        </Link>

        <form onSubmit={soumettre} className="rounded-3xl bg-white p-8 shadow-xl shadow-violet-100">
          <h1 className="text-2xl font-bold text-slate-900">
            {inscription ? "Créer votre compte" : "Se connecter"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {inscription
              ? "7 jours d’essai gratuit, sans engagement."
              : "Accédez à l’espace de votre salon."}
          </p>

          {inscription && (
            <>
              <label htmlFor="salon" className="mt-7 block text-sm font-medium text-slate-700">
                Nom du salon
              </label>
              <input
                id="salon"
                value={nomSalon}
                onChange={(e) => setNomSalon(e.target.value)}
                required
                maxLength={60}
                autoComplete="organization"
                placeholder="Ex. : Studio Élégance"
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-violet-500"
              />
            </>
          )}

          <label htmlFor="email" className="mt-5 block text-sm font-medium text-slate-700">
            Adresse e-mail
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="vous@salon.fr"
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-violet-500"
          />

          <label htmlFor="mdp" className="mt-5 block text-sm font-medium text-slate-700">
            Mot de passe
          </label>
          <input
            id="mdp"
            type="password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            required
            minLength={inscription ? 8 : 1}
            autoComplete={inscription ? "new-password" : "current-password"}
            placeholder={inscription ? "8 caractères minimum" : ""}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-violet-500"
          />

          {!inscription && (
            <Link href="/mot-de-passe" className="mt-2 inline-block text-sm text-violet-700 hover:underline">
              Mot de passe oublié ?
            </Link>
          )}

          {message && (
            <p
              className={`mt-5 rounded-xl px-4 py-3 text-sm ${
                message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
              }`}
            >
              {message.texte}
            </p>
          )}

          <button
            type="submit"
            disabled={chargement}
            className="mt-6 w-full rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {chargement ? "Un instant…" : inscription ? "Créer mon compte" : "Se connecter"}
          </button>

          <p className="mt-6 text-center text-sm text-slate-600">
            {inscription ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(inscription ? "connexion" : "inscription");
                setMessage(null);
              }}
              className="font-semibold text-violet-700 hover:underline"
            >
              {inscription ? "Se connecter" : "Créer un compte"}
            </button>
          </p>
        </form>
      </div>
    </main>
  );
}

export default function InscriptionPage() {
  return (
    <Suspense fallback={null}>
      <Inscription />
    </Suspense>
  );
}
