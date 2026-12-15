// Outils réservés au serveur (routes API). Ne jamais importer dans un composant "use client".
import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import type { Plan } from "./plans";

let _admin: SupabaseClient | null = null;
let _stripe: Stripe | null = null;

function variable(nom: string): string {
  const valeur = process.env[nom];
  if (!valeur) throw new Error(`Variable d'environnement manquante : ${nom}`);
  return valeur;
}

/** Client Supabase avec la clé service (contourne la RLS) — à utiliser avec des filtres explicites. */
export function supabaseAdmin(): SupabaseClient {
  if (!_admin) {
    _admin = createClient(
      variable("NEXT_PUBLIC_SUPABASE_URL"),
      variable("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return _admin;
}

export function stripe(): Stripe {
  if (!_stripe) _stripe = new Stripe(variable("STRIPE_SECRET_KEY"));
  return _stripe;
}

export function urlSite(): string {
  const brut =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  return brut.replace(/\/+$/, "");
}

export function prixStripe(): Record<Plan, string> {
  return {
    starter: variable("STRIPE_STARTER_PRICE_ID"),
    pro: variable("STRIPE_PRO_PRICE_ID"),
    premium: variable("STRIPE_PREMIUM_PRICE_ID"),
  };
}

export function planDepuisPrix(priceId: string | undefined | null): Plan | null {
  if (!priceId) return null;
  const prix = prixStripe();
  const trouve = (Object.keys(prix) as Plan[]).find((p) => prix[p] === priceId);
  return trouve ?? null;
}

export function erreur(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export type Entreprise = {
  id: number | string;
  user_id: string;
  nom: string | null;
  lien_google_avis: string | null;
  plan: string | null;
  subscription_status: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  trial_end: string | null;
};

/**
 * Identifie l'utilisateur à partir du jeton "Authorization: Bearer ..." et renvoie son entreprise.
 * Renvoie une réponse d'erreur prête à être retournée si quelque chose ne va pas.
 */
export async function entrepriseConnectee(
  req: Request
): Promise<
  | { ok: true; entreprise: Entreprise; email: string; userId: string }
  | { ok: false; reponse: NextResponse }
> {
  const entete = req.headers.get("authorization") ?? "";
  const jeton = entete.startsWith("Bearer ") ? entete.slice(7).trim() : "";

  if (!jeton) {
    return { ok: false, reponse: erreur("Vous devez être connecté.", 401) };
  }

  const admin = supabaseAdmin();
  const {
    data: { user },
    error,
  } = await admin.auth.getUser(jeton);

  if (error || !user) {
    return {
      ok: false,
      reponse: erreur("Session expirée. Reconnectez-vous.", 401),
    };
  }

  let { data: entreprise } = await admin
    .from("entreprises")
    .select(
      "id, user_id, nom, lien_google_avis, plan, subscription_status, stripe_customer_id, stripe_subscription_id, trial_end"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  // Filet de sécurité si le trigger SQL n'a pas créé l'entreprise
  if (!entreprise) {
    const { data: creee, error: erreurCreation } = await admin
      .from("entreprises")
      .insert({ user_id: user.id, nom: user.user_metadata?.nom_salon ?? null })
      .select(
        "id, user_id, nom, lien_google_avis, plan, subscription_status, stripe_customer_id, stripe_subscription_id, trial_end"
      )
      .single();

    if (erreurCreation || !creee) {
      console.error("Création entreprise impossible :", erreurCreation);
      return {
        ok: false,
        reponse: erreur("Impossible de retrouver votre salon.", 500),
      };
    }
    entreprise = creee;
  }

  return {
    ok: true,
    entreprise: entreprise as Entreprise,
    email: user.email ?? "",
    userId: user.id,
  };
}

/** Échappe le texte inséré dans un e-mail HTML. */
export function echapper(texte: string): string {
  return texte
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function estUuid(valeur: unknown): valeur is string {
  return typeof valeur === "string" && UUID.test(valeur);
}
