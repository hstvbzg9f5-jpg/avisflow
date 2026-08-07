import { NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const prices = {
  starter: process.env.STRIPE_STARTER_PRICE_ID!,
  pro: process.env.STRIPE_PRO_PRICE_ID!,
  premium: process.env.STRIPE_PREMIUM_PRICE_ID!,
};

export async function POST(req: Request) {
  try {
    const { plan } = await req.json();

    if (!plan || !prices[plan as keyof typeof prices]) {
      return NextResponse.json(
        { error: "Formule invalide." },
        { status: 400 }
      );
    }

    const priceId = prices[plan as keyof typeof prices];

   const session = await stripe.checkout.sessions.create({
  mode: "subscription",

  line_items: [
    {
      price: priceId,
      quantity: 1,
    },
  ],

  metadata: {
    plan: plan,
  },

  subscription_data: {
    trial_period_days: 7,
    metadata: {
      plan: plan,
    },
  },

  success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?success=true`,
  cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/#tarifs`,
});
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Erreur Stripe :", error);

    return NextResponse.json(
      { error: "Impossible de créer la session Stripe." },
      { status: 500 }
    );
  }
}