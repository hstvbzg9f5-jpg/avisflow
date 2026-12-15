import { NextResponse } from "next/server";
import { chargerDemande } from "@/lib/demande-publique";
import { erreur, supabaseAdmin } from "@/lib/serveur";

export const dynamic = "force-dynamic";

// Infos affichées sur la page publique /avis (aucune donnée personnelle sensible)
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("d");
  const demande = await chargerDemande(id);
  if (!demande) return erreur("Ce lien n'est plus valide.", 404);

  if (!demande.ouvert_at) {
    await supabaseAdmin()
      .from("demandes_avis")
      .update({ ouvert_at: new Date().toISOString() })
      .eq("id", demande.id);
  }

  return NextResponse.json({
    success: true,
    salon: demande.salon,
    prenom: demande.prenom,
    lienGoogleDisponible: Boolean(demande.lienGoogle),
  });
}
