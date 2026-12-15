"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import PagePublique, { Chargement } from "@/components/PagePublique";

function DesabonnementContenu() {
  const d = useSearchParams().get("d") ?? "";
  const [etat, setEtat] = useState<"attente" | "envoi" | "ok" | "erreur">("attente");
  const [salon, setSalon] = useState<string | null>(null);

  // Confirmation par bouton : les antivirus de messagerie qui ouvrent les liens ne désinscrivent personne
  async function confirmer() {
    setEtat("envoi");
    try {
      const r = await fetch("/api/public/desabonnement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ d }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error();
      setSalon(data.salon ?? null);
      setEtat("ok");
    } catch {
      setEtat("erreur");
    }
  }

  return (
    <PagePublique salon={salon}>
      {etat === "ok" ? (
        <>
          <h1 className="mt-4 text-center text-2xl font-bold text-slate-900">C’est noté</h1>
          <p className="mt-3 text-center text-slate-600">
            Vous ne recevrez plus de demandes d’avis de ce salon.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-center text-2xl font-bold text-slate-900">
            Ne plus recevoir ces messages ?
          </h1>
          <p className="mt-3 text-center text-slate-600">
            Vous ne recevrez plus de demandes d’avis après vos rendez-vous.
          </p>
          {etat === "erreur" && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-center text-sm text-red-700">
              Ce lien n’est plus valide ou une erreur est survenue.
            </p>
          )}
          <button
            onClick={confirmer}
            disabled={etat === "envoi" || !d}
            className="mt-7 w-full rounded-2xl bg-slate-900 px-4 py-4 font-bold text-white disabled:opacity-50"
          >
            {etat === "envoi" ? "Un instant…" : "Confirmer"}
          </button>
        </>
      )}
    </PagePublique>
  );
}

export default function DesabonnementPage() {
  return (
    <Suspense fallback={<Chargement />}>
      <DesabonnementContenu />
    </Suspense>
  );
}
