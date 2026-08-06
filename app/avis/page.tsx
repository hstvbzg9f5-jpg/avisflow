"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/supabase/client";

function AvisContent() {
  const searchParams = useSearchParams();
  const clientId = searchParams.get("id");

  const [lienGoogleAvis, setLienGoogleAvis] = useState("");
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    async function chargerLienGoogle() {
      if (!clientId) {
        setChargement(false);
        return;
      }

      const { data: client, error: clientError } = await supabase
        .from("clients")
        .select("entreprise_id")
        .eq("id", Number(clientId))
        .single();

      if (clientError || !client?.entreprise_id) {
        console.error("Erreur client :", clientError);
        setChargement(false);
        return;
      }

      const { data: entreprise, error: entrepriseError } = await supabase
        .from("entreprises")
        .select("lien_google_avis")
        .eq("id", client.entreprise_id)
        .single();

      if (entrepriseError) {
        console.error("Erreur entreprise :", entrepriseError);
      }

      setLienGoogleAvis(entreprise?.lien_google_avis ?? "");
      setChargement(false);
    }

    chargerLienGoogle();
  }, [clientId]);

  if (chargement) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Chargement...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <section className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">
          AvisFlow
        </p>

        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Comment s’est passée votre visite ?
        </h1>

        <p className="mt-3 leading-7 text-slate-600">
          Choisissez l’option qui correspond le mieux à votre expérience.
        </p>

        {lienGoogleAvis ? (
          <a
            href={lienGoogleAvis}
            className="mt-8 block w-full rounded-2xl bg-violet-600 px-5 py-4 text-center font-bold text-white hover:bg-violet-700"
          >
            ⭐ Laisser un avis Google
          </a>
        ) : (
          <p className="mt-8 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            Aucun lien Google n’est configuré pour cette entreprise.
          </p>
        )}

        <a
          href={`/retour-prive?id=${clientId ?? ""}`}
          className="mt-4 block w-full rounded-2xl border border-slate-300 px-5 py-4 text-center font-bold text-slate-800 hover:bg-slate-50"
        >
          💬 Envoyer un retour privé
        </a>
      </section>
    </main>
  );
}

export default function AvisPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p>Chargement...</p>
        </main>
      }
    >
      <AvisContent />
    </Suspense>
  );
}