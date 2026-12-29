# DaloaDelivery (site)

Le site des livreurs de Daloa : prendre des courses, livrer avec un code et une photo, suivre ses gains. Les clients y trouvent aussi un livreur.

En ligne : [delivery.daloamarket.com](https://delivery.daloamarket.com)

![Accueil sur ordinateur](docs/captures/accueil-ordinateur.webp)

<p>
  <img src="docs/captures/tableau-de-bord.webp" alt="Tableau de bord du livreur" width="220">
  <img src="docs/captures/courses.webp" alt="Courses disponibles" width="220">
  <img src="docs/captures/course.webp" alt="Une course" width="220">
  <img src="docs/captures/gains.webp" alt="Gains du livreur" width="220">
</p>

Captures faites avec des données de démonstration : noms, boutiques et prix sont inventés.

## Ce que fait le site

- **Annuaire** : livreurs disponibles, véhicule, quartiers, avis.
- **Courses** : gain affiché avant d'accepter, courses groupées de plusieurs vendeurs, colis express.
- **Remise sûre** : au ramassage et à la livraison, code à 6 chiffres, photo et position à moins de 100 m.
- **Gains** : solde, historique et retrait sur Mobile Money.
- **Course d'essai** : [`/essai`](https://delivery.daloamarket.com/essai) montre tout le parcours, sans compte.
- **Vérification** : pièce d'identité et selfie, contrôlés par une personne. Une analyse d'image l'aide à repérer les fausses photos.

## Technique

React 18, TypeScript, Vite 6, Tailwind CSS 3, Leaflet. Données et comptes sur Supabase. Hébergement et fonction serveur sur Netlify.

```
src/pages             un fichier par écran (routes dans src/App.tsx)
src/components        composants des écrans
src/services          courses, profil, avis, cartes
netlify/functions     analyze-image : analyse des photos d'identité, côté serveur
supabase/migrations   premières migrations (les suivantes sont dans DaloaMarket-v2)
```

## Lancer en local

Node.js 20 ou plus.

```bash
npm install
cp .env.example .env     # puis remplir
npm run dev              # http://localhost:5174
```

| Variable | Rôle |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Le même projet Supabase que DaloaMarket |
| `VITE_PAYMENT_API_URL` | Adresse du serveur DaloaPay |
| `HF_TOKEN` | Clé Hugging Face, **côté serveur uniquement**, jamais avec le préfixe `VITE_` |

## Vérifier et construire

```bash
npx tsc --noEmit -p tsconfig.app.json
npm run build            # site prêt dans dist/
```

## Les autres projets

| Projet | Rôle |
|---|---|
| [DaloaMarket-v2](https://github.com/elm-as/DaloaMarket-v2) | Site DaloaMarket et migrations de la base |
| [DaloaMarket-App](https://github.com/elm-as/DaloaMarket-App) | App DaloaMarket (iOS et Android) |
| [DaloaDelivery](https://github.com/elm-as/DaloaDelivery) | Site des livreurs |
| [DaloaDelivery-App](https://github.com/elm-as/DaloaDelivery-App) | App des livreurs (iOS et Android) |
| [DaloaFood](https://github.com/elm-as/DaloaFood) et [DaloaFood-App](https://github.com/elm-as/DaloaFood-App) | Repas des restos et maquis |
| [DaloaPay](https://github.com/elm-as/DaloaPay) | Serveur de paiement et de notifications |

Tous partagent la même base Supabase.

## Licence

Projet propriétaire d'ElmasCore. Tous droits réservés, 2025-2026.
Aucune copie, distribution ou réutilisation sans accord écrit. Voir [LICENSE](./LICENSE).
