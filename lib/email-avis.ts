import { echapper } from "./serveur";

export function sujetEmailAvis(salon: string) {
  return `Merci pour votre visite chez ${salon}`;
}

export function emailAvisHtml(options: {
  salon: string;
  prenom?: string | null;
  lienAvis: string;
  lienRetourPrive: string;
  lienDesabonnement: string;
}) {
  const salon = echapper(options.salon);
  const prenom = options.prenom ? echapper(options.prenom.trim()) : "";
  const lienAvis = echapper(options.lienAvis);
  const lienRetour = echapper(options.lienRetourPrive);
  const lienDesabo = echapper(options.lienDesabonnement);

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Merci pour votre visite</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F4EF;font-family:Arial,Helvetica,sans-serif;color:#172033;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F1F4EF;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border-radius:24px;overflow:hidden;">
<tr><td align="center" style="padding:38px 32px 18px;font-size:24px;font-weight:800;color:#111827;">${salon}</td></tr>
<tr><td style="padding:10px 34px 34px;">
<h1 style="margin:0 0 18px;font-size:28px;line-height:1.25;text-align:center;color:#111827;">Merci pour votre visite${prenom ? `, ${prenom}` : ""}&nbsp;!</h1>
<p style="margin:0 0 16px;font-size:16px;line-height:1.7;text-align:center;color:#586174;">Nous espérons que vous avez apprécié votre passage chez <strong>${salon}</strong>.</p>
<p style="margin:0 0 26px;font-size:16px;line-height:1.7;text-align:center;color:#586174;">Votre avis nous aide à progresser et permet à d’autres clients de nous faire confiance. Cela ne prend que quelques secondes.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center">
<a href="${lienAvis}" style="display:inline-block;width:84%;padding:17px 20px;background-color:#1F5C46;border-radius:14px;color:#ffffff;font-size:17px;font-weight:700;text-align:center;text-decoration:none;">Donner mon avis</a>
</td></tr></table>
<div style="margin:30px 0 20px;border-top:1px solid #e5e7eb;"></div>
<p style="margin:0 0 14px;font-size:15px;line-height:1.6;text-align:center;color:#6b7280;">Quelque chose ne vous a pas plu ? Dites-le-nous directement.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center">
<a href="${lienRetour}" style="display:inline-block;width:84%;padding:15px 20px;background-color:#ffffff;border:1px solid #d1d5db;border-radius:14px;color:#374151;font-size:15px;font-weight:700;text-align:center;text-decoration:none;">Envoyer un message privé au salon</a>
</td></tr></table>
<p style="margin:30px 0 0;font-size:15px;line-height:1.7;text-align:center;color:#586174;">Merci pour votre confiance,<br /><strong>L’équipe ${salon}</strong></p>
</td></tr>
<tr><td align="center" style="padding:18px 20px;background-color:#fafafa;border-top:1px solid #eeeeee;font-size:11px;line-height:1.6;color:#9ca3af;">
Vous recevez ce message suite à votre rendez-vous chez ${salon}.<br />
<a href="${lienDesabo}" style="color:#9ca3af;text-decoration:underline;">Ne plus recevoir ces messages</a> · Envoyé avec Tayvia
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function emailAvisTexte(options: {
  salon: string;
  prenom?: string | null;
  lienAvis: string;
  lienRetourPrive: string;
  lienDesabonnement: string;
}) {
  return [
    `Merci pour votre visite${options.prenom ? `, ${options.prenom.trim()}` : ""} !`,
    "",
    `Nous espérons que vous avez apprécié votre passage chez ${options.salon}.`,
    "Votre avis nous aide beaucoup :",
    options.lienAvis,
    "",
    "Un souci ? Écrivez-nous en privé :",
    options.lienRetourPrive,
    "",
    `L'équipe ${options.salon}`,
    "",
    `Ne plus recevoir ces messages : ${options.lienDesabonnement}`,
  ].join("\n");
}
