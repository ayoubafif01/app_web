# Alerte Prix 📉

Site web d'alertes de baisse de prix Amazon.fr. L'utilisateur colle le lien d'un produit, choisit son prix cible et
reçoit un e-mail quand le prix passe en dessous. Le site gagne de l'argent de deux façons :

- **commissions Amazon** : chaque lien vers Amazon contient ton identifiant Partenaires ;
- **abonnement Premium** (3 €/mois ou 25 €/an via Stripe) : 100 alertes au lieu de 3, vérification toutes les heures.

## Comment ça marche

| Partie | Outil | Où dans le code |
| --- | --- | --- |
| Site web | Next.js sur Vercel | `src/app/` |
| Comptes (connexion par lien e-mail) et base de données | Supabase | `src/lib/supabase/`, `supabase/migrations/` |
| Prix Amazon | Creators API officielle d'Amazon | `src/lib/amazon/creators-api.ts` |
| Vérification des prix toutes les heures | GitHub Actions | `.github/workflows/check-prices.yml` → `src/lib/alerts/check-prices.ts` |
| E-mails d'alerte | Resend | `src/lib/email.ts` |
| Paiement Premium | Stripe | `src/app/api/stripe/` |
| Tests, build et déploiement | GitHub Actions + Vercel | `.github/workflows/` |

Les produits suivis par au moins un compte Premium sont vérifiés toutes les heures, les autres toutes les 12 heures.
Une alerte n'est renvoyée que si le prix baisse encore, ou au bout d'une semaine. Chaque e-mail contient un lien pour
désactiver l'alerte.

## Mise en ligne, étape par étape

Compte environ 1 heure. Tout est gratuit au départ, sauf le nom de domaine (environ 10 € par an).

### 1. Les comptes à créer

1. **Nom de domaine** (par exemple chez OVH, Gandi ou Cloudflare) : il faut un domaine pour envoyer des e-mails.
2. **Vercel** : <https://vercel.com/signup>, connecte-toi avec GitHub.
3. **Supabase** : <https://supabase.com>, crée un projet dans la région « Paris » ou « Frankfurt ».
4. **Amazon Partenaires** : <https://partenaires.amazon.fr>. Amazon valide définitivement ton compte après tes
   premières ventes, et l'accès à la Creators API n'est ouvert qu'aux comptes qui ont déjà généré des ventes. Tant que
   tu n'as pas l'accès, partage tes liens partenaires (groupes de bons plans, réseaux sociaux) pour faire ces
   premières ventes.
5. **Resend** : <https://resend.com>, pour envoyer les e-mails.
6. **Stripe** (plus tard, pour le Premium) : <https://dashboard.stripe.com/register>.

### 2. Supabase (base de données et connexion)

1. Dans Supabase, ouvre **SQL Editor**, colle le contenu de `supabase/migrations/20261215000000_init.sql` et clique
   sur **Run**.
2. **Authentication > URL Configuration** : mets l'adresse de ton site dans **Site URL** (par exemple
   `https://alerteprix.fr`) et ajoute `https://alerteprix.fr/auth/callback` dans **Redirect URLs**.
3. **Authentication > Emails > SMTP Settings** : branche Resend (hôte `smtp.resend.com`, port `465`, utilisateur
   `resend`, mot de passe = ta clé Resend). Sans cela, Supabase n'envoie les liens de connexion qu'à quelques
   adresses et avec une limite très basse.
4. Note les clés de **Project Settings > API Keys** : l'URL du projet, la clé « publishable » et la clé « secret ».

### 3. Resend (e-mails)

1. **Domains > Add Domain**, ajoute ton domaine et copie les enregistrements DNS demandés chez ton fournisseur de
   domaine.
2. **API Keys > Create API Key** et note la clé.

### 4. Amazon Creators API

Dans ton espace Partenaires : **Outils > Creators API > Create Application**, puis ajoute des identifiants. Note le
**Credential ID**, le **Secret** et la **Version**, ainsi que ton identifiant partenaire (le « tag », par exemple
`monsite-21`).

