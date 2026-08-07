import { NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Signature Stripe manquante" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (error) {
    console.error("Erreur webhook Stripe :", error);

    return NextResponse.json(
      { error: "Signature webhook invalide" },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed":
      console.log("Checkout terminé");
      break;

    case "customer.subscription.created":
      console.log("Abonnement créé");
      break;

    case "customer.subscription.updated":
      console.log("Abonnement mis à jour");
      break;

    case "customer.subscription.deleted":
      console.log("Abonnement supprimé");
      break;

    case "invoice.paid":
      console.log("Facture payée");
      break;

    case "invoice.payment_failed":
      console.log("Paiement échoué");
      break;
  }

  return NextResponse.json({ received: true });
}