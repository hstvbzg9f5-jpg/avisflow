"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PagePublique, { Chargement } from "@/components/PagePublique";

function RetourPriveContenu() {
  const d = useSearchParams().get("d") ?? "";
  const [salon, setSalon] = useState<string | null>(null);
  const [lienValide, setLienValide] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [envoye, setEnvoye] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (!d) {
      setLienValide(false);
      return;
    }
    fetch(`/api/public/demande?d=${encodeURIComponent(d)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        setLienValide(r.ok);
        if (r.ok) setSalon(data.salon);
      })
      .catch(() => setLienValide(false));
  }, [d]);

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch("/api/public/retour", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ d, message }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.message || "Une erreur est survenue.");
      setEnvoye(true);
      setMessage("");
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setEnvoi(false);
    }
  }

  if (lienValide === null) return <Chargement />;

  if (!lienValide) {
    return (
      <PagePublique>
        <h1 className="text-center text-2xl font-bold text-slate-900">Lien invalide</h1>
        <p className="mt-3 text-center text-slate-600">
          Ce lien n’est plus valide. Vous pouvez contacter le salon directement.
        </p>
      </PagePublique>
    );
  }

  if (envoye) {
    return (
      <PagePublique salon={salon}>
        <h1 className="mt-4 text-center text-2xl font-bold text-slate-900">Merci pour votre message</h1>
        <p className="mt-3 text-center leading-7 text-slate-600">
          Il a été transmis directement à l’équipe, qui pourra revenir vers vous.
        </p>
      </PagePublique>
    );
  }

  return (
    <PagePublique salon={salon}>
      <form onSubmit={envoyer}>
        <h1 className="mt-4 text-center text-2xl font-bold text-slate-900">
          Écrire au salon
        </h1>
        <p className="mt-3 text-center leading-7 text-slate-600">
          Votre message est envoyé uniquement à l’équipe. Il ne sera pas publié.
        </p>

        <label htmlFor="message" className="mt-7 block text-sm font-bold text-slate-700">
          Votre message
        </label>
        <textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          minLength={3}
          maxLength={2000}
          rows={6}
          className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-violet-500"
          placeholder="Dites-nous ce qui pourrait être amélioré…"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{message.length}/2000</p>

        {erreur && (
          <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erreur}</p>
        )}

        <button
          type="submit"
          disabled={envoi}
          className="mt-4 w-full rounded-2xl bg-violet-600 px-4 py-4 font-bold text-white transition hover:bg-violet-700 disabled:opacity-50"
        >
          {envoi ? "Envoi…" : "Envoyer mon message"}
        </button>
      </form>
    </PagePublique>
  );
}

export default function RetourPrivePage() {
  return (
    <Suspense fallback={<Chargement />}>
      <RetourPriveContenu />
    </Suspense>
  );
}