### 5. Vercel (hébergement)

1. **Add New > Project**, importe le dépôt `app_web`.
2. Dans **Settings > Environment Variables**, ajoute toutes les variables de `.env.example` avec tes valeurs.
   Pour `CRON_SECRET`, invente un long mot de passe aléatoire.
3. Récupère trois valeurs pour GitHub Actions :
   - `VERCEL_TOKEN` : **Account Settings > Tokens > Create** ;
   - `VERCEL_ORG_ID` et `VERCEL_PROJECT_ID` : dans **Project Settings > General** (« Team ID » / « Project ID »).
4. Dans **Settings > Domains**, ajoute ton nom de domaine.

> Le fichier `vercel.json` désactive les déploiements automatiques de Vercel : c'est GitHub Actions qui déploie, après
> les tests.

### 6. GitHub (déploiement et vérification des prix)

Dans le dépôt GitHub : **Settings > Secrets and variables > Actions > New repository secret**, ajoute :

| Secret | Valeur |
| --- | --- |
| `VERCEL_TOKEN` | le jeton Vercel |
| `VERCEL_ORG_ID` | l'identifiant d'équipe Vercel |
| `VERCEL_PROJECT_ID` | l'identifiant du projet Vercel |
| `APP_URL` | l'adresse du site, par exemple `https://alerteprix.fr` |
| `CRON_SECRET` | le même mot de passe que sur Vercel |
| `SUPABASE_DB_URL` | facultatif : Supabase > **Connect** > « Session pooler », pour appliquer les futurs changements de base automatiquement |

Ensuite, chaque modification fusionnée dans `main` est testée puis mise en ligne. Les prix sont vérifiés toutes les
heures (onglet **Actions > Vérification des prix**, bouton **Run workflow** pour lancer à la main).

### 7. Stripe (Premium, quand tu es prêt)

1. **Catalogue de produits > Ajouter un produit** « Alerte Prix Premium » avec deux prix récurrents : 3 € par mois et
   25 € par an. Note les deux identifiants `price_…`.
2. **Développeurs > Webhooks > Ajouter une destination** : adresse `https://ton-site/api/stripe/webhook`, événements
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`. Note le secret `whsec_…`.
3. **Paramètres > Billing > Portail client** : active-le (pour que les clients puissent résilier eux-mêmes).
4. Ajoute `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY` et `STRIPE_PRICE_YEARLY` sur Vercel,
   puis relance un déploiement.

### 8. Avant d'ouvrir au public

- Complète `src/app/mentions-legales/page.tsx` et `src/app/confidentialite/page.tsx` (obligatoire en France).
- Pour encaisser des revenus, il faut un statut (la micro-entreprise suffit au début).

## Travailler sur son ordinateur

```bash
npm install
cp .env.example .env.local   # puis remplis les valeurs
npm run dev                  # http://localhost:3000
```

Sans clé Amazon, l'app utilise de **faux prix** en local, pour tester sans attendre l'accès à l'API.

Pour une base de données locale (Docker nécessaire) : `npx supabase start`, puis copie l'URL et les clés affichées
dans `.env.local`. Les e-mails de connexion arrivent alors sur <http://127.0.0.1:54324>.

Commandes utiles :

```bash
npm test            # tests automatiques
npm run lint        # vérification du style
npm run typecheck   # vérification des types
npm run build       # build de production
```

Pour lancer une vérification des prix à la main :

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/verifier-prix
```

## Plus tard

- Alertes par Telegram.
- D'autres pays Amazon : ajouter le domaine dans `src/lib/amazon/asin.ts`, choisir la boutique selon le lien et
  utiliser l'identifiant partenaire du pays. La base de données distingue déjà les boutiques (colonne `marketplace`).
- D'autres boutiques, uniquement par des voies autorisées (API officielle ou flux d'affiliation).
