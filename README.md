<div align="center">

![Maison Alice — page d'accueil](docs/preview.png)

# Maison Alice — Haute Confiserie & Coffrets Cadeaux de Luxe à Bamako

**Chocolats fins et coffrets cadeaux gourmands inspirés du Pays des Merveilles, livrés gratuitement partout à Bamako, 7j/7.**

[Tunnel de commande WhatsApp](#commande) · [Espace administrateur](#espace-administrateur) · [Stack technique](#stack-technique)

</div>

---

## Ce que propose le site

- **3 coffrets cadeaux** (15 000 / 25 000 / 20 000 FCFA) présentés en cartes animées au scroll, avec composition détaillée.
- **Commande en 4 étapes** : coffret → contact → lieu de livraison à Bamako → paiement (Orange Money, Wave, Moov Money). Le récapitulatif part ensuite sur **WhatsApp** au numéro de la boutique, avec un sceau de cire animé en confirmation.
- **Livraison gratuite partout à Bamako** (8 quartiers, Rive Gauche et Rive Droite), paiement à la confirmation du règlement.
- **3 royaumes dynamiques** : le Chapelier Fou la nuit (♠), le Royaume Blanc le jour (♣), la Reine de Cœur le soir (♥). Le thème suit l'heure du visiteur — ou se choisit à la main dans l'horloge en haut de page, avec une transition « voile de carte » et une pirouette des objets 3D.
- **Scène 3D temps réel** (chapeau du Chapelier, fiole « Bois-Moi », montre à gousset, clé dorée, bonbons) qui réagit à la souris et accompagne le défilement, chapitre par chapitre.
- **Illustrations SVG qui se dessinent** à l'arrivée dans le champ de vision.

## Comment commander

1. Choisissez un coffret, cliquez sur **Commander**.
2. Indiquez votre nom, votre numéro WhatsApp, votre quartier et un repère pour le livreur.
3. Validez : la commande s'enregistre avec un numéro `#MA-AAAA-XXXX` et WhatsApp s'ouvre avec le message pré-rempli à envoyer à la boutique.
4. Réglez par Orange Money, Wave ou Moov Money selon les instructions reçues.

## Espace administrateur

Accessible via `/#admin` (ou 5 clics rapides sur le logo). Il permet de gérer les coffrets, les quartiers de livraison, les paramètres de la boutique et les liens du pied de page.

> **État actuel :** l'administration et les commandes sont stockées dans le navigateur du commerçant (`localStorage`), le mot de passe est haché (PBKDF2). Le branchement sur Supabase Auth + base distante (historique des commandes centralisé) est la prochaine étape prévue — les variables sont déjà prévues dans `.env.example`.

## Stack technique

| Couche | Choix |
|---|---|
| Interface | React 18 + Vite 6 + TypeScript + Tailwind CSS 3 |
| Animation | **GSAP** (orchestration, ScrollTrigger, page) · **Anime.js** (fondu de couleurs 3D, tracé SVG) |
| 3D | **Three.js** (rendu uniquement, chargé à la demande) |
| Polices | Auto-hébergées (`@fontsource`) : Cormorant Garamond + Plus Jakarta Sans |
| Données | `localStorage` (repli local), client Supabase prêt mais non activé |
| Icônes | Lucide |
| Hébergement | Netlify (en-têtes de sécurité + cache des bundles hashés) |

Répartition des bibliothèques d'animation : **GSAP dirige** (entrées, scroll, transitions, micro-interactions), **Three.js rend** (aucune logique d'animation dans la boucle de rendu), **Anime.js exécute** ce qu'il fait le mieux (interpolation de couleurs sur les lumières 3D, tracé de traits SVG).

## Démarrage

```bash
npm ci            # installer les dépendances
npm run dev       # développement (http://localhost:3000)
npm run check     # vérification TypeScript
npm test          # tests unitaires (Vitest)
npm run build     # build de production dans dist/
npm run preview   # prévisualiser le build
```

Aucune variable d'environnement n'est requise pour faire fonctionner le site.

## Notes

- **Photos des coffrets : provisoires.** Les visuels des 3 coffrets sont des images d'illustration (Unsplash) en attendant les vraies photos produits de la boutique — elles sont signalées comme telles dans `src/lib/constants.ts`.
- **Accessibilité :** respect de `prefers-reduced-motion` (animations désactivées, scène 3D en image fixe), repli en dégradé CSS si WebGL est indisponible, contrastes et cibles tactiles ≥ 44 px.
- **Performance :** la scène 3D et l'écran d'administration sont chargés à la demande (code-splitting) ; les visiteurs mobiles ne téléchargent pas le bundle de l'administration.

© 2026 Maison Alice — Chocolats & Coffrets Cadeaux, Bamako, Mali.
