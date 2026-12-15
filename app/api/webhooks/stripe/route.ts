import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { planDepuisPrix, stripe, supabaseAdmin } from "@/lib/serveur";
import { estPlan } from "@/lib/plans";

// Événements à cocher dans Stripe > Webhooks :
// checkout.session.completed, customer.subscription.created,
// customer.subscription.updated, customer.subscription.deleted

async function synchroniser(
  subscription: Stripe.Subscription,
  entrepriseIdForce?: string | null
) {
  const admin = supabaseAdmin();
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  // 1. Retrouver l'entreprise
  let entrepriseId: string | number | null =
    entrepriseIdForce || subscription.metadata?.entreprise_id || null;

  if (!entrepriseId) {
    const { data } = await admin
      .from("entreprises")
      .select("id")
      .or(
        `stripe_subscription_id.eq.${subscription.id},stripe_customer_id.eq.${customerId}`
      )
      .limit(1)
      .maybeSingle();
    entrepriseId = data?.id ?? null;
  }

  if (!entrepriseId) {
    console.error("Webhook : entreprise introuvable pour l'abonnement", subscription.id);
    return;
  }

  const { data: entreprise } = await admin
    .from("entreprises")
    .select("id, stripe_subscription_id, subscription_status")
    .eq("id", entrepriseId)
    .maybeSingle();

  if (!entreprise) {
    console.error("Webhook : entreprise inexistante", entrepriseId);
    return;
  }

  // 2. Ne pas laisser un ancien abonnement écraser le nouveau
  const autreAbonnementActif =
    entreprise.stripe_subscription_id &&
    entreprise.stripe_subscription_id !== subscription.id &&
    (entreprise.subscription_status === "active" ||
      entreprise.subscription_status === "trialing");

  if (autreAbonnementActif) {
    console.warn("Webhook : événement ignoré (ancien abonnement)", subscription.id);
    return;
  }

  // 3. Formule : d'après le prix réellement payé (fiable même après un changement dans le portail)
  const priceId = subscription.items?.data?.[0]?.price?.id;
  const planMeta = subscription.metadata?.plan;
  const plan = planDepuisPrix(priceId) ?? (estPlan(planMeta) ? planMeta : null);

  const { error } = await admin
    .from("entreprises")
    .update({
      ...(plan ? { plan } : {}),
      subscription_status: subscription.status,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      trial_end: subscription.trial_end
        ? new Date(subscription.trial_end * 1000).toISOString()
        : null,
    })
    .eq("id", entreprise.id);

  if (error) throw error;
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");

  if (!secret || !signature) {
    return NextResponse.json({ error: "Signature manquante" }, { status: 400 });
  }

  const body = await req.text();
  let event: Stripe.Event;

  try {
    event = stripe().webhooks.constructEvent(body, signature, secret);
  } catch (e) {
    console.error("Signature webhook invalide :", e);
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription" || !session.subscription) break;

        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription.id;
        const subscription = await stripe().subscriptions.retrieve(subscriptionId);

        await synchroniser(
          subscription,
          session.client_reference_id || session.metadata?.entreprise_id || null
        );
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await synchroniser(event.data.object as Stripe.Subscription);
        break;
      }

      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("Erreur traitement webhook :", e);
    // 500 => Stripe réessaiera automatiquement
    return NextResponse.json({ error: "Erreur traitement" }, { status: 500 });
  }
}
