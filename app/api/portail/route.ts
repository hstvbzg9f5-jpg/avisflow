import { NextResponse } from "next/server";
import { entrepriseConnectee, erreur, stripe, urlSite } from "@/lib/serveur";

// Ouvre le portail client Stripe : changer de formule, carte bancaire, factures, résiliation.
export async function POST(req: Request) {
  const auth = await entrepriseConnectee(req);
  if (!auth.ok) return auth.reponse;

  const customerId = auth.entreprise.stripe_customer_id;
  if (!customerId) {
    return erreur("Aucun abonnement à gérer pour le moment.", 400);
  }

  try {
    const session = await stripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: `${urlSite()}/parametres`,
      locale: "fr",
    });
    return NextResponse.json({ success: true, url: session.url });
  } catch (e) {
    console.error("Erreur portail Stripe :", e);
    return erreur(
      "Impossible d'ouvrir la gestion de l'abonnement. Vérifiez que le portail client est activé dans Stripe.",
      500
    );
  }
}
