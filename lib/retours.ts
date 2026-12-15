"use client";

import { supabase } from "@/supabase/client";

export type RetourPrive = {
  id: number;
  message: string;
  created_at: string;
  traite: boolean;
  client_id: number | null;
  client: { prenom: string | null; nom: string | null; email: string | null; telephone: string | null } | null;
};

/** Charge les retours privés du salon avec le nom du client (sans dépendre d'une clé étrangère). */
export async function chargerRetours(
  entrepriseId: number | string,
  options: { traite?: boolean; limite?: number } = {}
): Promise<{ retours: RetourPrive[]; total: number; erreur: string | null }> {
  let requete = supabase
    .from("retours_prives")
    .select("id, message, created_at, traite, client_id", { count: "exact" })
    .eq("entreprise_id", entrepriseId)
    .order("created_at", { ascending: false })
    .limit(options.limite ?? 200);

  if (options.traite !== undefined) requete = requete.eq("traite", options.traite);

  const { data, count, error } = await requete;
  if (error) return { retours: [], total: 0, erreur: error.message };

  const ids = [...new Set((data ?? []).map((r) => r.client_id).filter((id) => id != null))];
  const clients = new Map<number, RetourPrive["client"]>();

  if (ids.length) {
    const { data: lignes } = await supabase
      .from("clients")
      .select("id, prenom, nom, email, telephone")
      .in("id", ids);
    for (const c of lignes ?? []) clients.set(c.id, c);
  }

  return {
    retours: (data ?? []).map((r) => ({
      ...r,
      traite: Boolean(r.traite),
      client: r.client_id != null ? clients.get(r.client_id) ?? null : null,
    })),
    total: count ?? 0,
    erreur: null,
  };
}
