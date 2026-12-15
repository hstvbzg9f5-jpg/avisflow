import type { ReactNode } from "react";

/** Cadre commun aux pages vues par les clients du salon (avis, retour privé, désinscription). */
export default function PagePublique({
  salon,
  children,
}: {
  salon?: string | null;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F1F4EF] px-5 py-10">
      <section className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-xl shadow-violet-100 sm:p-9">
        {salon && (
          <p className="text-center text-sm font-bold uppercase tracking-[0.18em] text-violet-700">
            {salon}
          </p>
        )}
        {children}
        <p className="mt-8 text-center text-xs text-slate-400">Propulsé par Tayvia</p>
      </section>
    </main>
  );
}

export function Chargement() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F1F4EF]">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
    </main>
  );
}
