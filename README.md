# E-G Création

Refonte du site egcreation.fr (tailleur et retoucheur, Paris 8e) : site public, questionnaire conseil,
atelier de création, prise de rendez-vous, outil de gestion de l'atelier, acomptes en ligne.

Next.js 15 (App Router), TypeScript, Tailwind v4, Prisma + PostgreSQL (Neon), Auth0, Stripe. Hébergé sur Vercel.

## Démarrer

```bash
npm install
cp .env.example .env     # le mode démonstration suffit pour commencer
vercel env pull          # écrit la connexion à la base Neon dans .env.local
npm run db:push          # crée les tables
npm run db:seed          # tissus + clients, rendez-vous et commandes fictifs
npm run dev              # http://localhost:3000
```

## Ce qu'il y a dedans

| Adresse | Rôle | Accès |
| --- | --- | --- |
| `/` | Accueil, modèles, tarifs, avis, prise de rendez-vous | Public |
| `/conseil` | Questionnaire en 20 questions, proposition de costume | Public |
| `/mariage`, `/retouches` | Pages métier | Public |
| `/atelier` | Configurateur de costume | Client inscrit |
| `/mon-espace` | Créations enregistrées du client | Client inscrit |
| `/gestion` | Agenda, clients et mesures, commandes, retouches, tissus | Administrateur |
| `/api/stripe/webhook` | Crédite l'acompte après paiement | Stripe |

## Configuration

Tout est dans `.env` (voir `.env.example`).

- **Sans Auth0** : avec `DEMO_MODE="true"`, l'atelier et l'outil de gestion s'ouvrent sans connexion. À ne
  jamais activer avec de vraies données clients.
- **Auth0** : application « Regular Web Application », callback `{APP_BASE_URL}/auth/callback`. L'outil de
  gestion n'est ouvert qu'aux e-mails vérifiés listés dans `ADMIN_EMAILS`.
- **Stripe** : `STRIPE_SECRET_KEY`, puis un webhook `checkout.session.completed` vers
  `{APP_BASE_URL}/api/stripe/webhook` dont le secret va dans `STRIPE_WEBHOOK_SECRET`. En local :
  `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Où modifier quoi

- Coordonnées, modèles, tarifs, avis : `src/lib/site.ts`
- Questions du questionnaire et règles de la proposition : `src/lib/conseil.ts`
- Couleurs et polices : `src/app/globals.css` (bloc `@theme`) et `src/app/layout.tsx`
- Listes de statuts et les 17 mesures : `src/lib/constants.ts`
- Tissus : depuis `/gestion/tissus`

## Avant la mise en production

- Le local et Vercel partagent la même base Neon : prévoir une base séparée pour la production.
- Retirer `DEMO_MODE` sur Vercel dès qu'Auth0 est branché.
- Compléter les passages surlignés des pages `/mentions-legales`, `/cgv`, `/confidentialite`, et faire relire
  les CGV.
- Confirmer avec le client les points marqués « À CONFIRMER » dans `src/lib/site.ts`.
- Les demandes de rendez-vous arrivent dans `/gestion` ; aucun e-mail ni SMS n'est envoyé pour l'instant.

`photos-site/` (export du site actuel) et `photos-cliente/` (photos envoyées par la cliente) ne sont pas
versionnés. Les images utilisées par le site sont dans `public/images/`.
