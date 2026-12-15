"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import { supabase } from "@/supabase/client";
import { useEspace } from "@/components/EspaceLayout";
import { appelApi } from "@/lib/api-client";
import { abonnementActif } from "@/lib/plans";
import {
  LIBELLE_STATUT_CLIENT,
  MODELE_CSV,
  convertirLignes,
  emailValide,
  normaliserTelephone,
  statutClient,
  type Client,
  type StatutClient,
} from "@/lib/clients";

type Filtre = "tous" | StatutClient;
type Notification = { type: "succes" | "erreur" | "info"; texte: string } | null;

const COLONNES = "id, prenom, nom, email, telephone, rendez_vous, avis_envoye_at, desabonne";

function versChampDate(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function ClientsPage() {
  const { entreprise } = useEspace();
  const [clients, setClients] = useState<Client[]>([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [notification, setNotification] = useState<Notification>(null);

  const [modal, setModal] = useState<{ ouvert: boolean; client: Client | null }>({
    ouvert: false,
    client: null,
  });
  const [enregistrement, setEnregistrement] = useState(false);
  const [envoiEnCours, setEnvoiEnCours] = useState<number | null>(null);
  const [envoiGroupe, setEnvoiGroupe] = useState<{ fait: number; total: number } | null>(null);
  const [import_, setImport] = useState(false);

  const actif = abonnementActif(entreprise.subscription_status, entreprise.trial_end);

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from("clients")
      .select(COLONNES)
      .eq("entreprise_id", entreprise.id)
      .order("rendez_vous", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false })
      .limit(5000);

    if (error) {
      setNotification({ type: "erreur", texte: "Impossible de charger vos clients." });
    } else {
      setClients((data as Client[]) ?? []);
    }
    setChargement(false);
  }, [entreprise.id]);

  useEffect(() => {
    charger();
  }, [charger]);

  const avecStatut = useMemo(() => {
    const maintenant = Date.now();
    return clients.map((c) => ({ ...c, statut: statutClient(c, maintenant) }));
  }, [clients]);

  const compteurs = useMemo(() => {
    const c: Record<StatutClient, number> = {
      a_solliciter: 0,
      rdv_a_venir: 0,
      envoye: 0,
      sans_email: 0,
      desabonne: 0,
    };
    for (const client of avecStatut) c[client.statut] += 1;
    return c;
  }, [avecStatut]);

  const visibles = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    return avecStatut.filter((c) => {
      if (filtre !== "tous" && c.statut !== filtre) return false;
      if (!terme) return true;
      return [c.prenom, c.nom, c.email, c.telephone]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(terme);
    });
  }, [avecStatut, filtre, recherche]);

  /* ----------------------------- Envoi ----------------------------- */

  async function envoyer(client: Client & { statut: StatutClient }) {
    if (envoiEnCours !== null || envoiGroupe) return;
    if (
      client.statut === "rdv_a_venir" &&
      !window.confirm("Le rendez-vous de ce client n’a pas encore eu lieu. Envoyer quand même ?")
    ) {
      return;
    }
    setEnvoiEnCours(client.id);
    setNotification(null);
    const { ok, data } = await appelApi("/api/envoyer-avis", { clientId: client.id });
    setEnvoiEnCours(null);

    if (!ok) {
      setNotification({ type: "erreur", texte: data.message || "L’envoi a échoué." });
      return;
    }
    setNotification({
      type: "succes",
      texte: `Demande d’avis envoyée à ${client.prenom ?? ""} ${client.nom ?? ""}.`.replace(/\s+/g, " "),
    });
    await charger();
  }

  async function envoyerATous() {
    const cibles = avecStatut.filter((c) => c.statut === "a_solliciter");
    if (!cibles.length || envoiGroupe) return;
    if (
      !window.confirm(
        `Envoyer une demande d’avis à ${cibles.length} client${cibles.length > 1 ? "s" : ""} ?`
      )
    ) {
      return;
    }

    setNotification(null);
    setEnvoiGroupe({ fait: 0, total: cibles.length });
    let reussis = 0;
    const echecs: string[] = [];

    for (const [i, client] of cibles.entries()) {
      const { ok, status, data } = await appelApi("/api/envoyer-avis", { clientId: client.id });
      if (ok) {
        reussis += 1;
      } else {
        // Problème bloquant (abonnement, quota, configuration) : inutile de continuer
        if ([401, 402, 400].includes(status) && !/client/i.test(data.message ?? "")) {
          echecs.push(data.message ?? "Erreur");
          break;
        }
        if (status === 403) {
          echecs.push(data.message ?? "Quota atteint");
          break;
        }
        echecs.push(`${client.prenom ?? ""} ${client.nom ?? ""} : ${data.message ?? "échec"}`);
      }
      setEnvoiGroupe({ fait: i + 1, total: cibles.length });
    }

    setEnvoiGroupe(null);
    await charger();
    setNotification({
      type: echecs.length ? (reussis ? "info" : "erreur") : "succes",
      texte:
        `${reussis} demande${reussis > 1 ? "s" : ""} envoyée${reussis > 1 ? "s" : ""}.` +
        (echecs.length ? ` ${echecs.slice(0, 3).join(" · ")}` : ""),
    });
  }

  /* --------------------------- Ajout / édition --------------------------- */

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const valeurs = {
      prenom: String(form.get("prenom") ?? "").trim(),
      nom: String(form.get("nom") ?? "").trim(),
      email: String(form.get("email") ?? "").trim().toLowerCase() || null,
      telephone: String(form.get("telephone") ?? "").trim() || null,
      rendez_vous: form.get("rendez_vous")
        ? new Date(String(form.get("rendez_vous"))).toISOString()
        : null,
    };

    if (valeurs.email && !emailValide(valeurs.email)) {
      setNotification({ type: "erreur", texte: "L’adresse e-mail n’est pas valide." });
      return;
    }
    if (!valeurs.email && !valeurs.telephone) {
      setNotification({ type: "erreur", texte: "Indiquez au moins un e-mail ou un téléphone." });
      return;
    }

    setEnregistrement(true);
    const { error } = modal.client
      ? await supabase
          .from("clients")
          .update(valeurs)
          .eq("id", modal.client.id)
          .eq("entreprise_id", entreprise.id)
      : await supabase
          .from("clients")
          .insert({ ...valeurs, statut: "Nouveau", entreprise_id: entreprise.id });
    setEnregistrement(false);

    if (error) {
      setNotification({ type: "erreur", texte: "Enregistrement impossible. Réessayez." });
      return;
    }
    setModal({ ouvert: false, client: null });
    setNotification({ type: "succes", texte: modal.client ? "Client modifié." : "Client ajouté." });
    await charger();
  }

  async function supprimer(client: Client) {
    const nom = `${client.prenom ?? ""} ${client.nom ?? ""}`.trim() || "ce client";
    if (!window.confirm(`Supprimer définitivement ${nom} ?`)) return;

    const { error } = await supabase
      .from("clients")
      .delete()
      .eq("id", client.id)
      .eq("entreprise_id", entreprise.id);

    if (error) {
      setNotification({ type: "erreur", texte: "Suppression impossible." });
      return;
    }
    setClients((liste) => liste.filter((c) => c.id !== client.id));
  }

  /* ------------------------------ Import CSV ------------------------------ */

  function importer(event: ChangeEvent<HTMLInputElement>) {
    const fichier = event.target.files?.[0];
    event.target.value = "";
    if (!fichier) return;

    if (fichier.size > 5 * 1024 * 1024) {
      setNotification({ type: "erreur", texte: "Fichier trop volumineux (5 Mo maximum)." });
      return;
    }

    setImport(true);
    setNotification(null);

    Papa.parse<Record<string, string>>(fichier, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.replace(/^﻿/, "").trim(),
      complete: async (resultat) => {
        try {
          const entetes = resultat.meta.fields ?? [];
          const { valides, ignorees, colonnesTrouvees } = convertirLignes(resultat.data, entetes);

          if (!colonnesTrouvees.includes("email") && !colonnesTrouvees.includes("telephone")) {
            setNotification({
              type: "erreur",
              texte:
                "Colonnes non reconnues. Le fichier doit contenir au moins « prenom », « nom » et « email » (téléchargez le modèle).",
            });
            return;
          }

          // Index des clients existants (par e-mail puis téléphone)
          const parEmail = new Map<string, number>();
          const parTel = new Map<string, number>();
          for (const c of clients) {
            if (c.email) parEmail.set(c.email.toLowerCase(), c.id);
            const t = normaliserTelephone(c.telephone);
            if (t) parTel.set(t, c.id);
          }

          const aCreer: typeof valides = [];
          const aMettreAJour: { id: number; ligne: (typeof valides)[number] }[] = [];
          const vus = new Set<string>();

          for (const ligne of valides) {
            const cle = ligne.email ?? normaliserTelephone(ligne.telephone);
            if (vus.has(cle)) continue; // doublon dans le fichier
            vus.add(cle);

            const existant =
              (ligne.email && parEmail.get(ligne.email)) ||
              parTel.get(normaliserTelephone(ligne.telephone));

            if (existant) aMettreAJour.push({ id: existant, ligne });
            else aCreer.push(ligne);
          }

          let erreurs = 0;
          for (let i = 0; i < aCreer.length; i += 500) {
            const lot = aCreer.slice(i, i + 500).map((l) => ({
              ...l,
              statut: "Nouveau",
              entreprise_id: entreprise.id,
            }));
            const { error } = await supabase.from("clients").insert(lot);
            if (error) erreurs += lot.length;
          }

          for (const { id, ligne } of aMettreAJour) {
            const maj: Record<string, string> = {};
            if (ligne.prenom) maj.prenom = ligne.prenom;
            if (ligne.nom) maj.nom = ligne.nom;
            if (ligne.email) maj.email = ligne.email;
            if (ligne.telephone) maj.telephone = ligne.telephone;
            if (ligne.rendez_vous) maj.rendez_vous = ligne.rendez_vous;
            const { error } = await supabase
              .from("clients")
              .update(maj)
              .eq("id", id)
              .eq("entreprise_id", entreprise.id);
            if (error) erreurs += 1;
          }

          await charger();
          const morceaux = [
            `${aCreer.length - Math.min(erreurs, aCreer.length)} ajouté(s)`,
            `${aMettreAJour.length} mis à jour`,
          ];
          if (ignorees) morceaux.push(`${ignorees} ligne(s) ignorée(s) (nom ou contact manquant)`);
          if (erreurs) morceaux.push(`${erreurs} erreur(s)`);
          setNotification({
            type: erreurs ? "info" : "succes",
            texte: `Import terminé : ${morceaux.join(", ")}.`,
          });
        } finally {
          setImport(false);
        }
      },
      error: () => {
        setImport(false);
        setNotification({ type: "erreur", texte: "Lecture du fichier impossible." });
      },
    });
  }

  function telechargerModele() {
    const blob = new Blob(["﻿" + MODELE_CSV], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modele-clients-tayvia.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ------------------------------- Affichage ------------------------------- */

  const filtres: [Filtre, string][] = [
    ["tous", `Tous (${clients.length})`],
    ["a_solliciter", `À solliciter (${compteurs.a_solliciter})`],
    ["rdv_a_venir", `RDV à venir (${compteurs.rdv_a_venir})`],
    ["envoye", `Envoyés (${compteurs.envoye})`],
    ["sans_email", `Sans e-mail (${compteurs.sans_email})`],
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">Clients</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Vos clients</h1>
          <p className="mt-2 max-w-xl text-slate-600">
            Importez l’export de votre logiciel de réservation, puis envoyez les demandes en un clic.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setModal({ ouvert: true, client: null })}
            className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold hover:border-violet-300"
          >
            + Ajouter
          </button>
          <label
            className={`cursor-pointer rounded-full border border-violet-300 bg-white px-5 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-50 ${
              import_ ? "pointer-events-none opacity-50" : ""
            }`}
          >
            {import_ ? "Import…" : "Importer un CSV"}
            <input type="file" accept=".csv,text/csv" onChange={importer} className="hidden" />
          </label>
          <button
            onClick={envoyerATous}
            disabled={!actif || compteurs.a_solliciter === 0 || Boolean(envoiGroupe)}
            title={!actif ? "Abonnement inactif" : undefined}
            className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 disabled:opacity-40 disabled:shadow-none"
          >
            {envoiGroupe
              ? `Envoi ${envoiGroupe.fait}/${envoiGroupe.total}…`
              : `Envoyer aux ${compteurs.a_solliciter} à solliciter`}
          </button>
        </div>
      </div>

      <button
        onClick={telechargerModele}
        className="mt-3 text-sm font-semibold text-violet-700 underline"
      >
        Télécharger le modèle CSV
      </button>

      {notification && (
        <div
          role="status"
          className={`mt-5 flex items-start justify-between gap-4 rounded-2xl px-5 py-4 text-sm font-medium ${
            notification.type === "succes"
              ? "bg-emerald-50 text-emerald-800"
              : notification.type === "erreur"
                ? "bg-red-50 text-red-700"
                : "bg-amber-50 text-amber-900"
          }`}
        >
          <span>{notification.texte}</span>
          <button onClick={() => setNotification(null)} aria-label="Fermer" className="font-bold">
            ×
          </button>
        </div>
      )}

      <section className="mt-6 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-2 overflow-x-auto">
            {filtres.map(([valeur, libelle]) => (
              <button
                key={valeur}
                onClick={() => setFiltre(valeur)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                  filtre === valeur ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {libelle}
              </button>
            ))}
          </div>
          <input
            type="search"
            placeholder="Rechercher un nom, e-mail, téléphone…"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="w-full rounded-full border border-slate-200 px-4 py-2 text-sm outline-none focus:border-violet-500 lg:w-72"
          />
        </div>

        {chargement ? (
          <p className="p-8 text-slate-500">Chargement…</p>
        ) : visibles.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            {clients.length === 0
              ? "Aucun client pour l’instant. Importez votre premier fichier CSV."
              : "Aucun client ne correspond."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-[#faf9ff] text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Client</th>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-5 py-3 font-semibold">Rendez-vous</th>
                  <th className="px-5 py-3 font-semibold">Statut</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((c) => {
                  const libelle = LIBELLE_STATUT_CLIENT[c.statut];
                  const envoyable =
                    actif && (c.statut === "a_solliciter" || c.statut === "rdv_a_venir");
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold">
                        {[c.prenom, c.nom].filter(Boolean).join(" ") || "—"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <div>{c.email || "—"}</div>
                        {c.telephone && <div className="text-xs text-slate-400">{c.telephone}</div>}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {c.rendez_vous
                          ? new Date(c.rendez_vous).toLocaleString("fr-FR", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })
                          : "—"}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${libelle.classe}`}>
                          {libelle.texte}
                        </span>
                        {c.avis_envoye_at && (
                          <div className="mt-1 text-xs text-slate-400">
                            le {new Date(c.avis_envoye_at).toLocaleDateString("fr-FR")}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => envoyer(c)}
                            disabled={!envoyable || envoiEnCours !== null || Boolean(envoiGroupe)}
                            className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-30"
                          >
                            {envoiEnCours === c.id ? "Envoi…" : "Demander un avis"}
                          </button>
                          <button
                            onClick={() => setModal({ ouvert: true, client: c })}
                            aria-label="Modifier"
                            className="rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => supprimer(c)}
                            aria-label="Supprimer"
                            className="rounded-lg bg-red-50 px-3 py-1.5 text-red-600 hover:bg-red-100"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal.ouvert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111127]/55 px-5 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setModal({ ouvert: false, client: null })}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-white p-7 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="text-2xl font-bold">
                {modal.client ? "Modifier le client" : "Ajouter un client"}
              </h2>
              <button
                type="button"
                onClick={() => setModal({ ouvert: false, client: null })}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-500 hover:bg-slate-200"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <form key={modal.client?.id ?? "nouveau"} onSubmit={enregistrer} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Prénom
                  <input
                    name="prenom"
                    required
                    defaultValue={modal.client?.prenom ?? ""}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-violet-500"
                  />
                </label>
                <label className="text-sm font-semibold">
                  Nom
                  <input
                    name="nom"
                    defaultValue={modal.client?.nom ?? ""}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-violet-500"
                  />
                </label>
              </div>
              <label className="block text-sm font-semibold">
                E-mail
                <input
                  name="email"
                  type="email"
                  defaultValue={modal.client?.email ?? ""}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-violet-500"
                />
              </label>
              <label className="block text-sm font-semibold">
                Téléphone
                <input
                  name="telephone"
                  type="tel"
                  defaultValue={modal.client?.telephone ?? ""}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-violet-500"
                />
              </label>
              <label className="block text-sm font-semibold">
                Date et heure du rendez-vous
                <input
                  name="rendez_vous"
                  type="datetime-local"
                  defaultValue={versChampDate(modal.client?.rendez_vous ?? null)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-violet-500"
                />
              </label>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModal({ ouvert: false, client: null })}
                  className="rounded-full border border-slate-200 px-5 py-3 font-semibold text-slate-600"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={enregistrement}
                  className="rounded-full bg-violet-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
                >
                  {enregistrement ? "Enregistrement…" : modal.client ? "Enregistrer" : "Ajouter"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
