"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PagePublique, { Chargement } from "@/components/PagePublique";

type Infos = { salon: string; prenom: string | null; lienGoogleDisponible: boolean };

function AvisContenu() {
  const d = useSearchParams().get("d") ?? "";
  const [infos, setInfos] = useState<Infos | null>(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    if (!d) {
      setErreur("Ce lien est incomplet.");
      setChargement(false);
      return;
    }
    fetch(`/api/public/demande?d=${encodeURIComponent(d)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.message || "Ce lien n'est plus valide.");
        setInfos(data);
      })
      .catch((e: Error) => setErreur(e.message))
      .finally(() => setChargement(false));
  }, [d]);

  if (chargement) return <Chargement />;

  if (erreur || !infos) {
    return (
      <PagePublique>
        <h1 className="text-center text-2xl font-bold text-slate-900">Lien invalide</h1>
        <p className="mt-3 text-center text-slate-600">{erreur}</p>
      </PagePublique>
    );
  }

  return (
    <PagePublique salon={infos.salon}>
      <h1 className="mt-4 text-center text-3xl font-bold leading-tight text-slate-900">
        {infos.prenom ? `${infos.prenom}, comment` : "Comment"} s’est passée votre visite ?
      </h1>
      <p className="mt-3 text-center leading-7 text-slate-600">
        Votre retour compte énormément pour l’équipe.
      </p>

      {infos.lienGoogleDisponible ? (
        <a
          href={`/api/public/google?d=${encodeURIComponent(d)}`}
          className="mt-8 block w-full rounded-2xl bg-violet-600 px-5 py-4 text-center text-lg font-bold text-white transition hover:bg-violet-700"
        >
          J’ai aimé — je laisse un avis Google
        </a>
      ) : (
        <p className="mt-8 rounded-2xl bg-amber-50 px-4 py-3 text-center text-sm text-amber-800">
          Le salon n’a pas encore configuré sa page d’avis Google.
        </p>
      )}

      <a
        href={`/retour-prive?d=${encodeURIComponent(d)}`}
        className="mt-4 block w-full rounded-2xl border border-slate-300 px-5 py-4 text-center font-bold text-slate-700 transition hover:bg-slate-50"
      >
        Quelque chose à améliorer ? Écrire au salon
      </a>
    </PagePublique>
  );
}

export default function AvisPage() {
  return (
    <Suspense fallback={<Chargement />}>
      <AvisContenu />
    </Suspense>
  );
}
