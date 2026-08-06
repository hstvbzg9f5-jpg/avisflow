import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
 const { prenom, clientId } = await req.json();
const lienAvis = `https://www.google.com`;
console.log("Lien envoyé :", lienAvis);
console.log("HTML :", `
  <h2>Bonjour ${prenom},</h2>
  <p>Merci pour votre visite.</p>
  <p>Pourriez-vous nous laisser un avis Google ?</p>
  <p><a href="${lienAvis}">Laisser un avis</a></p>
`);

  const { data, error } = await resend.emails.send({
    from: "AvisFlow <onboarding@resend.dev>",

    // Mets ici l’adresse utilisée pour créer ton compte Resend
    to: "2taybarber@gmail.com",

    subject: "Merci pour votre visite ⭐",
    html: `
      <h2>Bonjour ${prenom},</h2>
      <p>Merci pour votre visite.</p>
      <p>Pourriez-vous nous laisser un avis Google ?</p>
      <p><a href="${lienAvis}">Laisser un avis</a></p>
    `,
  });

  if (error) {
    console.error("Erreur Resend :", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message,
      },
      { status: 400 }
    );
  }

  console.log("E-mail envoyé :", data);

  return NextResponse.json({
    success: true,
    id: data?.id,
  });
}