import { NextResponse } from "next/server";
import { Resend } from "resend";
import {
  entrepriseConnectee,
  erreur,
  supabaseAdmin,
  urlSite,
} from "@/lib/serveur";
import { PLANS, abonnementActif, debutMoisParis, estPlan } from "@/lib/plans";
import { emailAvisHtml, emailAvisTexte, sujetEmailAvis } from "@/lib/email-avis";

// Délai minimum entre deux demandes au même client (évite les doublons et le spam)
const DELAI_ENTRE_DEUX_DEMANDES_JOURS = 7;

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const auth = await entrepriseConnectee(req);
  if (!auth.ok) return auth.reponse;
  const { entreprise } = auth;
  const admin = supabaseAdmin();

  // 1. Abonnement
  if (!abonnementActif(entreprise.subscription_status, entreprise.trial_end)) {
    return erreur(
      "Votre abonnement n'est pas actif. Choisissez une formule dans Paramètres.",
      402
    );
  }
  if (!estPlan(entreprise.plan)) {
    return erreur("Formule d'abonnement inconnue. Contactez le support.", 403);
  }

  // 2. Configuration du salon
  if (!entreprise.lien_google_avis) {
    return erreur(
      "Ajoutez d'abord votre lien d'avis Google dans Paramètres.",
      400
    );
  }

  // 3. Client : on le relit en base, filtré sur l'entreprise (on ne fait pas confiance au navigateur)
  let corps: { clientId?: unknown };
  try {
    corps = await req.json();
  } catch {
    return erreur("Requête invalide.", 400);
  }
  const clientId = corps.clientId;
  if (typeof clientId !== "number" && typeof clientId !== "string") {
    return erreur("Client manquant.", 400);
  }

  const { data: client } = await admin
    .from("clients")
    .select("id, prenom, email, desabonne, rendez_vous")
    .eq("id", clientId)
    .eq("entreprise_id", entreprise.id)
    .maybeSingle();

  if (!client) return erreur("Client introuvable.", 404);

  const email = (client.email ?? "").trim().toLowerCase();
  if (!EMAIL_VALIDE.test(email)) {
    return erreur("Ce client n'a pas d'adresse e-mail valide.", 400);
  }
  if (client.desabonne) {
    return erreur(
      "Ce client a demandé à ne plus recevoir de messages.",
      400
    );
  }

  // 4. Pas de double envoi au même client
  const depuis = new Date(
    Date.now() - DELAI_ENTRE_DEUX_DEMANDES_JOURS * 24 * 3600 * 1000
  ).toISOString();
  const { count: recents } = await admin
    .from("demandes_avis")
    .select("id", { count: "exact", head: true })
    .eq("entreprise_id", entreprise.id)
    .eq("client_id", client.id)
    .gte("envoye_at", depuis);

  if ((recents ?? 0) > 0) {
    return erreur(
      `Une demande a déjà été envoyée à ce client il y a moins de ${DELAI_ENTRE_DEUX_DEMANDES_JOURS} jours.`,
      409
    );
  }

  // 5. Quota mensuel (chaque envoi = une ligne dans demandes_avis)
  const quota = PLANS[entreprise.plan].quota;
  if (quota !== null) {
    const { count, error: erreurComptage } = await admin
      .from("demandes_avis")
      .select("id", { count: "exact", head: true })
      .eq("entreprise_id", entreprise.id)
      .gte("envoye_at", debutMoisParis());

    if (erreurComptage) {
      console.error("Comptage quota :", erreurComptage);
      return erreur("Impossible de vérifier votre quota.", 500);
    }
    if ((count ?? 0) >= quota) {
      return erreur(
        `Quota du mois atteint (${quota} demandes). Passez à la formule supérieure dans Paramètres.`,
        403
      );
    }
  }

  // 6. On réserve la demande AVANT l'envoi (l'identifiant sert de lien sécurisé)
  const { data: demande, error: erreurDemande } = await admin
    .from("demandes_avis")
    .insert({ entreprise_id: entreprise.id, client_id: client.id, email })
    .select("id")
    .single();

  if (erreurDemande || !demande) {
    console.error("Création demande :", erreurDemande);
    return erreur("Impossible de préparer l'envoi.", 500);
  }

  const site = urlSite();
  const salon = entreprise.nom?.trim() || "Votre salon";
  const liens = {
    lienGoogle: `${site}/api/public/google?d=${demande.id}`,
    lienRetourPrive: `${site}/retour-prive?d=${demande.id}`,
    lienDesabonnement: `${site}/desabonnement?d=${demande.id}`,
  };

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    await admin.from("demandes_avis").delete().eq("id", demande.id);
    return erreur("Service e-mail non configuré.", 500);
  }

  const expediteur =
    process.env.EMAIL_FROM_ADDRESS || "onboarding@resend.dev";
  const nomExpediteur = salon.replace(/["<>\r\n]/g, "").slice(0, 60);

  const { data: envoi, error: erreurEnvoi } = await new Resend(apiKey).emails.send({
    from: `${nomExpediteur} via Tayvia <${expediteur}>`,
    to: email,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    subject: sujetEmailAvis(salon, client.prenom),
    html: emailAvisHtml({ salon, prenom: client.prenom, rendezVous: client.rendez_vous, ...liens }),
    text: emailAvisTexte({ salon, prenom: client.prenom, rendezVous: client.rendez_vous, ...liens }),
    headers: {
      "List-Unsubscribe": `<${liens.lienDesabonnement}>`,
    },
  });

  if (erreurEnvoi) {
    // L'envoi a échoué : on libère le quota
    await admin.from("demandes_avis").delete().eq("id", demande.id);
    console.error("Resend :", erreurEnvoi);
    return erreur(
      `L'e-mail n'a pas pu être envoyé : ${erreurEnvoi.message}`,
      502
    );
  }

  const maintenant = new Date().toISOString();
  await Promise.all([
    admin
      .from("demandes_avis")
      .update({ resend_id: envoi?.id ?? null })
      .eq("id", demande.id),
    admin
      .from("clients")
      .update({ statut: "Envoyé", avis_envoye_at: maintenant })
      .eq("id", client.id)
      .eq("entreprise_id", entreprise.id),
  ]);

  return NextResponse.json({ success: true, message: "Demande envoyée." });
}
