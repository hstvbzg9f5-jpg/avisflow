import { NextResponse } from "next/server";
import { chargerDemande } from "@/lib/demande-publique";
import { erreur, supabaseAdmin } from "@/lib/serveur";

// Désinscription : le client ne recevra plus de demandes de ce salon
export async function POST(req: Request) {
  let corps: { d?: unknown };
  try {
    corps = await req.json();
  } catch {
    return erreur("Requête invalide.", 400);
  }

  const demande = await chargerDemande(corps.d);
  if (!demande) return erreur("Ce lien n'est plus valide.", 404);

  if (demande.client_id) {
    const { error } = await supabaseAdmin()
      .from("clients")
      .update({ desabonne: true })
      .eq("id", demande.client_id)
      .eq("entreprise_id", demande.entreprise_id);
    if (error) {
      console.error("Désinscription :", error);
      return erreur("Impossible de traiter la demande. Réessayez.", 500);
    }
  }

  return NextResponse.json({ success: true, salon: demande.salon });
}
