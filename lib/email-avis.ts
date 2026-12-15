import { echapper } from "./serveur";

type OptionsEmail = {
  salon: string;
  prenom?: string | null;
  rendezVous?: string | null;
  lienGoogle: string;
  lienRetourPrive: string;
  lienDesabonnement: string;
};

function dateVisite(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  // Pas de date si le rendez-vous est vieux de plus de 30 jours ou dans le futur
  const ecart = Date.now() - d.getTime();
  if (ecart < 0 || ecart > 30 * 24 * 3600 * 1000) return null;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
}

export function sujetEmailAvis(salon: string, prenom?: string | null) {
  const p = prenom?.trim();
  return p ? `${p}, comment s’est passée votre visite chez ${salon} ?` : `Comment s’est passée votre visite chez ${salon} ?`;
}

export function emailAvisHtml(o: OptionsEmail) {
  const salon = echapper(o.salon);
  const initiale = echapper((o.salon.trim()[0] || "T").toUpperCase());
  const prenom = o.prenom ? echapper(o.prenom.trim()) : "";
  const date = dateVisite(o.rendezVous);
  const google = echapper(o.lienGoogle);
  const retour = echapper(o.lienRetourPrive);
  const desabo = echapper(o.lienDesabonnement);

  const etoile = `<a href="${google}" style="text-decoration:none;color:#E9B949;font-size:40px;line-height:44px;padding:0 3px;">&#9733;</a>`;

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<title>Votre avis compte pour ${salon}</title>
</head>
<body style="margin:0;padding:0;background-color:#EEF2EC;-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Votre avis compte pour ${salon} : 30 secondes suffisent.&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EEF2EC;">
<tr><td align="center" style="padding:32px 12px;">

<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border-radius:28px;overflow:hidden;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#1E2622;">

<!-- En-tête du salon -->
<tr><td align="center" style="background-color:#36403B;padding:36px 28px 32px;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
    <td align="center" width="64" height="64" style="width:64px;height:64px;border-radius:32px;background-color:#8FC4A6;color:#1E2622;font-size:28px;font-weight:700;line-height:64px;">${initiale}</td>
  </tr></table>
  <p style="margin:16px 0 0;font-size:22px;line-height:28px;font-weight:700;color:#FBFBF8;letter-spacing:-0.3px;">${salon}</p>
  <p style="margin:6px 0 0;font-size:14px;line-height:20px;color:#C3CBC5;">Merci pour votre confiance</p>
</td></tr>

<!-- Message principal -->
<tr><td align="center" style="padding:40px 36px 8px;">
  ${date ? `<p style="margin:0 0 12px;font-size:12px;line-height:16px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#1F5C46;">Votre rendez-vous du ${echapper(date)}</p>` : ""}
  <h1 style="margin:0;font-size:30px;line-height:36px;font-weight:700;letter-spacing:-0.6px;color:#1E2622;">Comment s’est passée votre visite${prenom ? `, ${prenom}` : ""}&nbsp;?</h1>
  <p style="margin:16px 0 0;font-size:16px;line-height:25px;color:#4A524C;">Votre avis aide toute l’équipe à progresser et permet à d’autres clientes de nous découvrir.</p>
</td></tr>

<!-- Étoiles -->
<tr><td align="center" style="padding:24px 24px 4px;">
  ${etoile}${etoile}${etoile}${etoile}${etoile}
</td></tr>
<tr><td align="center" style="padding:0 24px 24px;">
  <p style="margin:0;font-size:13px;line-height:18px;color:#6B736D;">Touchez les étoiles pour donner votre avis</p>
</td></tr>

<!-- Bouton principal -->
<tr><td align="center" style="padding:0 36px;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
    <td align="center" style="border-radius:999px;background-color:#1F5C46;">
      <a href="${google}" style="display:block;padding:18px 24px;font-size:17px;line-height:22px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px;">Laisser mon avis sur Google</a>
    </td>
  </tr></table>
  <p style="margin:12px 0 0;font-size:13px;line-height:18px;color:#6B736D;">30 secondes · aucun compte à créer</p>
</td></tr>

<!-- Retour privé -->
<tr><td style="padding:32px 28px 8px;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F1F4EF;border-radius:20px;">
    <tr><td align="center" style="padding:26px 24px;">
      <p style="margin:0;font-size:16px;line-height:22px;font-weight:700;color:#1E2622;">Quelque chose ne vous a pas plu&nbsp;?</p>
      <p style="margin:8px 0 18px;font-size:14px;line-height:21px;color:#4A524C;">Dites-le directement à l’équipe. Votre message reste privé et ne sera pas publié.</p>
      <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
        <td align="center" style="border-radius:999px;border:1px solid #A3C6B0;background-color:#FFFFFF;">
          <a href="${retour}" style="display:block;padding:12px 24px;font-size:14px;line-height:18px;font-weight:700;color:#1F5C46;text-decoration:none;">Écrire au salon en privé</a>
        </td>
      </tr></table>
    </td></tr>
  </table>
</td></tr>

<!-- Signature -->
<tr><td align="center" style="padding:28px 36px 40px;">
  <p style="margin:0;font-size:15px;line-height:23px;color:#4A524C;">À très bientôt,<br /><strong style="color:#1E2622;">L’équipe ${salon}</strong></p>
</td></tr>

</table>

<!-- Pied de page -->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<tr><td align="center" style="padding:20px 24px 8px;font-size:12px;line-height:18px;color:#6B736D;">
  Vous recevez ce message suite à votre rendez-vous chez ${salon}.<br />
  <a href="${desabo}" style="color:#6B736D;text-decoration:underline;">Ne plus recevoir ces messages</a> · Envoyé avec Tayvia
</td></tr>
</table>

</td></tr>
</table>
</body>
</html>`;
}

export function emailAvisTexte(o: OptionsEmail) {
  const date = dateVisite(o.rendezVous);
  return [
    `Comment s’est passée votre visite${o.prenom ? `, ${o.prenom.trim()}` : ""} ?`,
    "",
    date ? `Merci pour votre rendez-vous du ${date} chez ${o.salon}.` : `Merci pour votre visite chez ${o.salon}.`,
    "Votre avis aide toute l’équipe et ne prend que 30 secondes :",
    o.lienGoogle,
    "",
    "Quelque chose ne vous a pas plu ? Écrivez-nous en privé :",
    o.lienRetourPrive,
    "",
    `À très bientôt,`,
    `L’équipe ${o.salon}`,
    "",
    `Ne plus recevoir ces messages : ${o.lienDesabonnement}`,
  ].join("\n");
}
