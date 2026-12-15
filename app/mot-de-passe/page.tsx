"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/supabase/client";
import { traduireErreurAuth } from "@/lib/erreurs-auth";

// Deux usages : demander un lien de réinitialisation, ou choisir un nouveau mot de passe
// (après avoir cliqué sur le lien reçu, ou depuis Paramètres quand on est connecté).
export default function MotDePassePage() {
  const router = useRouter();
  const [connecte, setConnecte] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [chargement, setChargement] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setConnecte(Boolean(data.session)));
    const { data: ecoute } = supabase.auth.onAuthStateChange((evenement, session) => {
      if (evenement === "PASSWORD_RECOVERY" || session) setConnecte(true);
    });
    return () => ecoute.subscription.unsubscribe();
  }, []);

  async function demanderLien(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChargement(true);
    setMessage(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/mot-de-passe`,
    });
    setChargement(false);
    if (error) {
      setMessage({ ok: false, texte: traduireErreurAuth(error.message) });
      return;
    }
    setMessage({
      ok: true,
      texte: "Si un compte existe avec cette adresse, un lien de réinitialisation vient d’être envoyé.",
    });
  }

  async function changer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (motDePasse.length < 8) {
      setMessage({ ok: false, texte: "8 caractères minimum." });
      return;
    }
    if (motDePasse !== confirmation) {
      setMessage({ ok: false, texte: "Les deux mots de passe ne correspondent pas." });
      return;
    }
    setChargement(true);
    const { error } = await supabase.auth.updateUser({ password: motDePasse });
    setChargement(false);
    if (error) {
      setMessage({ ok: false, texte: traduireErreurAuth(error.message) });
      return;
    }
    setMessage({ ok: true, texte: "Mot de passe modifié. Redirection…" });
    setTimeout(() => router.replace("/dashboard"), 1200);
  }

  const champ =
    "mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-violet-500";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F7F3] px-5 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-violet-100">
        {connecte === null ? (
          <p className="text-slate-500">Chargement…</p>
        ) : connecte ? (
          <form onSubmit={changer}>
            <h1 className="text-2xl font-bold">Nouveau mot de passe</h1>
            <label className="mt-6 block text-sm font-medium text-slate-700">
              Nouveau mot de passe
              <input
                type="password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                autoComplete="new-password"
                required
                className={champ}
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-slate-700">
              Confirmer
              <input
                type="password"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                autoComplete="new-password"
                required
                className={champ}
              />
            </label>
            {message && (
              <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
                {message.texte}
              </p>
            )}
            <button
              disabled={chargement}
              className="mt-6 w-full rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {chargement ? "Un instant…" : "Enregistrer"}
            </button>
          </form>
        ) : (
          <form onSubmit={demanderLien}>
            <h1 className="text-2xl font-bold">Mot de passe oublié</h1>
            <p className="mt-2 text-sm text-slate-500">
              Indiquez votre e-mail : vous recevrez un lien pour en choisir un nouveau.
            </p>
            <label className="mt-6 block text-sm font-medium text-slate-700">
              Adresse e-mail
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                className={champ}
              />
            </label>
            {message && (
              <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
                {message.texte}
              </p>
            )}
            <button
              disabled={chargement}
              className="mt-6 w-full rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {chargement ? "Envoi…" : "Recevoir le lien"}
            </button>
            <Link href="/inscription?mode=connexion" className="mt-5 block text-center text-sm text-violet-700">
              Retour à la connexion
            </Link>
          </form>
        )}
      </div>
    </main>
  );
}
