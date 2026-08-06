"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/supabase/client";

export default function InscriptionPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [chargement, setChargement] = useState(false);
  const [message, setMessage] = useState("");
async function inscrireUtilisateur(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setChargement(true);
  setMessage("");

  const { error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: {
     emailRedirectTo: "https://avisflow-pi.vercel.app/dashboard",
    },
  });

  setChargement(false);

  if (error) {
    setMessage(error.message);
    return;
  }

  setMessage("Compte créé. Vérifie ton e-mail pour confirmer ton inscription.");
}
 async function connecterUtilisateur() {
  setChargement(true);
  setMessage("");

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: motDePasse,
  });

  if (error) {
    setChargement(false);
    setMessage(error.message);
    return;
  }

  if (!data.session) {
    setChargement(false);
    setMessage("Connexion impossible : aucune session créée.");
    return;
  }

  router.replace("/dashboard");
  router.refresh();
}

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <form
        onSubmit={inscrireUtilisateur}
        className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl"
      >
        <h1 className="text-3xl font-bold text-slate-900">Créer un compte</h1>

        <p className="mt-2 text-sm text-slate-500">
          Commence à automatiser tes demandes d’avis.
        </p>

        <label className="mt-8 block text-sm font-medium text-slate-700">
          Adresse e-mail
        </label>

        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-violet-500"
          placeholder="vous@entreprise.fr"
        />

        <label className="mt-5 block text-sm font-medium text-slate-700">
          Mot de passe
        </label>

        <input
          type="password"
          value={motDePasse}
          onChange={(event) => setMotDePasse(event.target.value)}
          required
          minLength={6}
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-violet-500"
          placeholder="6 caractères minimum"
        />

        <button
          type="submit"
          disabled={chargement}
          className="mt-7 w-full rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {chargement ? "Création..." : "Créer mon compte"}
        </button>
<button
  type="button"
  onClick={connecterUtilisateur}
  disabled={chargement}
  className="mt-3 w-full rounded-xl border border-violet-600 px-4 py-3 font-semibold text-violet-700 disabled:opacity-50"
>
  Se connecter
</button>
        {message && (
          <p className="mt-4 text-sm text-slate-600">{message}</p>
        )}
      </form>
    </main>
  );
}