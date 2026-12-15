import { NextResponse } from "next/server";
import {
  entrepriseConnectee,
  erreur,
  prixStripe,
  stripe,
  urlSite,
} from "@/lib/serveur";
import { JOURS_ESSAI, abonnementActif, estPlan } from "@/lib/plans";

export async function POST(req: Request) {
  const auth = await entrepriseConnectee(req);
  if (!auth.ok) return auth.reponse;
  const { entreprise, email, userId } = auth;

  let plan: unknown;
  try {
    ({ plan } = await req.json());
  } catch {
    return erreur("Requête invalide.", 400);
  }
  if (!estPlan(plan)) return erreur("Formule invalide.", 400);

  // Déjà abonné : on passe par le portail pour changer de formule (évite les doubles abonnements)
  if (abonnementActif(entreprise.subscription_status, entreprise.trial_end) && entreprise.stripe_subscription_id) {
    return erreur(
      "Vous avez déjà un abonnement. Utilisez « Gérer mon abonnement » pour changer de formule.",
      409
    );
  }

  try {
    const site = urlSite();
    // L'essai gratuit n'est offert qu'une fois par salon
    const dejaEssaye = Boolean(entreprise.stripe_subscription_id || entreprise.trial_end);

    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: prixStripe()[plan], quantity: 1 }],
      client_reference_id: String(entreprise.id),
      ...(entreprise.stripe_customer_id
        ? { customer: entreprise.stripe_customer_id }
        : { customer_email: email }),
      metadata: { plan, entreprise_id: String(entreprise.id), user_id: userId },
      subscription_data: {
        ...(dejaEssaye
          ? {}
          : {
              trial_period_days: JOURS_ESSAI,
              // Sans carte : si aucun moyen de paiement n'est ajouté avant la fin de l'essai, l'abonnement s'arrête
              trial_settings: { end_behavior: { missing_payment_method: "cancel" as const } },
            }),
        metadata: { plan, entreprise_id: String(entreprise.id), user_id: userId },
      },
      // Essai sans carte bancaire (la carte est demandée seulement si l'essai est déjà utilisé)
      payment_method_collection: dejaEssaye ? "always" : "if_required",
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      locale: "fr",
      success_url: `${site}/dashboard?abonnement=ok`,
      cancel_url: `${site}/parametres?abonnement=annule`,
    });

    return NextResponse.json({ success: true, url: session.url });
  } catch (e) {
    console.error("Erreur Stripe Checkout :", e);
    return erreur("Impossible d'ouvrir le paiement. Réessayez.", 500);
  }
}
