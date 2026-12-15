import { NextResponse } from "next/server";
import { entrepriseConnectee, erreur, supabaseAdmin } from "@/lib/serveur";

// Marque un retour privé comme traité (ou à traiter), uniquement pour le salon connecté.
export async function POST(req: Request) {
  const auth = await entrepriseConnectee(req);
  if (!auth.ok) return auth.reponse;

  let corps: { retourId?: unknown; traite?: unknown };
  try {
    corps = await req.json();
  } catch {
    return erreur("Requête invalide.", 400);
  }

  const { retourId, traite } = corps;
  if ((typeof retourId !== "number" && typeof retourId !== "string") || typeof traite !== "boolean") {
    return erreur("Requête invalide.", 400);
  }

  const { data, error } = await supabaseAdmin()
    .from("retours_prives")
    .update({ traite })
    .eq("id", retourId)
    .eq("entreprise_id", auth.entreprise.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Mise à jour retour privé :", error);
    return erreur("Impossible de mettre à jour ce retour.", 500);
  }
  if (!data) return erreur("Retour introuvable.", 404);

  return NextResponse.json({ success: true });
}
