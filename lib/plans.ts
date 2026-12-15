// Règles produit Tayvia — partagées entre le serveur et l'interface.

export type Plan = "starter" | "pro" | "premium";

export const PLANS: Record<
  Plan,
  { nom: string; prix: number; quota: number | null; description: string }
> = {
  starter: {
    nom: "Starter",
    prix: 29,
    quota: 50,
    description: "Pour démarrer et tester la collecte d'avis.",
  },
  pro: {
    nom: "Pro",
    prix: 49,
    quota: 500,
    description: "Pour les salons qui reçoivent du monde chaque jour.",
  },
  premium: {
    nom: "Premium",
    prix: 79,
    quota: null,
    description: "Demandes illimitées pour les salons à fort volume.",
  },
};

export const JOURS_ESSAI = 7;

export function estPlan(valeur: unknown): valeur is Plan {
  return valeur === "starter" || valeur === "pro" || valeur === "premium";
}

/** Un essai dont la date de fin est passée compte comme terminé, même si Stripe n'a pas encore prévenu. */
export function essaiExpire(statut: string | null | undefined, finEssai?: string | null) {
  return statut === "trialing" && Boolean(finEssai) && new Date(finEssai as string).getTime() < Date.now();
}

export function abonnementActif(statut: string | null | undefined, finEssai?: string | null) {
  if (statut === "active") return true;
  return statut === "trialing" && !essaiExpire(statut, finEssai);
}

export const LIBELLES_STATUT: Record<string, string> = {
  trialing: "Essai gratuit",
  active: "Actif",
  past_due: "Paiement en retard",
  unpaid: "Impayé",
  canceled: "Résilié",
  incomplete: "Paiement incomplet",
  incomplete_expired: "Paiement expiré",
  paused: "En pause",
};

/** Début du mois en cours, heure de Paris, au format ISO (UTC). */
export function debutMoisParis(maintenant = new Date()): string {
  const parties = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(maintenant);
  const annee = Number(parties.find((p) => p.type === "year")?.value);
  const mois = Number(parties.find((p) => p.type === "month")?.value);

  // Minuit le 1er du mois à Paris = 1er du mois 00:00 UTC moins le décalage de Paris ce jour-là
  const minuitUtc = Date.UTC(annee, mois - 1, 1, 0, 0, 0);
  const heureParis = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date(minuitUtc))
  );
  return new Date(minuitUtc - heureParis * 3600 * 1000).toISOString();
}
