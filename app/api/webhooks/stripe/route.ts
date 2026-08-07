import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function findUserIdByEmail(email: string) {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (error) {
    console.error("Erreur recherche utilisateur :", error);
    return null;
  }

  const user = data.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  return user?.id ?? null;
}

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

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        const email =
          session.customer_details?.email ||
          session.customer_email;

        if (!email) {
          console.error("Aucun email trouvé dans le Checkout");
          break;
        }

        const userId = await findUserIdByEmail(email);

        if (!userId) {
          console.error("Utilisateur Supabase introuvable :", email);
          break;
        }

        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;

        if (!subscriptionId) {
          console.error("Aucun abonnement Stripe trouvé");
          break;
        }

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        const customerId =
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer.id;

        const plan =
          session.metadata?.plan ||
          subscription.metadata?.plan ||
          null;

        const trialEnd = subscription.trial_end
          ? new Date(subscription.trial_end * 1000).toISOString()
          : null;

        const { error } = await supabaseAdmin
          .from("entreprises")
          .update({
            plan,
            subscription_status: subscription.status,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscription.id,
            trial_end: trialEnd,
          })
          .eq("user_id", userId);

        if (error) {
          console.error("Erreur mise à jour entreprise :", error);
          throw error;
        }

        console.log("Entreprise mise à jour :", {
          userId,
          plan,
          status: subscription.status,
        });

        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;

        const trialEnd = subscription.trial_end
          ? new Date(subscription.trial_end * 1000).toISOString()
          : null;

        const { error } = await supabaseAdmin
          .from("entreprises")
          .update({
            subscription_status: subscription.status,
            plan: subscription.metadata?.plan || undefined,
            trial_end: trialEnd,
          })
          .eq("stripe_subscription_id", subscription.id);

        if (error) throw error;

        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;

        const { error } = await supabaseAdmin
          .from("entreprises")
          .update({
            subscription_status: "canceled",
          })
          .eq("stripe_subscription_id", subscription.id);

        if (error) throw error;

        break;
      }

      case "invoice.paid":
        console.log("Facture payée");
        break;

      case "invoice.payment_failed":
        console.log("Paiement échoué");
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Erreur traitement webhook :", error);

    return NextResponse.json(
      { error: "Erreur traitement webhook" },
      { status: 500 }
    );
  }
}