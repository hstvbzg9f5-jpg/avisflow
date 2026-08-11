import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";

const resend = new Resend(process.env.RESEND_API_KEY);
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      {
        success: false,
        message: "Utilisateur non authentifié.",
      },
      { status: 401 }
    );
  }

  const accessToken = authHeader.replace("Bearer ", "");

  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (authError || !user) {
    return NextResponse.json(
      {
        success: false,
        message: "Session utilisateur invalide.",
      },
      { status: 401 }
    );
  }

  const { data: entreprise, error: entrepriseError } = await supabaseAdmin
    .from("entreprises")
   .select("id, plan, subscription_status")
    .eq("user_id", user.id)
    .single();

  if (entrepriseError || !entreprise) {
    return NextResponse.json(
      {
        success: false,
        message: "Entreprise introuvable.",
      },
      { status: 404 }
    );
  }

  if (
    entreprise.subscription_status !== "trialing" &&
    entreprise.subscription_status !== "active"
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Votre abonnement n'est pas actif.",
      },
      { status: 403 }
    );
  }

  const limites: Record<string, number | null> = {
    starter: 50,
    pro: 500,
    premium: null,
  };

  const limite = limites[entreprise.plan ?? ""];

  if (limite === undefined) {
    return NextResponse.json(
      {
        success: false,
        message: "Formule d'abonnement invalide.",
      },
      { status: 403 }
    );
  }

  const debutMois = new Date();
  debutMois.setDate(1);
  debutMois.setHours(0, 0, 0, 0);

  if (limite !== null) {
    const { count, error: countError } = await supabaseAdmin
      .from("clients")
      .select("*", { count: "exact", head: true })
     .eq("entreprise_id", entreprise.id)
     .gte("avis_envoye_at", debutMois.toISOString());

    if (countError) {
      console.error("Erreur comptage demandes :", countError);

      return NextResponse.json(
        {
          success: false,
          message: "Impossible de vérifier votre quota.",
        },
        { status: 500 }
      );
    }

    if ((count ?? 0) >= limite) {
      return NextResponse.json(
        {
          success: false,
          message: `Limite mensuelle atteinte (${limite} demandes).`,
        },
        { status: 403 }
      );
    }
  }

  const { prenom, clientId, email, nomSalon } = await req.json();

  if (!email || !clientId) {
    return NextResponse.json(
      {
        success: false,
        message: "L’adresse e-mail et l’identifiant du client sont obligatoires.",
      },
      { status: 400 }
    );
  }

  const salon = nomSalon || "Votre salon";

  const lienAvis = `https://avisflow-pi.vercel.app/avis?id=${clientId}`;
  const lienRetourPrive = `https://avisflow-pi.vercel.app/retour-prive?id=${clientId}`;
  

  const { data, error } = await resend.emails.send({
    from: `${salon} via Tayvia <onboarding@resend.dev>`,
    to: email,
    subject: `Merci pour votre visite chez ${salon} ⭐`,
    html: `
      <!doctype html>
      <html lang="fr">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Merci pour votre visite</title>
        </head>

        <body
          style="
            margin: 0;
            padding: 0;
            background-color: #f5f3ff;
            font-family: Arial, Helvetica, sans-serif;
            color: #172033;
          "
        >
          <table
            role="presentation"
            width="100%"
            cellspacing="0"
            cellpadding="0"
            border="0"
            style="background-color: #f5f3ff; padding: 32px 12px;"
          >
            <tr>
              <td align="center">
                <table
                  role="presentation"
                  width="100%"
                  cellspacing="0"
                  cellpadding="0"
                  border="0"
                  style="
                    max-width: 600px;
                    background-color: #ffffff;
                    border-radius: 24px;
                    overflow: hidden;
                    box-shadow: 0 12px 35px rgba(15, 23, 42, 0.08);
                  "
                >
                  <tr>
                    <td
                      align="center"
                      style="
                        padding: 38px 32px 18px;
                        font-size: 25px;
                        font-weight: 800;
                        color: #111827;
                      "
                    >
                      ${salon}
                    </td>
                  </tr>

                  <tr>
                    <td style="padding: 10px 38px 38px;">
                      <h1
                        style="
                          margin: 0 0 18px;
                          font-size: 32px;
                          line-height: 1.2;
                          text-align: center;
                          color: #111827;
                        "
                      >
                        Merci pour votre visite${prenom ? `, ${prenom}` : ""} 👋
                      </h1>

                      <p
                        style="
                          margin: 0 0 16px;
                          font-size: 17px;
                          line-height: 1.7;
                          text-align: center;
                          color: #586174;
                        "
                      >
                        Nous espérons que vous avez apprécié votre passage chez
                        <strong>${salon}</strong>.
                      </p>

                      <p
                        style="
                          margin: 0 0 28px;
                          font-size: 17px;
                          line-height: 1.7;
                          text-align: center;
                          color: #586174;
                        "
                      >
                        Votre avis aide notre équipe à progresser et permet à
                        d’autres clients de nous faire confiance.
                      </p>

                      <div
                        style="
                          margin-bottom: 22px;
                          text-align: center;
                          font-size: 27px;
                          letter-spacing: 4px;
                        "
                      >
                        ⭐⭐⭐⭐⭐
                      </div>

                      <table
                        role="presentation"
                        width="100%"
                        cellspacing="0"
                        cellpadding="0"
                        border="0"
                      >
                        <tr>
                          <td align="center">
                            <a
                              href="${lienAvis}"
                              style="
                                display: inline-block;
                                width: 84%;
                                padding: 17px 20px;
                                background-color: #6d28d9;
                                border-radius: 14px;
                                color: #ffffff;
                                font-size: 17px;
                                font-weight: 700;
                                text-align: center;
                                text-decoration: none;
                              "
                            >
                              Laisser un avis
                            </a>
                          </td>
                        </tr>
                      </table>

                      <div
                        style="
                          margin: 32px 0 22px;
                          border-top: 1px solid #e5e7eb;
                        "
                      ></div>

                      <p
                        style="
                          margin: 0 0 14px;
                          font-size: 15px;
                          line-height: 1.6;
                          text-align: center;
                          color: #6b7280;
                        "
                      >
                        Une remarque ou quelque chose à nous signaler ?
                      </p>

                      <table
                        role="presentation"
                        width="100%"
                        cellspacing="0"
                        cellpadding="0"
                        border="0"
                      >
                        <tr>
                          <td align="center">
                            <a
                              href="${lienRetourPrive}"
                              style="
                                display: inline-block;
                                width: 84%;
                                padding: 15px 20px;
                                background-color: #ffffff;
                                border: 1px solid #d1d5db;
                                border-radius: 14px;
                                color: #374151;
                                font-size: 15px;
                                font-weight: 700;
                                text-align: center;
                                text-decoration: none;
                              "
                            >
                              Envoyer un retour privé
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p
                        style="
                          margin: 32px 0 0;
                          font-size: 16px;
                          line-height: 1.7;
                          text-align: center;
                          color: #586174;
                        "
                      >
                        Merci pour votre confiance.<br />
                        <strong>L’équipe ${salon}</strong>
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td
                      align="center"
                      style="
                        padding: 20px;
                        background-color: #fafafa;
                        border-top: 1px solid #eeeeee;
                        font-size: 11px;
                        color: #9ca3af;
                      "
                    >
                      Message envoyé automatiquement · Propulsé par Tayvia
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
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
  const { error: updateError } = await supabaseAdmin
  .from("clients")
  .update({
    avis_envoye_at: new Date().toISOString(),
  })
  .eq("id", clientId);

if (updateError) {
  console.error("Erreur mise à jour avis_envoye_at :", updateError);
}

  return NextResponse.json({
    success: true,
    id: data?.id,
  });
}