"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/supabase/client";
import { useEspace } from "@/components/EspaceLayout";
import { chargerRetours, type RetourPrive } from "@/lib/retours";

type Filtre = "a_traiter" | "traites" | "tous";

export default function RetoursPage() {
  const { entreprise } = useEspace();
  const [filtre, setFiltre] = useState<Filtre>("a_traiter");
  const [retours, setRetours] = useState<RetourPrive[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const charger = useCallback(async () => {
    setChargement(true);
    const res = await chargerRetours(entreprise.id, {
      traite: filtre === "tous" ? undefined : filtre === "traites",
    });
    setRetours(res.retours);
    setErreur(res.erreur ?? "");
    setChargement(false);
  }, [entreprise.id, filtre]);

  useEffect(() => {
    charger();
  }, [charger]);

  async function basculer(retour: RetourPrive) {
    const { error } = await supabase
      .from("retours_prives")
      .update({ traite: !retour.traite })
      .eq("id", retour.id)
      .eq("entreprise_id", entreprise.id);

    if (error) {
      setErreur("Impossible de mettre à jour ce retour.");
      return;
    }
    if (filtre === "tous") {
      setRetours((liste) =>
        liste.map((r) => (r.id === retour.id ? { ...r, traite: !r.traite } : r))
      );
    } else {
      setRetours((liste) => liste.filter((r) => r.id !== retour.id));
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">
        Retours privés
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Ce que vos clients vous disent
      </h1>
      <p className="mt-2 text-slate-600">
        Ces messages ne sont pas publiés. Recontactez le client rapidement : un problème
        bien réglé évite souvent un avis négatif.
      </p>

      <div className="mt-6 flex gap-2">
        {(
          [
            ["a_traiter", "À traiter"],
            ["traites", "Traités"],
            ["tous", "Tous"],
          ] as [Filtre, string][]
        ).map(([valeur, libelle]) => (
          <button
            key={valeur}
            onClick={() => setFiltre(valeur)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              filtre === valeur
                ? "bg-violet-600 text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            {libelle}
          </button>
        ))}
      </div>

      {erreur && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erreur}</p>
      )}

      {chargement ? (
        <p className="mt-8 text-slate-500">Chargement…</p>
      ) : retours.length === 0 ? (
        <div className="mt-8 rounded-[24px] border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          {filtre === "a_traiter" ? "Aucun retour à traiter. 🎉" : "Aucun retour pour l’instant."}
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {retours.map((r) => {
            const nom =
              [r.client?.prenom, r.client?.nom].filter(Boolean).join(" ") || "Client";
            return (
              <li
                key={r.id}
                className={`rounded-[24px] border bg-white p-5 shadow-sm ${
                  r.traite ? "border-slate-200 opacity-70" : "border-orange-200"
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-bold">{nom}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(r.created_at).toLocaleString("fr-FR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-slate-700">{r.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {r.client?.email && (
                    <a
                      href={`mailto:${r.client.email}`}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      ✉️ Répondre par e-mail
                    </a>
                  )}
                  {r.client?.telephone && (
                    <a
                      href={`tel:${r.client.telephone}`}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      📞 Appeler
                    </a>
                  )}
                  <button
                    onClick={() => basculer(r)}
                    className={`rounded-full px-4 py-2 text-sm font-bold ${
                      r.traite
                        ? "bg-slate-100 text-slate-700"
                        : "bg-orange-100 text-orange-800"
                    }`}
                  >
                    {r.traite ? "Remettre à traiter" : "Marquer comme traité"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
