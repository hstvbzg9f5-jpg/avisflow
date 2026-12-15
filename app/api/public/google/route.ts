import { NextResponse } from "next/server";
import { chargerDemande } from "@/lib/demande-publique";
import { supabaseAdmin, urlSite } from "@/lib/serveur";

export const dynamic = "force-dynamic";

// Enregistre le clic puis redirige vers la page d'avis Google du salon
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("d");
  const demande = await chargerDemande(id);

  if (!demande || !demande.lienGoogle) {
    return NextResponse.redirect(`${urlSite()}/avis?d=${encodeURIComponent(id ?? "")}`);
  }

  let destination: URL;
  try {
    destination = new URL(demande.lienGoogle);
    if (destination.protocol !== "https:" && destination.protocol !== "http:") throw new Error();
  } catch {
    return NextResponse.redirect(`${urlSite()}/avis?d=${demande.id}`);
  }

  if (!demande.clic_google_at) {
    const maintenant = new Date().toISOString();
    await supabaseAdmin()
      .from("demandes_avis")
      .update({ clic_google_at: maintenant, ouvert_at: demande.ouvert_at ?? maintenant })
      .eq("id", demande.id);
  }

  return NextResponse.redirect(destination.toString(), 302);
}
