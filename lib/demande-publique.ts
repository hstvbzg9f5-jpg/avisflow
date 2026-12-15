import { estUuid, supabaseAdmin } from "./serveur";

export type DemandePublique = {
  id: string;
  entreprise_id: string | number;
  client_id: string | number | null;
  ouvert_at: string | null;
  clic_google_at: string | null;
  salon: string;
  lienGoogle: string | null;
  prenom: string | null;
};

/** Charge une demande d'avis à partir de son identifiant public (UUID). */
export async function chargerDemande(id: unknown): Promise<DemandePublique | null> {
  if (!estUuid(id)) return null;
  const admin = supabaseAdmin();

  const { data: demande } = await admin
    .from("demandes_avis")
    .select("id, entreprise_id, client_id, ouvert_at, clic_google_at")
    .eq("id", id)
    .maybeSingle();
  if (!demande) return null;

  const [{ data: entreprise }, { data: client }] = await Promise.all([
    admin
      .from("entreprises")
      .select("nom, lien_google_avis")
      .eq("id", demande.entreprise_id)
      .maybeSingle(),
    demande.client_id
      ? admin.from("clients").select("prenom").eq("id", demande.client_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    ...demande,
    salon: entreprise?.nom?.trim() || "le salon",
    lienGoogle: entreprise?.lien_google_avis ?? null,
    prenom: (client as { prenom?: string } | null)?.prenom ?? null,
  };
}
