"use client";

import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/supabase/client";

function RetourPriveContent() {
  const searchParams = useSearchParams();
  const clientId = searchParams.get("id");

  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  async function envoyerRetour(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChargement(true);
    setConfirmation("");

    const { error } = await supabase.from("retours_prives").insert({
      client_id: clientId ? Number(clientId) : null,
      message,
    });

    setChargement(false);

    if (error) {
      setConfirmation(error.message);
      return;
    }

    setMessage("");
    setConfirmation("Merci, votre retour a bien été envoyé.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <form
        onSubmit={envoyerRetour}
        className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-xl"
      >
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">
          AvisFlow
        </p>

        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Laisser un retour privé
        </h1>

        <p className="mt-3 leading-7 text-slate-600">
          Votre message sera transmis directement au salon et ne sera pas
          publié sur Google.
        </p>

        <label className="mt-8 block text-sm font-bold text-slate-700">
          Votre message
        </label>

        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          required
          rows={6}
          className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-violet-500"
          placeholder="Expliquez-nous ce qui pourrait être amélioré..."
        />

        <button
          type="submit"
          disabled={chargement}
          className="mt-6 w-full rounded-xl bg-violet-600 px-4 py-3 font-bold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {chargement ? "Envoi..." : "Envoyer mon retour"}
        </button>

        {confirmation && (
          <p className="mt-4 text-sm font-medium text-slate-600">
            {confirmation}
          </p>
        )}
      </form>
    </main>
  );
}

export default function RetourPrivePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p>Chargement...</p>
        </main>
      }
    >
      <RetourPriveContent />
    </Suspense>
  );
}