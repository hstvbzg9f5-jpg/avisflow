# Tayvia (avisflow)

SaaS pour les salons de beauté : demandes d'avis Google par e-mail, retours privés, abonnements Stripe.

Stack : Next.js 16 (App Router) · Supabase (Auth + Postgres) · Stripe · Resend · Vercel.

## Mise en ligne de cette version — dans cet ordre

### 1. Base de données (Supabase)
Supabase > **SQL Editor** > New query > coller tout le fichier
`supabase/migrations/001_securite_et_historique.sql` > **Run**.

Le script est rejouable sans risque. Il :
- crée la table `demandes_avis` (historique de chaque envoi : quota, ouvertures, clics Google, retours) ;
- rattache les retours privés à leur salon ;
- crée automatiquement l'entreprise de chaque nouvel inscrit ;
- active la sécurité RLS : chaque salon ne voit que ses données, et personne ne peut s'attribuer un abonnement depuis le navigateur.

Si le script s'arrête sur `entreprises_user_id_unique`, c'est qu'un même compte a deux lignes dans `entreprises` : supprimer le doublon puis relancer.

### 2. Supabase Auth
Authentication > **URL Configuration** :
- Site URL : `https://avisflow-pi.vercel.app`
- Redirect URLs : ajouter `https://avisflow-pi.vercel.app/**` et `http://localhost:3000/**`

### 3. Variables d'environnement (Vercel)
Voir `.env.example`. Nouvelles variables : `EMAIL_FROM_ADDRESS` (et facultatif `EMAIL_REPLY_TO`).

### 4. Stripe
- Webhook `https://avisflow-pi.vercel.app/api/webhooks/stripe` avec les événements :
  `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
- Settings > Billing > **Customer portal** : l'activer (changement de formule entre les 3 prix, mise à jour de carte, résiliation, factures).

### 5. Resend
Ajouter et vérifier le domaine d'envoi (DNS), puis mettre l'adresse dans `EMAIL_FROM_ADDRESS`.
Tant que ce n'est pas fait, les e-mails ne partent que vers l'adresse du compte Resend.

### 6. Déployer
```bash
npm run build   # vérifier en local
git add -A && git commit -m "Sécurité, historique des envois, espace salon complet"
git push        # Vercel déploie automatiquement
```

## Parcours

| Page | Rôle |
|---|---|
| `/` | Page d'accueil et tarifs |
| `/inscription` | Création de compte / connexion (`?plan=pro` enchaîne sur le paiement) |
| `/mot-de-passe` | Mot de passe oublié / changement |
| `/dashboard` | Statistiques réelles, quota, prise en main |
| `/clients` | Import CSV, ajout, envoi unitaire ou groupé |
| `/retours` | Retours privés à traiter |
| `/parametres` | Nom du salon, lien Google, abonnement |
| `/avis?d=…` `/retour-prive?d=…` `/desabonnement?d=…` | Pages vues par les clients du salon (lien unique et non devinable) |

## Règles produit
- Starter 29 € : 50 demandes / mois · Pro 49 € : 500 · Premium 79 € : illimité (`lib/plans.ts`).
- Essai 7 jours sans carte, une seule fois par salon.
- Quota compté sur `demandes_avis` (chaque envoi, y compris un renvoi au même client), mois civil heure de Paris.
- Pas de nouvel envoi au même client avant 7 jours ; jamais aux clients désinscrits.
