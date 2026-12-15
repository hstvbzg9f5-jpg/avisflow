import { NextResponse } from "next/server";
import { chargerDemande } from "@/lib/demande-publique";
import { erreur, supabaseAdmin } from "@/lib/serveur";

const LONGUEUR_MAX = 2000;
const MAX_RETOURS_PAR_DEMANDE = 3;

export async function POST(req: Request) {
  let corps: { d?: unknown; message?: unknown };
  try {
    corps = await req.json();
  } catch {
    return erreur("Requête invalide.", 400);
  }

  const message = typeof corps.message === "string" ? corps.message.trim() : "";
  if (message.length < 3) return erreur("Votre message est trop court.", 400);
  if (message.length > LONGUEUR_MAX) {
    return erreur(`Votre message dépasse ${LONGUEUR_MAX} caractères.`, 400);
  }

  const demande = await chargerDemande(corps.d);
  if (!demande) return erreur("Ce lien n'est plus valide.", 404);

  const admin = supabaseAdmin();

  // Anti-abus : nombre de messages limité par lien
  const { count } = await admin
    .from("retours_prives")
    .select("id", { count: "exact", head: true })
    .eq("demande_id", demande.id);
  if ((count ?? 0) >= MAX_RETOURS_PAR_DEMANDE) {
    return erreur("Vous avez déjà envoyé plusieurs messages. Merci !", 429);
  }

  const maintenant = new Date().toISOString();
  const { error } = await admin.from("retours_prives").insert({
    entreprise_id: demande.entreprise_id,
    client_id: demande.client_id,
    demande_id: demande.id,
    message,
    traite: false,
  });

  if (error) {
    console.error("Insertion retour privé :", error);
    return erreur("Impossible d'envoyer votre message. Réessayez.", 500);
  }

  await admin
    .from("demandes_avis")
    .update({ retour_prive_at: maintenant, ouvert_at: demande.ouvert_at ?? maintenant })
    .eq("id", demande.id);

  return NextResponse.json({ success: true });
}
