/** Traduit les messages d'erreur de Supabase Auth en français. */
export function traduireErreurAuth(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou mot de passe incorrect.";
  if (m.includes("email not confirmed"))
    return "Confirmez d’abord votre adresse en cliquant sur le lien reçu par e-mail.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Un compte existe déjà avec cet e-mail. Connectez-vous.";
  if (m.includes("password should be at least") || m.includes("weak password"))
    return "Mot de passe trop faible : 8 caractères minimum.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Trop de tentatives. Patientez quelques minutes.";
  if (m.includes("same password")) return "Choisissez un mot de passe différent de l’ancien.";
  if (m.includes("invalid email") || m.includes("unable to validate email"))
    return "Adresse e-mail invalide.";
  return "Une erreur est survenue. Réessayez.";
}
