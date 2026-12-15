"use client";

import { supabase } from "@/supabase/client";

/** Appelle une route API protégée en envoyant le jeton de session. */
export async function appelApi<T = Record<string, unknown>>(
  chemin: string,
  corps?: unknown
): Promise<{ ok: boolean; status: number; data: T & { message?: string } }> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return {
      ok: false,
      status: 401,
      data: { message: "Session expirée. Reconnectez-vous." } as T & { message?: string },
    };
  }

  try {
    const reponse = await fetch(chemin, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(corps ?? {}),
    });
    const texte = await reponse.text();
    let data = {} as T & { message?: string };
    try {
      data = texte ? JSON.parse(texte) : data;
    } catch {
      data = { message: "Réponse inattendue du serveur." } as T & { message?: string };
    }
    return { ok: reponse.ok, status: reponse.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { message: "Connexion impossible. Vérifiez votre réseau." } as T & {
        message?: string;
      },
    };
  }
}

/** Ouvre Stripe (paiement ou portail) et redirige. Renvoie un message d'erreur sinon. */
export async function ouvrirStripe(
  chemin: "/api/checkout" | "/api/portail",
  corps?: unknown
): Promise<string | null> {
  const { ok, data } = await appelApi<{ url?: string }>(chemin, corps);
  if (ok && data.url) {
    window.location.href = data.url;
    return null;
  }
  return data.message || "Une erreur est survenue.";
}
