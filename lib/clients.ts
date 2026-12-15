export type Client = {
  id: number;
  prenom: string | null;
  nom: string | null;
  email: string | null;
  telephone: string | null;
  rendez_vous: string | null;
  avis_envoye_at: string | null;
  desabonne: boolean | null;
};

export type StatutClient =
  | "a_solliciter"
  | "rdv_a_venir"
  | "envoye"
  | "sans_email"
  | "desabonne";

export const LIBELLE_STATUT_CLIENT: Record<StatutClient, { texte: string; classe: string }> = {
  a_solliciter: { texte: "À solliciter", classe: "bg-violet-100 text-violet-800" },
  rdv_a_venir: { texte: "RDV à venir", classe: "bg-sky-100 text-sky-800" },
  envoye: { texte: "Envoyé", classe: "bg-emerald-100 text-emerald-800" },
  sans_email: { texte: "Pas d’e-mail", classe: "bg-slate-100 text-slate-600" },
  desabonne: { texte: "Désinscrit", classe: "bg-red-100 text-red-700" },
};

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValide(email: string | null | undefined) {
  return Boolean(email && EMAIL_VALIDE.test(email.trim()));
}

export function statutClient(client: Client, maintenant = Date.now()): StatutClient {
  if (client.desabonne) return "desabonne";
  if (!emailValide(client.email)) return "sans_email";

  const rdv = client.rendez_vous ? new Date(client.rendez_vous).getTime() : null;
  const envoi = client.avis_envoye_at ? new Date(client.avis_envoye_at).getTime() : null;

  // Déjà sollicité, et pas de nouveau rendez-vous depuis
  if (envoi && (rdv === null || rdv <= envoi)) return "envoye";
  // Le rendez-vous n'a pas encore eu lieu
  if (rdv !== null && rdv > maintenant) return "rdv_a_venir";
  return "a_solliciter";
}

/* ---------------------------- Import CSV ---------------------------- */

function normaliserEntete(entete: string) {
  return entete
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const SYNONYMES: Record<string, string[]> = {
  prenom: ["prenom", "firstname", "first", "givenname"],
  nom: ["nom", "lastname", "last", "nomdefamille", "surname", "familyname"],
  complet: ["client", "nomcomplet", "fullname", "name", "nomprenom", "prenomnom", "clientname"],
  email: ["email", "mail", "adresseemail", "adressemail", "courriel", "emailclient", "emailaddress"],
  telephone: ["telephone", "tel", "phone", "mobile", "portable", "numero", "numerodetelephone", "phonenumber", "telephonemobile"],
  date: ["daterendezvous", "rendezvous", "daterdv", "rdv", "date", "datedurendezvous", "appointment", "appointmentdate", "debut", "start", "datetime"],
  heure: ["heure", "heurerdv", "heuredurendezvous", "time", "starttime"],
};

function trouverColonne(entetes: string[], cle: keyof typeof SYNONYMES) {
  const normalises = entetes.map(normaliserEntete);
  for (const synonyme of SYNONYMES[cle]) {
    const index = normalises.indexOf(synonyme);
    if (index >= 0) return entetes[index];
  }
  return null;
}

/** Comprend 2026-12-05, 2026-12-05T14:30, 05/12/2026, 05/12/2026 14:30, 5-12-26 14h30… */
export function lireDate(brut: string | undefined, heureBrute?: string): string | null {
  if (!brut) return null;
  const texte = `${brut.trim()} ${heureBrute?.trim() ?? ""}`.trim();
  if (!texte) return null;

  let annee: number, mois: number, jour: number;
  let heures = 0,
    minutes = 0;

  const iso = texte.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2})[:h](\d{2}))?/);
  const fr = texte.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:[\s,]+(?:à\s*)?(\d{1,2})[:h](\d{2})?)?/i);

  if (iso) {
    [annee, mois, jour] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    if (iso[4]) [heures, minutes] = [Number(iso[4]), Number(iso[5])];
  } else if (fr) {
    jour = Number(fr[1]);
    mois = Number(fr[2]);
    annee = Number(fr[3]);
    if (annee < 100) annee += 2000;
    if (fr[4]) [heures, minutes] = [Number(fr[4]), Number(fr[5] ?? 0)];
  } else {
    return null;
  }

  const date = new Date(annee, mois - 1, jour, heures, minutes);
  if (
    Number.isNaN(date.getTime()) ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return null;
  }
  return date.toISOString();
}

export function normaliserTelephone(tel: string | null | undefined) {
  if (!tel) return "";
  let chiffres = tel.replace(/[^\d+]/g, "");
  if (chiffres.startsWith("0033")) chiffres = `+33${chiffres.slice(4)}`;
  if (/^0\d{9}$/.test(chiffres)) chiffres = `+33${chiffres.slice(1)}`;
  return chiffres;
}

export type LigneImport = {
  prenom: string;
  nom: string;
  email: string | null;
  telephone: string | null;
  rendez_vous: string | null;
};

export function convertirLignes(
  lignes: Record<string, string>[],
  entetes: string[]
): { valides: LigneImport[]; ignorees: number; colonnesTrouvees: string[] } {
  const col = {
    prenom: trouverColonne(entetes, "prenom"),
    nom: trouverColonne(entetes, "nom"),
    complet: trouverColonne(entetes, "complet"),
    email: trouverColonne(entetes, "email"),
    telephone: trouverColonne(entetes, "telephone"),
    date: trouverColonne(entetes, "date"),
    heure: trouverColonne(entetes, "heure"),
  };

  const valides: LigneImport[] = [];
  let ignorees = 0;

  for (const ligne of lignes) {
    const lire = (c: string | null) => (c ? (ligne[c] ?? "").toString().trim() : "");

    let prenom = lire(col.prenom);
    let nom = lire(col.nom);
    if (!prenom && !nom && col.complet) {
      const [premier, ...reste] = lire(col.complet).split(/\s+/);
      prenom = premier ?? "";
      nom = reste.join(" ");
    }

    const emailBrut = lire(col.email).toLowerCase();
    const email = emailValide(emailBrut) ? emailBrut : null;
    const telephone = lire(col.telephone) || null;

    if ((!prenom && !nom) || (!email && !telephone)) {
      ignorees += 1;
      continue;
    }

    valides.push({
      prenom,
      nom,
      email,
      telephone,
      rendez_vous: lireDate(lire(col.date), col.heure ? lire(col.heure) : undefined),
    });
  }

  return {
    valides,
    ignorees,
    colonnesTrouvees: Object.entries(col)
      .filter(([, v]) => v)
      .map(([k]) => k),
  };
}

export const MODELE_CSV =
  "prenom;nom;email;telephone;dateRendezVous\n" +
  "Marie;Dupont;marie.dupont@exemple.fr;0612345678;05/12/2026 14:30\n";
