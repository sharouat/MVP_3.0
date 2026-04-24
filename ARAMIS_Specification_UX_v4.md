# ARAMIS — Spécification UI/UX Interface Web
## Version 4.0 — Référence de production

> **Périmètre exclusif : interface Web (frontend uniquement).**
> Ce document ne couvre aucun aspect backend, algorithmique ou infrastructure. Toute référence à des données ou comportements serveur est formulée du point de vue de l'utilisateur.
>
> **Public cible :** data scientists seniors, développeurs front-end, designers UI/UX, décideurs produit.
>
> **Niveau d'exigence :** production-ready, usage quotidien nominal, clients grands comptes.

---

## Historique des versions

| Version | Date | Nature des changements |
|---|---|---|
| v1 | Mars 2026 | Analyse code brut — état factuel |
| v2 | Avril 2026 | Recommandations UX démo ajoutées |
| v3 | Avril 2026 | Spécification structurée — 14 sections |
| **v4** | **Avril 2026** | **Intégration audit expert : repriorisation business, narratif produit, specs complètes, plan d'action intégral** |

---

## Protocole de lecture

- **Constaté dans le code** : comportement observé dans le source MVP 3.0.
- **Spécifié** : cible à atteindre — implémentation requise.
- **Priorité P0** : bloquant pour la valeur perçue en usage quotidien.
- **Priorité P1** : dégradation forte si absent — à traiter dans les 3 semaines.
- **Priorité P2** : amélioration incrémentale — qualité et maintenabilité.

---

## Table des matières

1. [Résumé exécutif](#1-résumé-exécutif)
2. [Narratif produit — 5 actes](#2-narratif-produit--5-actes)
3. [Inventaire des écrans](#3-inventaire-des-écrans)
4. [Navigation et transitions](#4-navigation-et-transitions)
5. [Scénarios utilisateur](#5-scénarios-utilisateur)
6. [Spécifications des composants UI](#6-spécifications-des-composants-ui)
7. [Hooks front-end](#7-hooks-front-end)
8. [Écran de configuration des paramètres](#8-écran-de-configuration-des-paramètres)
9. [Ergonomie et design system](#9-ergonomie-et-design-system)
10. [Interactions et animations](#10-interactions-et-animations)
11. [Gestion des données côté client](#11-gestion-des-données-côté-client)
12. [Accessibilité et performance](#12-accessibilité-et-performance)
13. [Contraintes et points d'attention](#13-contraintes-et-points-dattention)
14. [Plan d'action intégré](#14-plan-daction-intégré)
15. [Annexes](#15-annexes)

---

## 1. Résumé exécutif

### 1.1 Nature et finalité de l'application

ARAMIS est une plateforme web d'expérimentation ML destinée à l'usage quotidien de data scientists et à des démonstrations commerciales auprès de clients grands comptes. L'interface permet à un utilisateur authentifié d'importer ou de sélectionner un jeu de données, de configurer une expérience d'apprentissage automatique, de lancer son exécution, de suivre sa progression en temps réel et de consulter, partager et exporter les résultats produits.

L'interface couvre cinq écrans principaux : connexion, tableau de bord des runs, création d'un run (wizard guidé), détail/monitoring d'un run, section résultats intégrée au détail.

### 1.2 Diagnostic — état v3 et corrections v4

#### Ce qui fonctionne (conservé sans modification majeure)

- Architecture de routage claire et logique (5 écrans, flux séquentiels).
- Contrainte zéro champ texte libre dans la configuration : correcte et à conserver.
- Gestion SSE avec reconnexion exponentielle : base technique solide.
- Validation côté client sur `RunForm` : robuste, à étendre non à remplacer.
- Parsing CSV local (FileReader) : performances acceptables jusqu'à 5 Mo.

#### Ce qui est corrigé dans la v4

| Problème v3 | Impact business réel | Correction v4 |
|---|---|---|
| Absence de narratif produit défini | L'interface exécute mais n'explique pas — le client comprend ce qu'il voit, pas ce que ça vaut | Section 2 : narratif en 5 actes structurant chaque écran |
| Section résultats : `best_score` isolé, aucun insight | Écran décisif qui ne convainc pas — crédibilité nulle auprès d'un data scientist | Leaderboard modèles + texte narratif automatique + export (section 3.6) |
| `RunForm` : charge cognitive maximale, zéro guidage | Friction maximale au moment le plus critique | Wizard 3 étapes avec presets spécifiés, aperçu dataset, résumé sticky |
| `/runs` : tableau inerte, aucune synthèse | Tableau de bord sans pilotage — lecture impossible en 5 secondes | 4 KPIs précis + onglets filtre + highlight RUNNING |
| Monitoring : labels techniques illisibles | `PHASE1_SCREENING` incompréhensible pour un décideur non-technique | Labels métier définis et implémentés (section 3.5, 6.6) |
| Design system P0 (v3) → reclassifié P1 | Tokens CSS non utilisés = dette de maintenabilité, pas un bloquant commercial | Convention Tailwind brut documentée + migration @aramis/ui planifiée |
| Accessibilité modale P0 (v3) → reclassifié P1 | Solidité produit et conformité — pas un bloquant pour la valeur perçue initiale | Correction focus trap + aria planifiée Sprint 2 |
| Time to first value : non mesuré en v3 | Un utilisateur sans runs existants attend 10+ minutes avant un résultat visible | Sample datasets + presets Fast + empty state actionnable |
| Credentials visibles en clair | Signal de démo brouillon — décrédibilise le produit | Bouton "Use demo account" — suppression du bloc credentials DOM |

### 1.3 Ce que doit produire l'interface

Pour un data scientist senior comme pour un décideur non-technique, l'interface doit produire trois expériences simultanées :

**Maîtrise** — l'utilisateur comprend immédiatement où il en est, ce qui tourne, ce qui vient ensuite. Aucun écran ne le laisse sans information utile.

**Crédibilité analytique** — la plateforme ne se contente pas d'exécuter : elle explique ses décisions, suggère des configurations pertinentes, met en scène les résultats avec du contexte. Un score de 0,94 AUC doit s'accompagner de ce qu'il signifie.

**Fluidité** — chaque transition, chaque état de chargement et chaque résultat est une opportunité de renforcer la confiance. Aucun écran ne ressemble à un outil interne bricolé.

### 1.4 Priorisation synthétique v4

| Priorité | Action | Écran | Impact | Sprint |
|---|---|---|---|---|
| **P0** | Enrichir section résultats : leaderboard modèles + texte narratif automatique | `/runs/[id]` | Critique — crédibilité analytique | 1 |
| **P0** | Labels métier sur toutes les phases (remplacer codes techniques) | `/runs/[id]` | Critique — lisibilité pour décideur | 1 |
| **P0** | 4 KPIs en tête de `/runs` (spec exacte section 3.3) | `/runs` | Critique — lecture instantanée | 1 |
| **P0** | Bouton "Use demo account" + supprimer credentials DOM | `/login` | Critique — crédibilité produit | 1 |
| **P0** | Animation lancement run + texte contextuel | `/runs/create` | Critique — moment émotionnel clé | 1 |
| **P0** | Texte narratif automatique post-run | `/runs/[id]` | Critique — insight immédiat | 1 |
| **P1** | Wizard 3 étapes avec stepper + presets spécifiés + résumé sticky | `/runs/create` | Élevé — réduction charge cognitive | 2 |
| **P1** | Timeline visuelle des phases (remplacer tableau) | `/runs/[id]` | Élevé — monitoring engageant | 2 |
| **P1** | Onglets filtre `/runs` + highlight rows RUNNING | `/runs` | Élevé — pilotage cockpit | 2 |
| **P1** | Auto-détection expliquée (raisonnement affiché) | `/runs/create` | Élevé — effet intelligence perçue | 2 |
| **P1** | Focus trap + `role="dialog"` + fermeture Escape sur `ConfirmDialog` | Global | Élevé — solidité produit | 2 |
| **P1** | Centralisation `api/client.ts` | Global | Élevé — maintenabilité | 2 |
| **P1** | Confetti completion + score counter animation | `/runs/[id]` | Élevé — moment émotionnel | 2 |
| **P1** | Export résultats (PDF minimaliste) + share permalink | `/runs/[id]` | Élevé — valeur post-run | 2 |
| **P1** | StatusBadge unifié partout + classes .btn-* | Global | Élevé — cohérence visuelle | 2 |
| **P2** | Police Inter via `next/font` | Global | Moyen — premium perçu | 3 |
| **P2** | Icônes lucide-react (remplacer emojis texte) | Global | Moyen — finition | 3 |
| **P2** | Skeletons loading (remplacer spinners plein écran) | Global | Moyen — fluidité perçue | 3 |
| **P2** | Landing page `/` avec proposition de valeur | `/` | Moyen — première impression | 3 |
| **P2** | `@aramis/ui` réel — migration composants | Global | Moyen — maintenabilité long terme | 3+ |
| **P2** | Comparateur runs side-by-side | `/runs/compare` | Moyen — valeur analytique avancée | 4 |

---

## 2. Narratif produit — 5 actes

> **Ce narratif est la colonne vertébrale de l'interface v4.** Chaque écran correspond à un acte. Chaque élément visuel sert cet arc. Le narratif ne s'écrit pas dans le code — il se définit d'abord, puis guide les implémentations.

L'interface raconte une seule histoire, en 5 temps :

| Acte | Message central | Écran correspondant | Ce qui doit être visible |
|---|---|---|---|
| **1 — Votre problème** | "Vous avez un dataset. Nous avons les outils." | `/` ou `/login` | Tagline centrée sur la valeur client. Pas un formulaire brut. |
| **2 — Votre dataset** | "Nous avons compris vos données." | E4 — étape Dataset | Aperçu intelligent : dimensions, types, signal qualité, suggestion target. |
| **3 — Notre recherche** | "Nous évaluons des centaines de configurations à votre place." | E5 — RUNNING | Nombre de candidats testés en temps réel, phases nommées en langage métier, ETA fiable. |
| **4 — Notre champion** | "Voici le meilleur modèle trouvé pour votre cas." | E5 — COMPLETED hero | Score en grand + nom du modèle gagnant + comparaison baseline. |
| **5 — Votre valeur** | "Voici ce que ce modèle vous apporte." | E5 — Résultats | Leaderboard complet, texte narratif, artifacts téléchargeables, export partageable. |

### 2.1 Application par écran

**`/login` (Acte 1)** — Première impression. Le produit doit poser sa promesse en une ligne avant même que l'utilisateur saisisse son email. Tagline proposée : *"Your dataset. Best model. Automatically."*

**`/runs` (entre les actes)** — Écran de pilotage et de continuité. Il doit permettre de retrouver instantanément où en est chaque expérience passée et de lancer la prochaine.

**`/runs/create` (Acte 1 → 2)** — Transition de la promesse à la preuve. Le wizard doit réduire la friction au maximum pour que l'utilisateur arrive rapidement à l'Acte 3. Chaque étape doit signaler de la valeur : "nous avons détecté que votre cible est binaire", "nous recommandons AUC".

**`/runs/[id]` RUNNING (Acte 3)** — Moment de tension productive. L'interface montre que quelque chose de sérieux se passe, pas juste qu'une tâche tourne. Chaque phase doit avoir un libellé qui donne envie de savoir ce qui vient ensuite.

**`/runs/[id]` COMPLETED (Actes 4 et 5)** — Moment de vérité. C'est l'écran qui doit convaincre sans que personne n'ait besoin de l'expliquer. Si un décideur non-technique tombe sur cet écran, il doit comprendre en 10 secondes pourquoi ce produit vaut quelque chose.

---

## 3. Inventaire des écrans

### 3.1 Vue d'ensemble

| # | Route | Titre | Rôle | Protection | Acte narratif |
|---|---|---|---|---|---|
| E1 | `/` | Entrée application | Redirection ou landing | Publique | Acte 1 |
| E2 | `/login` | Connexion | Authentification | Publique | Acte 1 |
| E3 | `/runs` | Tableau de bord | Pilotage global | Session | Pivot |
| E4 | `/runs/create` | Créer un run | Wizard guidé | Session | Actes 1→2 |
| E5 | `/runs/[id]` | Détail du run | Monitoring + Résultats | Session | Actes 3→4→5 |

---

### 3.2 E1 — Entrée application (`/`)

**Comportement actuel (constaté)** : `useEffect` → `router.replace('/runs')` → spinner centré "Redirecting..." pendant la résolution.

**Comportement v4 spécifié** :

La route `/` effectue une résolution de session silencieuse :
- Si session active → redirection immédiate vers `/runs`.
- Si session absente → affichage d'une landing page légère (< 200 ms de rendu) pendant la vérification, puis redirection vers `/login?redirect=/runs`.

**Layout v4 — landing légère (état no-session)**

```
┌─────────────────────────────────────────────────────┐
│  ARAMIS                              [Login →]       │
│─────────────────────────────────────────────────────│
│                                                     │
│         Your dataset.                               │
│         Best model. Automatically.                  │
│                                                     │
│         ML experimentation at scale —               │
│         zero infrastructure.                        │
│                                                     │
│         [→ Get started]   [View a completed run]    │
│                                                     │
│  ─────────────────────────────────────────────────  │
│  12 runs completed today  ·  Best AUC: 0.9421       │
│  (stats calculées depuis /runs public summary)      │
└─────────────────────────────────────────────────────┘
```

**Composants v4** :
- Fragment statique (pas de `'use client'`) sauf pour la résolution de session.
- Stats globales : uniquement si un endpoint public `/stats` est disponible — sinon section omise.
- CTA "View a completed run" → `/runs/[id_run_récent_completed]` si accessible, sinon masqué.

**États** :
- `checking` : spinner discret (top-right), contenu landing visible.
- `authenticated` : redirection immédiate sans afficher la landing.
- `unauthenticated` : landing complète affichée.

---

### 3.3 E2 — Connexion (`/login`)

**Comportement actuel (constaté)** : formulaire email/password pré-rempli `demo@aramis.ai` / `demo123`. Credentials affichés en clair dans un bloc bleu DOM-visible.

**Comportement v4 spécifié** :

```
┌──────────────────────────┬──────────────────────────┐
│  GAUCHE — Formulaire      │  DROITE — Contexte       │
│  (md:col-span-1)          │  (hidden sur mobile,     │
│                           │   visible md:+)          │
│  [Logo ARAMIS SVG]        │  [Illustration ou stats  │
│  Your dataset.            │   produit en SVG animé]  │
│  Best model.              │                          │
│  Automatically.           │  "14× faster model       │
│                           │   selection"             │
│  Email                    │                          │
│  [input type=email]       │  "Zero infrastructure"   │
│                           │                          │
│  Password                 │                          │
│  [input type=password]    │                          │
│                           │                          │
│  [  Login  ]              │                          │
│  [Use demo account →]     │                          │
│                           │                          │
│  ── Demo environment ──   │                          │
└──────────────────────────┴──────────────────────────┘
```

**Spécification du bouton "Use demo account"** :
- Type : `button` (pas `submit`).
- Action : `setEmail('demo@aramis.ai'); setPassword('demo123'); handleSubmit()`.
- Le mot de passe n'est JAMAIS affiché dans le DOM ni dans un attribut HTML.
- Le bloc actuel `<div>Email: demo@aramis.ai / Password: demo123</div>` est **supprimé**.

**Composants v4** :
- `<ErrorAlert>` — inchangé.
- `<LoadingSpinner>` inline dans le bouton Login pendant `isLoading`.
- Layout responsive : `grid grid-cols-1 md:grid-cols-2` sur le conteneur parent.

**États UI** :

| État | Comportement visuel |
|---|---|
| `idle` | Formulaire prêt, bouton actif |
| `loading` | Bouton disabled + spinner inline "Logging in…" + champs disabled |
| `error` | `<ErrorAlert>` visible, formulaire ré-activé |

**Règles de redirection** :
- Succès : `router.push(searchParams.get('redirect') || '/runs')`.
- Le paramètre `redirect` est validé : uniquement les routes internes (`/runs`, `/runs/*`). Tout autre valeur → `/runs`.

---

### 3.4 E3 — Tableau de bord des runs (`/runs`)

**Comportement actuel (constaté)** : tableau HTML filtrable par statut + tri par date/score. Polling 10 s. Filtre et tri côté client. Suppression avec `ConfirmDialog`.

**Comportement v4 spécifié** :

```
┌─────────────────────────────────────────────────────────────┐
│  Runs         user@domain.com  [Logout]  [+ New Run]        │
│─────────────────────────────────────────────────────────────│
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────┐ │
│  │ ● 2 actifs   │ │ ✓ Best 0.94  │ │ 47 total     │ │ ⚠2 │ │
│  │ (blue)       │ │ (green)      │ │ (gray)       │ │(or)│ │
│  └──────────────┘ └──────────────┘ └──────────────┘ └────┘ │
│─────────────────────────────────────────────────────────────│
│  [Tous ·47] [En cours ·2] [Terminés ·38] [Échecs ·2]       │
│  Trier : [Date ▾]                    [🔍 Rechercher…]       │
│─────────────────────────────────────────────────────────────│
│  Nom du run   │ Dataset     │ Statut   │ Score   │ Durée  │ │
│───────────────┼─────────────┼──────────┼─────────┼────────│ │
│ ██ Run #47    │ fraud_v2    │ ● RUN…   │ —       │ 3m     │ │
│ Run #46       │ churn.csv   │ ✓ OK     │ 0.9421  │ 7m32s  │ │
│ Run #45       │ fraud_v2    │ ✓ OK     │ 0.9318  │ 9m11s  │ │
│ Run #44       │ churn.csv   │ ✗ FAIL   │ —       │ 1m02s  │ │
│  ...                                                        │
└─────────────────────────────────────────────────────────────┘
```

**Spécification des 4 KPIs (ordre imposé)**

| Position | Label | Valeur | Style | Calcul |
|---|---|---|---|---|
| 1 (gauche) | Runs actifs | `nb RUNNING + QUEUED` | Fond bleu, texte blanc | `runs.filter(r => ['RUNNING','QUEUED'].includes(r.status)).length` |
| 2 | Meilleur score | `max(best_score) sur COMPLETED` | Fond vert, texte blanc | `Math.max(...runs.filter(r=>r.status==='COMPLETED' && r.best_score!=null).map(r=>r.best_score)).toFixed(4)` |
| 3 | Total runs | `runs.length` | Fond gris clair, texte gris foncé | `runs.length` |
| 4 (droite) | Runs en échec | `nb FAILED (7 jours glissants)` | Fond orange si > 0, gris si = 0 | `runs.filter(r=>r.status==='FAILED' && isRecent(r.createdAt)).length` |

> **Règle** : ne jamais afficher un KPI "Score moyen" — il n'a pas de signification métier immédiate et dilue l'impact des trois premiers.

**Spécification des onglets filtre**

Remplacent le `<select>` actuel. Implémentation : `<button role="tab">` avec `aria-selected`.

```
[Tous · 47]  [En cours · 2]  [Terminés · 38]  [Échecs · 2]  [Annulés · 5]
```

- Le compteur dans chaque onglet est recalculé en temps réel depuis `runs[]`.
- L'onglet actif a un indicateur visuel de soulignement bleu + fond légèrement teinté.
- La recherche textuelle filtre sur : nom du run (si implémenté), `trainDatasetId`, `taskType`, `targetColumn`.

**Highlight des runs RUNNING** : `bg-blue-50 border-l-4 border-blue-500` sur la ligne de tableau. La ligne RUNNING a un indicateur pulsant (dot vert animé) dans la colonne Statut.

**Empty states**

| Situation | Contenu |
|---|---|
| Aucun run (compte neuf) | Illustration SVG + "Lancez votre première expérience" + [+ New Run] + lien "Explorer un run de démonstration" |
| Filtre actif sans résultat | "Aucun run ne correspond à ce filtre" + [Effacer les filtres] |
| Erreur de chargement | `<ErrorAlert>` avec bouton [Réessayer] (pas `window.location.reload()`) |

**Suppression** : disponible uniquement sur `COMPLETED`, `FAILED`, `CANCELLED`. Confirmée via `<ConfirmDialog isDangerous>`.

---

### 3.5 E4 — Créer un run (`/runs/create`)

**Comportement actuel (constaté)** : wizard monolithique dans `RunForm.tsx` (530 lignes). 3 états : `dataset-selection` → `dataset-upload` → `configuration`. Pas de stepper visible. Pas de résumé avant soumission.

**Comportement v4 spécifié** :

Le composant `RunForm` est décomposé en 3 sous-composants indépendants orchestrés par `CreateRunPage` :

```
CreateRunPage
├── <WizardStepper step={currentStep} />
├── <DatasetSourceStep />      (étape 1)
├── <DatasetSelectStep />      (étape 2)
├── <RunConfigStep />          (étape 3)
└── <RunSummaryPanel />        (sticky, visible étapes 2-3)
```

**Stepper visuel**

```
[1. Dataset ✓] ──── [2. Source ✓] ──── [● 3. Configuration]
```

- Étape complétée : fond vert + checkmark.
- Étape courante : fond bleu + numéro.
- Étape future : fond gris + numéro.
- Cliquable uniquement sur les étapes complétées (retour autorisé).

**Étape 1 — Sélection de source**

```
┌──────────────────────────────────────────────────────────────┐
│  Créer un run                                                │
│  Comment souhaitez-vous procéder ?                           │
│                                                              │
│  ┌─────────────────────────────┐  ┌──────────────────────┐  │
│  │  Importer un CSV            │  │  Dataset existant    │  │
│  │  Glissez votre fichier      │  │  N datasets           │  │
│  │  ou cliquez pour naviguer   │  │  disponibles          │  │
│  │  [Choisir un fichier]       │  │  [Parcourir]          │  │
│  └─────────────────────────────┘  └──────────────────────┘  │
│                                                              │
│  ── Ou démarrer rapidement ──                                │
│  [⚡ Exemple : fraud detection]  [⚡ Exemple : churn]        │
└──────────────────────────────────────────────────────────────┘
```

**Spécification des sample datasets** :

Les "datasets exemples" ne sont pas des données fictives. Ce sont des jeux de données publics (Kaggle, UCI) importés dans le système au moment du déploiement et utilisables comme tout autre dataset. Ils apparaissent dans la liste `/datasets` avec un flag `is_sample: true`. Leur sélection suit exactement le même chemin que tout autre dataset existant — aucun traitement spécial côté frontend.

**Étape 2 — Upload CSV**

Zone de drag & drop :

```
┌──── Zone drop ─────────────────────────────────────┐
│  [État normal]  Glissez votre CSV ici               │
│                 ou [Choisir un fichier]              │
│                                                     │
│  [État drag-over]  Fond bleu clair + bordure bleue  │
│  → Déposez pour importer                            │
│                                                     │
│  [État après sélection]                             │
│  ✓ fraud_dataset.csv                                │
│  12 000 lignes · 28 colonnes · 2,4 Mo              │
│                                                     │
│  Aperçu des colonnes :                              │
│  id, amount, category, merchant, is_fraud (+23)     │
│                                                     │
│  Signal qualité :                                   │
│  Valeurs manquantes : 2,1%   Doublons : 0,4%        │
│                                                     │
│  [Utiliser ce fichier →]                            │
└─────────────────────────────────────────────────────┘
```

**Signal qualité affiché** : calculé localement depuis les 500 premières lignes parsées.

- `missing_rate` : proportion de cellules vides ou `NaN`.
- `duplicate_rate` : proportion de lignes dupliquées (hash des lignes).
- Affichage conditionnel : si `missing_rate > 15%` → avertissement orange.

**Étape 2 — Dataset existant**

```
Train dataset *
[fraud_v2 (12 000 lignes, 28 cols) ▾]

Test dataset (optionnel)
[Aucun dataset de test ▾]

Colonnes détectées (après sélection) :
id | amount | category | merchant | is_fraud | ... (+23)
[Chargement colonnes…] si isLoadingExistingSchema
```

**Panneau récapitulatif sticky (visible étapes 2 et 3)**

```
┌─── Résumé du run ─────────────────┐
│  Dataset   fraud_v2.csv           │
│            12 000 lig · 28 cols   │
│  ─────────────────────────────    │
│  Cible      —                     │  ← mis à jour en temps réel
│  Tâche      —                     │
│  Métrique   —                     │
│  Modèles    —                     │
│  ─────────────────────────────    │
│  Durée est. —                     │
│  ─────────────────────────────    │
│  [← Modifier]  [🚀 Lancer]       │
└───────────────────────────────────┘
```

La durée estimée est calculée côté client selon la formule :

```
durée_estimée = base_modèle × nb_modèles × facteur_dataset
base : Fast=2min, Balanced=5min, Exploration=12min
facteur_dataset : < 5k lignes = 0.5, 5k–50k = 1.0, > 50k = 2.0
```

Cette estimation est affichée avec la mention "(estimation)". Elle n'engage pas l'API.

**Animation de lancement (après soumission réussie)**

À la soumission du formulaire et avant la redirection :

```
Séquence (2 secondes, non interruptible) :
- 0ms   : "Lecture des données…"       + spinner
- 600ms : "Configuration des modèles…" + spinner
- 1200ms: "Lancement de l'expérience…" + spinner accéléré
- 1800ms: Fade-out → router.push('/runs/' + run.id)
```

Cette animation n'est pas un loader factice : elle correspond aux 3 premières phases réelles du run. Elle améliore la perception sans mentir sur ce qui se passe.

---

### 3.6 E5 — Détail du run (`/runs/[id]`)

Écran central de la plateforme. Il doit convaincre sans aide extérieure. C'est l'Acte 3 (RUNNING) puis les Actes 4 et 5 (COMPLETED).

**Comportement actuel (constaté)** : snapshot initial + SSE, `ProgressBar` + `PhaseBreakdown` (tableau), section résultats avec `best_score` seul, liste d'artifacts non téléchargeables.

#### Layout — état RUNNING

```
┌─────────────────────────────────────────────────────────────┐
│ ← Retour  → Suiv  ⌂ Runs   Run #47   ● Temps réel  RUNNING │
│                                       [Interrompre]          │
│─────────────────────────────────────────────────────────────│
│  PROGRESSION GLOBALE                              67%        │
│  ████████████████████████░░░░░░░░                           │
│  Sélection approfondie  ·  ETA : 2m 14s  ↑ Haute confiance  │
│─────────────────────────────────────────────────────────────│
│  CHRONOLOGIE D'EXÉCUTION                                    │
│                                                             │
│  ●─────●─────●─────●─────◎─────○─────○─────○─────○         │
│  Lect. Nett. Prépar Pré-  Sél.  Sél.  Sél.  Sél.  Livr.   │
│  ✓12ms ✓8ms ✓45ms filtr  Rap.  Appr. Final Sub.            │
│         (hover : détail phase + durée)                      │
│─────────────────────────────────────────────────────────────│
│  EN COURS : Sélection approfondie                           │
│  32 configurations confirmées · 3m 12s / ~5m               │
│  ████████████████████░░░░░░░░░░░░░░  64%                   │
│─────────────────────────────────────────────────────────────│
│  Configuration               │  Dataset & Timing            │
│  Tâche  : Classification     │  Train  : fraud_v2           │
│  Cible  : is_fraud           │  Test   : —                  │
│  Metric : AUC                │  Créé   : 10 avr. 14:23      │
│  CV     : Stratified K-Fold  │  MàJ    : 10 avr. 14:26      │
│  Modèles: XGBoost, LightGBM  │                              │
└─────────────────────────────────────────────────────────────┘
```

#### Layout — état COMPLETED

```
┌─────────────────────────────────────────────────────────────┐
│ ← Retour   Run #46   ✓ TERMINÉ   [Partager] [Exporter PDF]  │
│─────────────────────────────────────────────────────────────│
│  ╔═══════════════════════════════════════════════════════╗  │
│  ║  Champion : LightGBM                                  ║  │
│  ║  AUC : 0,9421     +16,3% vs baseline logistique      ║  │
│  ║  Durée : 7m 32s  ·  128 candidats évalués            ║  │
│  ╚═══════════════════════════════════════════════════════╝  │
│                                                             │
│  "LightGBM a dominé la sélection grâce à sa gestion native  │
│   des valeurs manquantes et des variables catégorielles.     │
│   Son score AUC de 0,9421 dépasse de 16,3% le modèle de    │
│   référence (Régression Logistique : 0,8102)."              │
│─────────────────────────────────────────────────────────────│
│  CLASSEMENT DES MODÈLES                                     │
│  ★ LightGBM      ████████████████████  0,9421              │
│    XGBoost       ████████████████████  0,9318              │
│    Random Forest ████████████████░░░░  0,8974              │
│    Log. Regress. ████████████░░░░░░░░  0,8102 (baseline)   │
│─────────────────────────────────────────────────────────────│
│  ARTIFACTS                                                  │
│  [MODEL]   model.pkl      1,2 Mo   [⬇ Télécharger]         │
│  [PRED]    predictions    48 Ko    [⬇ Télécharger]          │
│  [REPORT]  feature_imp    12 Ko    [⬇ Télécharger]          │
│─────────────────────────────────────────────────────────────│
│  CHRONOLOGIE                                                │
│  14:23 Créé · 14:23 En file · 14:24 Démarré · 14:31 ✓ OK  │
└─────────────────────────────────────────────────────────────┘
```

**Spécification du texte narratif automatique**

Généré côté client depuis les données déjà disponibles. Aucune donnée supplémentaire requise.

```typescript
function generateNarrative(run: Run, results: Results): string {
  const winner = getWinnerFromArtifacts(results.artifacts);
  const baseline = getBaselineScore(results.artifacts);
  const gain = baseline
    ? ((results.best_score - baseline) / baseline * 100).toFixed(1)
    : null;

  const parts = [
    `${winner} a dominé la sélection`,
    gain ? `avec un score ${run.metric.toUpperCase()} de ${results.best_score.toFixed(4)}, supérieur de ${gain}% au modèle de référence` : `avec un score ${run.metric.toUpperCase()} de ${results.best_score.toFixed(4)}`,
  ];
  return parts.join(' ') + '.';
}
```

Si les artifacts ne contiennent pas les données nécessaires pour identifier le winner ou le baseline : le texte n'est pas affiché (pas de placeholder vide, pas de texte fictif).

**Spécification du leaderboard**

Construit depuis `results.artifacts` filtrés par `artifact.type === 'MODEL'` ou depuis un futur champ `model_scores` de l'API résultats. Tant que ce champ n'est pas disponible : afficher uniquement `best_score` avec le nom du modèle champion si disponible dans `artifact.storage_key`. Aucune donnée inventée.

Rendu :

```
Chaque ligne = 1 modèle
- Nom du modèle (depuis storage_key ou artifact.source_phase)
- Barre SVG proportionnelle au score
- Score numérique (4 décimales)
- Étoile ★ sur le champion
- Label "(baseline)" sur le moins bon si régression logistique
```

**Spécification de l'export PDF**

Généré côté client avec `jsPDF` ou via une route Next.js `/api/export/[id]`.

Contenu obligatoire :

```
Page 1 :
- Logo ARAMIS + date
- Titre : "Résultats — Run #[id_tronqué]"
- Champion + score
- Texte narratif automatique
- Leaderboard (tableau simple)

Page 2 (si artifacts disponibles) :
- Liste des artifacts avec taille
- Configuration du run (tâche, cible, métrique, modèles)
- Timestamps
```

**Spécification du share permalink**

```
Bouton "Partager" →
1. Copier `/runs/[id]` dans le presse-papier
2. Afficher toast : "Lien copié — valable pour les membres connectés"
3. [Futur] : générer un lien à durée limitée accessible sans login
```

**Spécification de l'indicateur SSE — 3 états**

| État | Visuel | Condition |
|---|---|---|
| Connecté | Point vert `animate-pulse` + "Temps réel" | Premier message reçu, aucune erreur |
| Reconnexion | Point orange `animate-spin` + "Reconnexion…" | `onError` déclenché, tentative en cours |
| Déconnecté | Point gris + "Snapshot uniquement" | Échec de toutes les tentatives |

L'état "Déconnecté" affiche également la date/heure du dernier snapshot reçu.

---

## 4. Navigation et transitions

### 4.1 Graphe de navigation

```
                  ┌─────────────────────┐
                  │    / (Entrée)        │
                  │  session ?           │
                  └──────┬──────────────┘
                         │
          ┌──────────────┴──────────────┐
          ▼ non                          ▼ oui
  ┌──────────────┐              ┌──────────────────┐
  │   /login     │              │     /runs         │
  │              │    login OK  │  (Tableau de bord)│
  └──────┬───────┘ ─────────── └──────┬──────┬─────┘
         │                            │      │
         │                   New Run  │      │ View
         │                            ▼      ▼
         │                    /runs/create  /runs/[id]
         │                            │      │
         └────────────────────────────┘      │
                  redirect sur               │ Back
                  création réussie           ▼
                  → /runs/[id]           /runs
```

### 4.2 Règles de navigation

| Contexte | Action | Destination | Mécanisme |
|---|---|---|---|
| Toute route protégée | Accès sans session | `/login?redirect=<url>` | Middleware Next.js |
| `/login` | Connexion réussie | `?redirect=` ou `/runs` | `router.push(redirectTo)` |
| `/runs` | Clic "+ New Run" | `/runs/create` | `<Link href>` |
| `/runs` | Clic "Voir" | `/runs/[id]` | `<Link href>` |
| `/runs/create` | Soumission réussie | `/runs/[id]` (nouveau) | `router.push(run.id)` |
| `/runs/create` | Clic "← Modifier" | Étape précédente | `setStep(prev)` |
| `/runs/[id]` | Clic "← Retour" | `/runs` | `router.push('/runs')` |
| `PageHeader` | Clic "← Back" | Précédent ou `backHref` | `router.back()` / `router.push(backHref)` |
| `PageHeader` | Clic "⌂ Runs" | `/runs` | `router.push('/runs')` |
| N'importe où | Logout | `/login` | POST `/auth/logout` + `router.push` |
| `/` | Session absente | Landing puis `/login` | `useEffect` + résolution |
| `/` | Session présente | `/runs` | `router.replace('/runs')` |

**Validation du paramètre `redirect`** : le middleware vérifie que l'URL cible commence par `/runs`. Toute autre valeur est ignorée et remplacée par `/runs`.

### 4.3 Modales et overlays

| Déclencheur | Composant | Contenu | Comportement requis |
|---|---|---|---|
| "Supprimer" sur run terminé | `<ConfirmDialog isDangerous>` | "Supprimer le run #[id_tronqué] ? Action irréversible." | Focus sur bouton Annuler à l'ouverture · Escape → Annuler · Clic overlay → Annuler |
| "Interrompre" sur run actif | `<ConfirmDialog isDangerous>` | "Interrompre le run #[id_tronqué] ? Cette action ne peut pas être annulée." | Idem |

### 4.4 États de chargement

| Page | Déclencheur | Composant | v4 : amélioration |
|---|---|---|---|
| `/` | Résolution session | Spinner discret (non bloquant) | Landing visible en dessous |
| `/runs` | GET /runs initial | Skeleton liste (3 lignes grises) | Remplace spinner plein écran |
| `/runs/create` | `checkAuth` | Skeleton formulaire | Remplace spinner |
| `/runs/[id]` | Snapshot initial | Skeleton layout 2 colonnes | Remplace spinner |
| Bouton Login | POST | Spinner inline | Inchangé |
| Bouton "Lancer" | POST | Animation lancement 2s | Voir section 3.5 |
| Bouton "Interrompre" | PATCH | "Interruption…" + disabled | Inchangé |

---

## 5. Scénarios utilisateur

### 5.1 Scénarios nominaux

#### SN-01 — Accès et connexion

| # | Action | Réponse UI |
|---|---|---|
| 1 | Accède à `/runs` sans session | Middleware → `/login?redirect=/runs` |
| 2 | Clique "Use demo account" | Email/password pré-remplis, `handleSubmit()` déclenché |
| 3 | — | POST `/auth/login` → cookie posé → `router.push('/runs')` |
| 4 | — | Skeleton `/runs` → KPIs + tableau |

#### SN-02 — Création depuis upload CSV

| # | Action | Réponse UI |
|---|---|---|
| 1 | Clique "+ New Run" → étape 1 | `WizardStepper` [1●][2○][3○] |
| 2 | Clique "Importer un CSV" | Zone drag & drop activée |
| 3 | Dépose `fraud.csv` | Parse local → "12 000 lignes · 28 colonnes · 2,1% manquants" |
| 4 | Clique "Utiliser ce fichier" | POST `/datasets/upload` → étape 2 (configuration) |
| 5 | Sélectionne `is_fraud` comme cible | "✓ Classification détectée. Métrique recommandée : AUC." |
| 6 | Choisit preset "Balanced" | XGBoost + LightGBM + RF sélectionnés. Résumé : "~5 min" |
| 7 | Clique "Lancer" | Animation 2s → `router.push('/runs/' + run.id)` |

#### SN-03 — Suivi en temps réel

| # | Action | Réponse UI |
|---|---|---|
| 1 | Arrive sur `/runs/[id]` RUNNING | Snapshot + SSE connecté |
| 2 | — | `ProgressBar` : 23%, "Lecture et validation des données", ETA 6m |
| 3 | — | Timeline : nœuds ✓ verts pour phases complétées, ◎ bleu pulsant sur courante |
| 4 | — | Chaque message SSE : mise à jour progress%, phase, ETA (merge partiel) |
| 5 | — | status → COMPLETED via SSE → `fetchResults()` |
| 6 | — | Confetti 2s · Score counter 0→0,9421 (1,2s) · Bandeau "Champion trouvé" |

#### SN-04 — Consultation et partage des résultats

| # | Action | Réponse UI |
|---|---|---|
| 1 | Arrive sur `/runs/[id]` COMPLETED | Hero score + texte narratif + leaderboard |
| 2 | Clique "Partager" | URL copiée + toast "Lien copié" |
| 3 | Clique "Exporter PDF" | Génération + téléchargement `aramis_run_[id].pdf` |
| 4 | Clique "⬇ Télécharger" sur artifact | Téléchargement direct depuis le lien de l'artifact |

#### SN-05 — Pilotage depuis le tableau de bord

| # | Action | Réponse UI |
|---|---|---|
| 1 | Ouvre `/runs` avec 47 runs | KPIs : 2 actifs · 0,9421 best · 47 total · 2 échecs |
| 2 | Clique onglet "En cours" | 2 runs RUNNING affichés, highlight bleu |
| 3 | Clique onglet "Terminés" | 38 runs COMPLETED, triés par date |
| 4 | Saisit "fraud" dans la recherche | Filtrage temps réel sur les datasets |

### 5.2 Scénarios d'erreur et cas limites

#### SE-01 — Échec de connexion

| # | Situation | Réponse UI |
|---|---|---|
| 1 | Mauvais mot de passe | POST `/auth/login` → 401 |
| 2 | — | `<ErrorAlert title="Connexion échouée" message={msg}>` · Formulaire ré-activé |
| 3 | — | Email conservé. Password non réinitialisé. |

#### SE-02 — Erreur chargement liste

| # | Situation | Réponse UI |
|---|---|---|
| 1 | GET `/runs` → erreur réseau | `<ErrorAlert>` + bouton [Réessayer] (appel `fetchRuns()` — pas `window.reload`) |
| 2 | Clic [Réessayer] | Skeleton → rechargement ciblé |

#### SE-03 — Déconnexion SSE

| # | Situation | Réponse UI |
|---|---|---|
| 1 | EventSource erreur | `isConnected = false` → indicateur orange "Reconnexion…" |
| 2 | — | Resync via GET `/runs/detail/:id` |
| 3 | — | Reconnexion exponentielle : 1s → 2s → 4s → max 10s |
| 4 | Reconnexion réussie | Indicateur vert, données à jour |
| 5 | Échec toutes tentatives | Indicateur gris "Snapshot uniquement — [id_timestamp]" |

#### SE-04 — Session expirée pendant l'utilisation

| # | Situation | Réponse UI |
|---|---|---|
| 1 | Cookie expire | `useAuth` polling → GET `/auth/me` → 401 |
| 2 | — | `authState = 'anonymous'` → `router.replace('/login?redirect=<url>')` |
| 3 | Erreur réseau sur `/auth/me` (user connu) | `authState = 'degraded'` → Banner dismissable |

#### SE-05 — Dataset CSV invalide

| # | Situation | Réponse UI |
|---|---|---|
| 1 | Fichier non-CSV | `<ErrorAlert>` "Veuillez sélectionner un fichier CSV (.csv)" |
| 2 | CSV > 50 Mo | `<ErrorAlert>` "Fichier trop volumineux. Maximum : 50 Mo." |
| 3 | CSV 0 colonnes | Bouton "Utiliser ce fichier" disabled + message "Aucune colonne détectée" |
| 4 | POST `/datasets/upload` échoue | `<ErrorAlert>` avec message API + bouton [Réessayer] |

#### SE-06 — Résultats indisponibles (COMPLETED)

| # | Situation | Réponse UI |
|---|---|---|
| 1 | GET `/runs/:id/results` → erreur | `<ErrorAlert title="Résultats temporairement indisponibles">` + [Réessayer] |
| 2 | Clic [Réessayer] | `setResultsError(null)` + `fetchResults()` |
| 3 | Données partielles | Afficher ce qui est disponible. Sections manquantes masquées (pas de placeholder) |

#### SE-07 — Autorisation insuffisante pendant la création

| # | Situation | Réponse UI |
|---|---|---|
| 1 | POST `/runs` → 401 | `router.replace('/login?redirect=/runs/create')` |
| 2 | POST `/runs` → 422 (validation) | `<ErrorAlert>` avec détail des champs invalides |
| 3 | POST `/runs` → 429 (rate limit) | `<ErrorAlert>` "Trop de requêtes. Veuillez patienter." |

---

## 6. Spécifications des composants UI

### 6.1 Inventaire complet

| Composant | Fichier | Props clés | États | Utilisé dans |
|---|---|---|---|---|
| `<PageHeader>` | `PageHeader.tsx` | `title, subtitle?, actions?, showNav?, backHref?` | — | Toutes les pages |
| `<ProgressBar>` | `ProgressBar.tsx` | `progress_percent, current_phase, status, eta_*` | Visible si RUNNING | `/runs/[id]` |
| `<PhaseBreakdown>` | `PhaseBreakdown.tsx` | `runId, runStatus` | `phases[]` | `/runs/[id]` |
| `<RunTimeline>` | `RunTimeline.tsx` *(nouveau)* | `phases[], runStatus` | Nœuds SVG colorés | `/runs/[id]` RUNNING |
| `<ResultsHero>` | `ResultsHero.tsx` *(nouveau)* | `results, run, metric` | champion + score | `/runs/[id]` COMPLETED |
| `<ModelLeaderboard>` | `ModelLeaderboard.tsx` *(nouveau)* | `artifacts, best_score` | barres SVG | `/runs/[id]` COMPLETED |
| `<RunNarrative>` | `RunNarrative.tsx` *(nouveau)* | `run, results` | texte calculé | `/runs/[id]` COMPLETED |
| `<RunKPIs>` | `RunKPIs.tsx` *(nouveau)* | `runs[]` | 4 cartes | `/runs` |
| `<StatusBadge>` | `StatusBadge.tsx` | `status: RunStatus, className?` | 6 statuts | **Partout** (unifié v4) |
| `<ConfirmDialog>` | `ConfirmDialog.tsx` | `isOpen, title, message, isDangerous?, isLoading?, onConfirm, onCancel` | open/loading/closed | `/runs`, `/runs/[id]` |
| `<ConnectionStatus>` | `ConnectionStatus.tsx` | `isConnected, isReconnecting, lastUpdateAt?, label?` | connecté/reconnexion/déconnecté | `/runs/[id]` |
| `<ErrorAlert>` | `ErrorAlert.tsx` | `title?, message, details?, onDismiss?, onRetry?` | collapsed/expanded | Toutes les pages |
| `<LoadingSpinner>` | `LoadingSpinner.tsx` | `message?, size?` | sm/md/lg | Toutes les pages |
| `<WizardStepper>` | `WizardStepper.tsx` *(nouveau)* | `steps[], currentStep, onStepClick?` | completed/current/pending | `/runs/create` |
| `<RunSummaryPanel>` | `RunSummaryPanel.tsx` *(nouveau)* | `dataset?, formData, estimatedDuration?` | — | `/runs/create` |

### 6.2 `<ConfirmDialog>` — spécification complète

**Props**

| Prop | Type | Requis | Défaut | Description |
|---|---|---|---|---|
| `isOpen` | `boolean` | Oui | — | Contrôle la visibilité |
| `title` | `string` | Oui | — | Titre de la modale (h2) |
| `message` | `string \| ReactNode` | Oui | — | Corps du message |
| `confirmText` | `string` | Non | `'Confirmer'` | Libellé bouton de confirmation |
| `cancelText` | `string` | Non | `'Annuler'` | Libellé bouton d'annulation |
| `isDangerous` | `boolean` | Non | `false` | Bouton confirm rouge si `true` |
| `isLoading` | `boolean` | Non | `false` | Désactive boutons + "Traitement…" |
| `onConfirm` | `() => void \| Promise<void>` | Oui | — | Callback confirmation |
| `onCancel` | `() => void` | Oui | — | Callback annulation |

**Comportements requis v4**

- `role="dialog"` + `aria-modal="true"` + `aria-labelledby={titleId}` sur le conteneur.
- Au montage : focus automatique sur le bouton "Annuler" (`autoFocus`).
- `Escape` déclenche `onCancel`.
- Clic sur l'overlay (`bg-black bg-opacity-50`) déclenche `onCancel`.
- Fermeture avec animation : `scale-95 → scale-100` (100ms) à l'ouverture, `scale-100 → scale-95` + `opacity-0` (75ms) à la fermeture.
- `isLoading = true` : les deux boutons sont `disabled`. Le texte du bouton confirm devient "Traitement…".

**Structure HTML requise**

```html
<div role="dialog" aria-modal="true" aria-labelledby="dialog-title"
     class="fixed inset-0 z-50 flex items-center justify-center p-4">
  <!-- Overlay -->
  <div class="absolute inset-0 bg-black bg-opacity-50"
       onClick={onCancel} aria-hidden="true" />
  <!-- Contenu -->
  <div class="relative bg-white rounded-lg shadow-lg max-w-md w-full p-6
              transition-all duration-100 scale-100">
    <h2 id="dialog-title">…</h2>
    <p>…</p>
    <div class="flex gap-3 justify-end mt-6">
      <button autoFocus onClick={onCancel}>Annuler</button>
      <button onClick={onConfirm}>Confirmer</button>
    </div>
  </div>
</div>
```

### 6.3 `<ConnectionStatus>` — spécification v4

**Props**

| Prop | Type | Requis | Défaut |
|---|---|---|---|
| `isConnected` | `boolean` | Oui | — |
| `isReconnecting` | `boolean` | Non | `false` |
| `lastUpdateAt` | `Date \| null` | Non | `null` |
| `label` | `string` | Non | `'Temps réel'` |

**Rendu par état**

| `isConnected` | `isReconnecting` | Dot | Couleur texte | Texte |
|---|---|---|---|---|
| `true` | `false` | Vert `animate-pulse` | `text-green-700` | `{label} connecté` |
| `false` | `true` | Orange `animate-spin` | `text-orange-600` | `Reconnexion…` |
| `false` | `false` | Gris statique | `text-gray-500` | `Snapshot uniquement · {lastUpdateAt formaté}` |

### 6.4 `<ErrorAlert>` — spécification v4

**Props ajoutées**

| Prop | Type | Requis | Défaut |
|---|---|---|---|
| `onRetry` | `() => void` | Non | `undefined` |

Si `onRetry` est fourni, afficher un bouton [Réessayer] à côté du message. `onDismiss` et `onRetry` peuvent coexister.

**Attribut ARIA requis** : `role="alert"` sur le conteneur racine. Cette attribution garantit l'annonce automatique aux lecteurs d'écran sans `aria-live` explicite.

### 6.5 `<StatusBadge>` — adoption uniforme

**Statuts et styles**

| Statut | Background | Texte | Libellé affiché |
|---|---|---|---|
| `CREATED` | `bg-gray-100` | `text-gray-700` | Créé |
| `QUEUED` | `bg-yellow-100` | `text-yellow-800` | En file |
| `RUNNING` | `bg-blue-100` | `text-blue-800` | En cours |
| `COMPLETED` | `bg-green-100` | `text-green-800` | Terminé |
| `FAILED` | `bg-red-100` | `text-red-800` | Échoué |
| `CANCELLED` | `bg-gray-100` | `text-gray-600` | Annulé |

**Règle v4** : `<StatusBadge>` remplace **toutes** les occurrences de `STATUS_COLORS` inline dans `runs/page.tsx` et `runs/[id]/page.tsx`. Aucune duplication n'est tolérée.

### 6.6 `<PhaseBreakdown>` — labels métier v4

**Dictionnaire de traduction obligatoire**

| Code technique | Label métier affiché | Description hover |
|---|---|---|
| `CSV_PARSE` | Lecture et validation des données | "Vérification du format, encodage, structure du fichier" |
| `DEDUP` | Nettoyage des doublons | "Identification et suppression des lignes identiques" |
| `SPLIT` | Préparation des jeux train / test | "Partitionnement stratifié selon la stratégie choisie" |
| `PREFILTER_PHASE` | Analyse des variables pertinentes | "Élimination des variables à faible information" |
| `CANDIDATE_GEN` | Génération des configurations candidates | "Création de {N} configurations à évaluer" |
| `PHASE1_SCREENING` | Évaluation rapide — tri des {N} candidats | "Évaluation légère pour éliminer les configurations sous-performantes" |
| `PHASE2_CONFIRMATION` | Sélection approfondie — top {N} confirmés | "Validation complète des meilleures configurations" |
| `PHASE3_FINAL` | Affinage final — champion désigné | "Optimisation des hyperparamètres du modèle champion" |
| `PHASE4_SUBMISSION` | Validation et packaging des résultats | "Génération des artifacts et vérification de qualité" |

**Règle de formatage** : `{N}` est remplacé par la valeur réelle reçue depuis l'API si disponible, sinon la variable est omise (pas de `{N}` littéral visible).

### 6.7 `<PageHeader>` — props inchangées

| Prop | Type | Requis | Défaut | Description |
|---|---|---|---|---|
| `title` | `string` | Oui | — | Affiché en `text-4xl font-bold` |
| `subtitle` | `string` | Non | — | Sous le titre en `text-gray-600` |
| `actions` | `ReactNode` | Non | — | Zone droite |
| `showNav` | `boolean` | Non | `true` | Affiche Back / Forward / Runs |
| `backHref` | `string` | Non | — | Override de `router.back()` |

`isHome` calculé depuis `usePathname()` : masque le bouton "⌂ Runs" si `pathname === '/' || pathname === '/runs'`.

---

## 7. Hooks front-end

### 7.1 `useAuth`

**Retours**

| Retour | Type | Description |
|---|---|---|
| `user` | `AuthUser \| null` | `{ id, email, role }` — `null` si non authentifié |
| `isLoading` | `boolean` | `true` pendant le premier GET `/auth/me` |
| `isAuthenticated` | `boolean` | Alias `user !== null` |
| `authState` | `'loading' \| 'authenticated' \| 'anonymous' \| 'degraded'` | État précis de la session |
| `authError` | `string \| null` | Message d'erreur si vérification échouée |
| `logout` | `() => Promise<void>` | POST `/auth/logout` + reset + redirect |
| `checkAuth` | `() => Promise<void>` | Vérifie la session à la demande |

**Comportement** : polling toutes les **30 secondes** (pas 5 secondes — voir section 12.2 Performance). Basculer sur événement `focus` pour une vérification immédiate au retour sur l'onglet.

**Correction du stale-closure** : utiliser `useRef` pour stocker `user` dans la logique de transition vers `'degraded'` :

```typescript
const userRef = useRef(user);
useEffect(() => { userRef.current = user; }, [user]);

// Dans checkAuth :
setAuthState(prev =>
  userRef.current ? 'degraded' : prev === 'loading' ? 'degraded' : prev
);
```

### 7.2 `useRunUpdates`

**Paramètres**

| Paramètre | Type | Défaut | Description |
|---|---|---|---|
| `runId` | `string` | — | Identifiant du run |
| `enabled` | `boolean` | `true` | `false` → SSE non ouvert |
| `onUpdate` | `(update: RunUpdate) => void` | — | Callback sur message |
| `onError` | `(error: Error) => void` | — | Callback sur erreur |

**Retours**

| Retour | Type | Description |
|---|---|---|
| `isConnected` | `boolean` | Connexion active |
| `isReconnecting` | `boolean` | **Nouveau v4** — tentative de reconnexion en cours |
| `lastUpdate` | `RunUpdate \| null` | Dernier update reçu |
| `error` | `Error \| null` | Dernière erreur SSE |

**Stratégie de reconnexion** : délai exponentiel `min(1000 × 2^attempt, 10000)` ms. Nettoyage complet à l'unmount.

**Types de messages `RunUpdate`**

```typescript
type RunUpdateType =
  | 'initial'
  | 'status_changed'
  | 'metrics_updated'
  | 'artifacts_added'
  | 'error';

interface RunUpdate {
  type: RunUpdateType;
  run?: {
    id: string;
    status: string;
    best_score?: number | null;
    progress_percent?: number;
    current_phase?: string;
    eta_remaining_seconds?: number | null;
    eta_total_seconds?: number | null;
    eta_confidence?: 'high' | 'medium' | 'low' | 'none' | null;
    createdAt: string;
    updatedAt: string;
  };
  error?: string;
}
```

### 7.3 `useRunMonitoring` *(nouveau — v4)*

**Centralise les 3 sources de données du monitoring** actuellement dispersées dans `runs/[id]/page.tsx`, `PhaseBreakdown.tsx` et `ProgressBar.tsx`.

```typescript
interface UseRunMonitoringReturn {
  run: Run | null;
  phases: Phase[];
  results: Results | null;
  isLoading: boolean;
  error: string | null;
  resultsError: string | null;
  sseConnected: boolean;
  sseReconnecting: boolean;
  sseLastUpdateAt: Date | null;
  refetchSnapshot: () => Promise<void>;
  refetchResults: () => Promise<void>;
}

function useRunMonitoring(runId: string): UseRunMonitoringReturn;
```

**Comportements** :
- Suspends tous les timers si `document.visibilityState === 'hidden'` (événement `visibilitychange`).
- Phase polling : 1,5 s si `RUNNING || QUEUED`, arrêt sinon.
- Tick local : 1 s pour countdown ETA (dans `useRunMonitoring`, pas dans les composants d'affichage).
- SSE merge : `setRun(prev => ({ ...prev, ...update.run }))`.
- Sur COMPLETED via SSE : `fetchResults()` automatique.

---

## 8. Écran de configuration des paramètres

> Correspond à l'étape 3 du wizard E4 (`RunConfigStep`). Zéro champ texte libre. Chaque paramètre est contraint à un ensemble de valeurs valides.

### 8.1 Layout

```
┌──────────────────────────────────────────────────────────┐
│  [● 1. Dataset] ────── [● 2. Source] ────── [● 3. Config]│
│  Dataset : fraud_v2.csv                 [← Modifier]     │
│──────────────────────────────────────────────────────────│
│  SECTION 1 — Cible et type de tâche                      │
│  Colonne cible *                                         │
│  [is_fraud ▾]    ✓ Classification détectée               │
│                  "98,2% de valeurs binaires (0/1)"        │
│                  "Métrique recommandée : AUC"             │
│                                                          │
│  ● Classification   ○ Régression                         │
│──────────────────────────────────────────────────────────│
│  SECTION 2 — Métrique d'optimisation                     │
│  [AUC ●] [Accuracy] [F1] [Précision] [Rappel]           │
│  (onglets pill, liste filtrée par taskType)              │
│──────────────────────────────────────────────────────────│
│  SECTION 3 — Validation croisée                          │
│  ● Stratified K-Fold  (recommandé pour classification)   │
│  ○ K-Fold                                                │
│  ○ Time Series Split                                     │
│  ○ Aucune validation                                     │
│──────────────────────────────────────────────────────────│
│  SECTION 4 — Familles de modèles *                       │
│  Preset : [⚡ Fast]  [⚖ Balanced ●]  [🔭 Exploration]   │
│                                                          │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐    │
│  │ XGBoost  ✓   │ │ LightGBM ✓   │ │Random Forest │    │
│  │ Boosting opt.│ │ Rapide, robst│ │ Bagging      │    │
│  └──────────────┘ └──────────────┘ └──────────────┘    │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐    │
│  │ Log. Regress.│ │ Neural Net   │ │    SVM       │    │
│  │ Baseline     │ │ Réseau prof. │ │ Kernel       │    │
│  └──────────────┘ └──────────────┘ └──────────────┘    │
└──────────────────────────────────────────────────────────┘
```

### 8.2 Colonne cible (`targetColumn`)

| Attribut | Valeur |
|---|---|
| Contrôle UI | `<select>` depuis colonnes du dataset |
| Valeurs disponibles | Colonnes CSV parsées (upload) ou schéma API (existant) |
| Valeur par défaut | Colonne dont le nom contient `target`, `label`, `y`, `class`, `output`, `is_` — sinon vide |
| Auto-détection | Heuristique déclenchée sur sélection de la colonne |
| État sans colonnes | `<select>` disabled + "Chargement des colonnes…" (existant) ou "Aucune colonne détectée" |
| Validation | Requis. Si dataset existant : doit appartenir à `existingDatasetColumns[]` |
| Indicateur visuel | "✓ [Type] détecté — [Explication en 1 phrase]" en vert sous le select |
| Champ texte libre | **NON** — même en cas de dégradation |

**Texte d'explication affiché** (calculé localement) :

```
Classification : "X% de valeurs binaires (0/1)" ou "Y valeurs uniques sur Z lignes"
Régression : "Valeurs continues entre [min] et [max]"
```

### 8.3 Type de tâche (`taskType`)

| Attribut | Valeur |
|---|---|
| Contrôle UI | 2 boutons radio — jamais `<select>`, jamais texte libre |
| Options | `● Classification` / `○ Régression` |
| Valeur par défaut | `'classification'` |
| Auto-détection (upload) | `unique.size <= 10` → classification ; sinon régression |
| Effet de bord | Changement → réinitialise `metric` à la première valeur de la liste filtrée |
| Indicateur | "✓ auto-détecté depuis les données" en vert si `taskTypeAutoDetected` |

**Heuristique d'inférence** (`inferTaskType`) — algorithme conservé de `run-form-utils.ts` :

1. Filtrer les valeurs nulles/NaN.
2. Si une valeur non-numérique → `classification`.
3. Si `unique.size <= 10` → `classification`.
4. Si toutes entières ET `unique.size <= 20` → `classification`.
5. Sinon → `regression`.

### 8.4 Métrique d'optimisation (`metric`)

| Attribut | Valeur |
|---|---|
| Contrôle UI | Onglets pill cliquables — jamais texte libre |
| Options classification | `AUC`, `Accuracy`, `F1`, `Précision`, `Rappel` |
| Options régression | `RMSE`, `MAE`, `R²`, `MAPE` |
| Valeur par défaut | `'auc'` (classification) · `'rmse'` (régression) |
| Dépendance | Liste refiltrée immédiatement si `taskType` change |
| Libellés | Affichés en majuscules |

### 8.5 Stratégie de validation croisée (`cvStrategy`)

| Valeur API | Label affiché | Description | Recommandé si |
|---|---|---|---|
| `stratified_kfold` | Stratified K-Fold | Équilibre les classes dans chaque fold | Classification (sélectionné par défaut) |
| `kfold` | K-Fold | Folds aléatoires | Régression (sélectionné par défaut) |
| `time_series_split` | Time Series Split | Respecte l'ordre temporel | Données chronologiques |
| `none` | Aucune validation | Pas de cross-validation | Très grands datasets |

| Attribut | Valeur |
|---|---|
| Contrôle UI | Boutons radio avec label + description courte — jamais texte libre |
| Valeur par défaut | `'stratified_kfold'` si classification · `'kfold'` si régression |
| Recommandation contextuelle | "(recommandé pour classification)" affiché après le label de la valeur recommandée |

### 8.6 Familles de modèles (`modelFamilies`)

| Valeur API | Label | Description courte | Vitesse relative |
|---|---|---|---|
| `logistic_regression` | Régression Logistique | Baseline linéaire | ⚡⚡⚡ |
| `random_forest` | Random Forest | Ensemble bagging | ⚡⚡ |
| `gradient_boosting` | Gradient Boosting | Boosting classique | ⚡⚡ |
| `xgboost` | XGBoost | Boosting optimisé | ⚡⚡ |
| `lightgbm` | LightGBM | Boosting rapide | ⚡⚡⚡ |
| `neural_network` | Réseau de neurones | Apprentissage profond | ⚡ |
| `svm` | SVM | Séparateur à marge | ⚡ |

| Attribut | Valeur |
|---|---|
| Contrôle UI | Cards 2×3 ou 3×2 — toggle au clic — sélection multiple |
| État non sélectionné | Bordure grise, fond blanc |
| État sélectionné | Bordure bleue épaisse + fond `blue-50` + `✓` top-right |
| Contenu card | Nom + description 1 ligne + indicateur vitesse |
| Validation | Minimum 1 modèle — "Sélectionnez au moins une famille de modèles" |

**Presets**

| Preset | Modèles inclus | CV par défaut | Durée estimée |
|---|---|---|---|
| `⚡ Fast` | `lightgbm` | Stratified K-Fold | ~2 minutes |
| `⚖ Balanced` | `xgboost`, `lightgbm`, `random_forest` | Stratified K-Fold | ~5 minutes |
| `🔭 Exploration` | Tous les 7 modèles | Stratified K-Fold | ~12 minutes |

Cliquer un preset sélectionne les modèles correspondants **et déselectionne** les autres. L'utilisateur peut ensuite modifier manuellement.

### 8.7 Project ID (`projectId`)

| Attribut | Valeur |
|---|---|
| Valeur actuelle | Hardcodée `'default'` — non exposée |
| Contrôle UI | Aucun |
| Évolution future | Si multi-projet : sélecteur de projet en en-tête du wizard, pas dans l'étape configuration |

### 8.8 Validation globale avant soumission

| Champ | Règle | Message d'erreur |
|---|---|---|
| `trainDatasetId` | Requis, non vide | "Le dataset d'entraînement est requis" |
| `targetColumn` | Requis, non vide | "La colonne cible est requise" |
| `targetColumn` (existant) | Doit appartenir à `existingDatasetColumns[]` | "Sélectionnez une colonne valide du dataset" |
| `modelFamilies` | Au moins 1 élément | "Sélectionnez au moins une famille de modèles" |
| `testDatasetId` | Optionnel | — |
| `taskType`, `metric`, `cvStrategy` | Toujours une valeur par défaut | — |

La validation est déclenchée à la soumission uniquement. Les erreurs de validation sont effacées champ par champ au fur et à mesure de la correction.

---

## 9. Ergonomie et design system

### 9.1 Convention de styling — décision v4

**Décision** : Tailwind CSS classes directes comme convention officielle. Les tokens custom (`primary`, `error`, `accent`) définis dans `tailwind.config.ts` sont adoptés **et appliqués partout**.

Actions immédiates :

1. Ajouter dans `tailwind.config.ts` :
```javascript
extend: {
  colors: {
    primary: '#2563EB',
    'primary-dark': '#1D4ED8',
    error: '#DC2626',
    'error-dark': '#B91C1C',
    success: '#16A34A',
    warning: '#D97706',
  }
}
```

2. Adopter `bg-primary`, `hover:bg-primary-dark`, `bg-error`, etc. dans **tous** les composants.
3. Adopter les classes `.btn`, `.btn-primary`, `.btn-danger`, `.btn-secondary`, `.btn-ghost`, `.card` définies dans `globals.css`.
4. `@aramis/ui` : migration planifiée Sprint 3+. En attendant, `globals.css` + tokens = source de vérité.

### 9.2 Palette de couleurs

| Token | Valeur hex | Usage sémantique | v4 : utilisé via |
|---|---|---|---|
| `primary` | `#2563EB` | CTA principaux, focus ring, liens | `bg-primary`, `text-primary` |
| `primary-dark` | `#1D4ED8` | Hover boutons primaires | `hover:bg-primary-dark` |
| `error` | `#DC2626` | Actions destructives, messages d'erreur | `bg-error`, `text-error` |
| `error-dark` | `#B91C1C` | Hover boutons danger | `hover:bg-error-dark` |
| `success` | `#16A34A` | Statut COMPLETED, scores positifs | `text-success` |
| `warning` | `#D97706` | Statut QUEUED, alertes non critiques | `text-warning` |
| `neutral-50` | `#FAFAFA` | Fond global body | `bg-neutral-50` |
| `neutral-900` | `#171717` | Texte principal | `text-neutral-900` |

### 9.3 Typographie

**Police** : Inter via `next/font/google`. Implémentation dans `layout.tsx` :

```typescript
import { Inter } from 'next/font/google';
const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={inter.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
```

`tailwind.config.ts` : `fontFamily: { sans: ['var(--font-sans)', ...defaultTheme.fontFamily.sans] }`

**Hiérarchie typographique**

| Élément | Classes Tailwind | Rendu | Règle |
|---|---|---|---|
| H1 page (PageHeader) | `text-4xl font-bold` | 2,25rem / 700 | Toujours via `PageHeader.title` |
| H2 section | `text-xl font-semibold` | 1,25rem / 600 | Dans `globals.css` |
| H3 sous-section | `text-base font-semibold` | 1rem / 600 | Dans `globals.css` |
| Body | `text-sm text-neutral-700` | 0,875rem | Standard |
| Labels formulaire | `text-sm font-medium text-gray-700` | 0,875rem / 500 | Cohérent |
| Monospace (IDs) | `font-mono text-xs` | 0,75rem | Pour UUIDs et codes |
| Score hero | `text-4xl font-bold text-success` | 2,25rem / 700 / vert | Section résultats uniquement |
| Métadonnées | `text-xs text-gray-500` | 0,75rem / gris | Timestamps, tailles |

### 9.4 Hiérarchie visuelle par écran

Pour chaque écran, la lecture visuelle suit cette progression :

| Niveau | Information | Traitement visuel |
|---|---|---|
| 1 — Hero | Score champion / statut / métrique clé | Grande taille, couleur forte, fond contrasté |
| 2 — Contexte | Phase courante, nom dataset, cible | Taille moyenne, couleur secondaire |
| 3 — Progression | Barre de progression, ETA, timeline phases | Composant dédié, densité moyenne |
| 4 — Détails | Configuration, timestamps, IDs | Petite taille, couleur atténuée |
| 5 — Actions | Boutons contextuels | Position sticky ou section dédiée |

### 9.5 Espacements et grille

| Règle | Valeur Tailwind | Pixels | Application |
|---|---|---|---|
| Fond page | `bg-neutral-50` | — | Toutes les pages protégées |
| Padding page | `py-12 px-4` | 48px V / 16px H | Toutes les pages |
| Conteneur `/runs` | `max-w-7xl mx-auto` | 1280px max | Tableau de bord |
| Conteneur `/runs/[id]` | `max-w-4xl mx-auto` | 896px max | Détail run |
| Conteneur `/runs/create` | `max-w-2xl mx-auto` | 672px max | Wizard |
| Padding card | `p-6` ou `p-8` | 24px / 32px | Selon densité |
| Gap grille config | `gap-6` | 24px | Grille 2 colonnes détail |
| Gap models | `gap-3` | 12px | Grid modèles |

### 9.6 Responsive

| Élément | Comportement actuel | Comportement v4 requis |
|---|---|---|
| Tableau `/runs` | Horizontal fixe | Cards empilées `sm:hidden` + tableau `hidden sm:table` |
| Grille `grid-cols-2` (détail) | Fixe | `grid-cols-1 sm:grid-cols-2` |
| Grille `grid-cols-3` (modèles) | Fixe | `grid-cols-2 sm:grid-cols-3` |
| `ConfirmDialog` | `max-w-md` correct | `p-4 w-full` sur `< sm` |
| Login | `max-w-md` centré | `grid grid-cols-1 md:grid-cols-2` |
| Wizard E4 | Layout unique | Panneau sticky masqué sur `< lg`, accessible via bouton |

---

## 10. Interactions et animations

### 10.1 Animations existantes (conservées)

| Élément | Classe Tailwind | Comportement | Statut v4 |
|---|---|---|---|
| Spinner chargement | `animate-spin border-t-primary` | Rotation 360° | ✓ Conservé |
| Indicateur SSE connecté | `animate-pulse bg-green-500` | Pulsation opacité | ✓ Conservé |
| Phase RUNNING (dot) | `animate-pulse bg-blue-500` | Pulsation | ✓ Conservé |
| Barre progression globale | `transition-all duration-500` | Fluide 500ms | ✓ Conservé |
| Barre progression phase | `transition-all duration-500` | Fluide 500ms | ✓ Conservé |
| Hover ligne tableau | `hover:bg-gray-50 transition` | Fond gris clair | ✓ Conservé |

### 10.2 Animations à ajouter — v4

| Interaction | Implémentation | Effet | Priorité |
|---|---|---|---|
| Pression bouton | `active:scale-95 transition-transform duration-100` | Sensation de clic physique sur tous les boutons interactifs | P1 |
| Toast notifications | `sonner` (1,5 Ko gzip) | Succès (vert), Info (bleu), Erreur (rouge) — position top-right | P1 |
| Animation modale | CSS `@keyframes` : `scale-95→scale-100` (100ms open) · `scale-100→scale-95` + `opacity-0` (75ms close) | Ouverture/fermeture fluide `ConfirmDialog` | P1 |
| Confetti completion | `canvas-confetti` (3 Ko gzip) | 2 secondes quand `status → COMPLETED` via SSE | P1 |
| Score counter | `requestAnimationFrame` : `0 → value` en 1,2s avec easing | Score s'incrémente à l'affichage des résultats COMPLETED | P1 |
| Drag & drop hover | `border-primary border-2 bg-blue-50` + `border-dashed` | Feedback visuel pendant le drag sur la zone d'upload | P1 |
| Skeleton loading | `bg-gray-200 animate-pulse` rects | Remplace spinners plein écran — formes correspondant au layout | P2 |
| Transition étapes wizard | CSS `translateX` : `slide-in-from-right` (200ms) | Transition entre étapes du wizard E4 | P2 |
| Animation lancement run | Séquence texte 2s (voir section 3.5) | Avant redirection post-création | P1 |
| Apparition section résultats | `fade-in` + `slide-up` 300ms | Quand `results` devient disponible | P2 |

**Règle d'animation v4** : toutes les animations respectent `prefers-reduced-motion`. Si `window.matchMedia('(prefers-reduced-motion: reduce)').matches` → durées réduites à 0ms pour les animations décoratives.

### 10.3 Toasts — spécification

| Type | Déclencheur | Contenu | Durée |
|---|---|---|---|
| Succès vert | Run créé avec succès | "Run #[id_tronqué] lancé" | 4s |
| Succès vert | Run supprimé | "Run supprimé" | 3s |
| Info bleu | Lien copié | "Lien copié dans le presse-papier" | 3s |
| Info bleu | PDF en cours | "Export en cours…" | Jusqu'à fin |
| Erreur rouge | Toute action API échouée | Message d'erreur API | 6s |

---

## 11. Gestion des données côté client

### 11.1 Centralisation `api/client.ts` — v4

**Toutes** les occurrences de `process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001'` dans le code sont remplacées par un client centralisé :

```typescript
// src/lib/api/client.ts

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001';

interface ApiError {
  message: string;
  errors?: Array<{ field: string; message: string }>;
  status: number;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw {
      message: errorData?.error?.message ?? `HTTP ${response.status}`,
      errors: errorData?.error?.errors,
      status: response.status,
    } satisfies ApiError;
  }

  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
  upload: <T>(path: string, formData: FormData) =>
    fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    }).then(r => r.json() as Promise<T>),
  sse: (path: string) => new EventSource(`${BASE_URL}${path}`),
};
```

### 11.2 Inventaire des appels API

| Endpoint | Méthode | Déclencheur | Corps envoyé | Réponse reçue |
|---|---|---|---|---|
| `POST /auth/login` | POST | Login submit | `{ email, password }` | Cookie session + `{ user: AuthUser }` |
| `GET /auth/me` | GET | `useAuth` (mount + 30s + focus) | — | `{ user: AuthUser }` |
| `POST /auth/logout` | POST | Clic Logout | — | — |
| `GET /runs` | GET | Mount + polling 10s | — | `Run[]` |
| `DELETE /runs/:id` | DELETE | Confirm delete | — | `204` |
| `GET /datasets` | GET | `RunForm` mount | — | `Dataset[]` |
| `POST /datasets/upload` | POST multipart | Proceed with upload | `FormData { file, name, projectId }` | `Dataset` créé |
| `GET /datasets/:id/schema` | GET | Select dataset existant | — | `{ columns: string[] }` |
| `POST /runs` | POST | RunForm submit | `RunFormData` | `Run` créé |
| `GET /runs/detail/:id` | GET | Mount `/runs/[id]` | — | `Run` (détaillé) |
| `PATCH /runs/:id/cancel` | PATCH | Confirm cancel | — | `Run` mis à jour |
| `GET /runs/:id/results` | GET | `status === 'COMPLETED'` | — | `Results + Artifact[]` |
| `GET /runs/:id/updates` | SSE | Mount `/runs/[id]` | — | `RunUpdate` stream |
| `GET /runs/:id/phases` | GET | `useRunMonitoring` (1,5s si RUNNING) | — | `{ phases: Phase[] }` |

### 11.3 Modèle de données `Run` (interface TypeScript — v4)

> **Important** : le contrat de données client est unifié en camelCase. Les champs `best_score`, `progress_percent`, etc. reçus de l'API en snake_case sont transformés à la frontière (dans `api/client.ts`) avant d'être stockés dans le state.

```typescript
interface Run {
  id: string;
  projectId: string;
  trainDatasetId: string;
  testDatasetId: string;
  targetColumn: string;
  taskType: 'classification' | 'regression';
  metric: string;
  cvStrategy: string;
  modelFamilies: string[];
  status: RunStatus;
  bestScore: number | null;        // ← camelCase unifié (API: best_score)
  progressPercent: number | null;  // ← (API: progress_percent)
  currentPhase: string | null;     // ← (API: current_phase)
  etaRemainingSeconds: number | null;
  etaTotalSeconds: number | null;
  etaConfidence: 'high' | 'medium' | 'low' | 'none' | null;
  createdAt: string;  // ISO 8601
  updatedAt: string;  // ISO 8601
}

type RunStatus =
  | 'CREATED'
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';
```

**Mapping API → client** dans `api/client.ts` :

```typescript
function mapRun(raw: Record<string, unknown>): Run {
  return {
    ...raw,
    bestScore: raw.best_score as number | null,
    progressPercent: raw.progress_percent as number | null,
    currentPhase: raw.current_phase as string | null,
    etaRemainingSeconds: raw.eta_remaining_seconds as number | null,
    etaTotalSeconds: raw.eta_total_seconds as number | null,
    etaConfidence: raw.eta_confidence as Run['etaConfidence'],
  } as Run;
}
```

### 11.4 Gestion des erreurs API

| Type d'erreur | HTTP Status | Comportement frontend |
|---|---|---|
| Non authentifié | 401 | Redirection `/login?redirect=<url>` |
| Validation échouée | 422 | `<ErrorAlert>` avec détail des champs invalides |
| Ressource introuvable | 404 | `<ErrorAlert>` "Ressource introuvable" + retour liste |
| Rate limit | 429 | `<ErrorAlert>` "Trop de requêtes — veuillez patienter X secondes" |
| Erreur serveur | 5xx | `<ErrorAlert>` + bouton [Réessayer] |
| Erreur réseau | — | `<ErrorAlert>` "Connexion impossible" + bouton [Réessayer] |

### 11.5 État client par composant

| Hook / Page | State géré | Stratégie de mise à jour |
|---|---|---|
| `useAuth` | `user, authState, authError, isLoading` | Polling 30s + focus event + on-demand |
| `useRunUpdates` | `isConnected, isReconnecting, lastUpdate, error` | EventSource + reconnexion exponentielle |
| `useRunMonitoring` | Tout le state de `/runs/[id]` + phases | Orchestrateur centralisé |
| `/runs` | `runs[], activeFilter, sortBy, searchQuery, showDeleteDialog` | Polling 10s + mutations locales |
| `RunConfigStep` | `formData, validationErrors, taskTypeAutoDetected` | État local — reset au changement de source |
| `DatasetSelectStep` | `selectedTrain, selectedTest, columns, isLoadingSchema` | Fetch schéma à la sélection |

### 11.6 SSE — logique de merge et de resync

```
EventSource ouvert sur /runs/:id/updates
│
├─ message reçu → parse JSON → onUpdate(data)
│  └─ setRun(prev => ({ ...prev, ...mapRunPartial(data.run) }))
│     └─ si status === 'COMPLETED' → fetchResults()
│
└─ error →
   ├─ isConnected = false · isReconnecting = true
   ├─ eventSource.close()
   ├─ resync HTTP : GET /runs/detail/:id (pour éviter un état incohérent)
   └─ reconnectTimer = setTimeout(
        () => setReconnectAttempt(n => n + 1),
        Math.min(1000 * Math.pow(2, attempt), 10000)
      )
   Si toutes tentatives échouées (attempt > 5) :
   └─ isReconnecting = false · indicateur "Snapshot uniquement"
```

---

## 12. Accessibilité et performance

### 12.1 Audit accessibilité v4

| Critère | État v3 | Requis v4 | Priorité |
|---|---|---|---|
| `role="dialog"` + `aria-modal` sur `ConfirmDialog` | ✗ Absent | Obligatoire (section 6.2) | **P1** |
| Focus trap dans `ConfirmDialog` | ✗ Absent | Focus sur bouton Annuler à l'ouverture · Tab circule | **P1** |
| Fermeture `Escape` sur modales | ✗ Absente | `onKeyDown Escape → onCancel` | **P1** |
| `htmlFor` / `id` associés sur tous les `<label>` | ⚠️ Partiel | Obligatoire sur tous les contrôles | **P1** |
| `role="alert"` sur `<ErrorAlert>` | ✗ Absent | Requis (section 6.4) | **P1** |
| `aria-live="polite"` sur zone de statut SSE | ✗ Absent | Sur le composant `<ConnectionStatus>` | **P1** |
| Focus visible (`:focus-visible`) | ✓ Défini | Unifier sur tous les contrôles interactifs | **P1** |
| Upload CSV (`htmlFor="csv-upload"`) | ✓ Correct | Conserver | — |
| `lang="fr"` sur `<html>` | ⚠️ `lang="en"` | Corriger si interface en français | P2 |
| `aria-live` pour updates SSE en cours | ✗ Absent | Annonces discrètes des changements de phase | P2 |
| Contraste `text-gray-600` sur blanc | ⚠️ 4,5:1 limite AA | Passer à `text-gray-700` (ratio ~5,5:1) | P2 |
| `document.title` unique par page | ✗ Titre fixe | `useEffect → document.title = "Run #[id]"` | P2 |

**Reclassification v4** : l'accessibilité est priorité **P1** (solidité produit + conformité légale) et non P0 commercial. Elle n'est pas le premier déterminant de la conversion en démo, mais elle conditionne la qualité de l'expérience quotidienne pour des utilisateurs avancés.

### 12.2 Performance front-end

| Sujet | Constat v3 | Correction v4 |
|---|---|---|
| Polling `useAuth` | Toutes les 5s | Réduit à **30s** + événement `focus` pour retour sur onglet |
| Timers simultanés en RUNNING | 3 setInterval (auth 5s + phases 1,5s + tick 1s) | Centralisés dans `useRunMonitoring` · suspendus si `visibilityState === 'hidden'` |
| Re-renders tick 1s | `ProgressBar` + `PhaseBreakdown` | Tick isolé dans `useRunMonitoring` — composants d'affichage purs |
| `sortRuns()` sans mémoïsation | Recalculé à chaque render | `useMemo([runs, activeFilter, sortBy, searchQuery])` |
| Parsing CSV synchrone | Peut bloquer sur > 5 Mo | Passage dans `Web Worker` si `file.size > 5_000_000` |
| Spinners plein écran | Tous les états de chargement | Skeletons ciblés — Sprint 2 |
| Pages 100% `'use client'` | Pas de SSR | Acceptable MVP — `/runs` peut migrer SSR initialement (Sprint 4+) |
| `swcMinify` | Activé | ✓ Conserver |
| Dépendances inutilisées | `react-query`, `zustand`, `zod`, `clsx` | Supprimer du `package.json` ou adopter (Sprint 2 : React Query pour `/runs`) |

---

## 13. Contraintes et points d'attention

### 13.1 Problèmes techniques — classification v4

| Priorité | Problème | Impact | Fichiers | Sprint |
|---|---|---|---|---|
| **P0** | Contrats de données incohérents : camelCase frontend vs snake_case API | Bugs silencieux (`bestScore` vs `best_score`) | `runs/page.tsx`, `runs/[id]/page.tsx` | 1 |
| **P0** | `StatusBadge` non utilisé — duplication `STATUS_COLORS` dans 2 pages | Incohérence visuelle garantie | `StatusBadge.tsx`, pages | 1 |
| **P0** | Credentials `demo@aramis.ai` / `demo123` visibles dans le DOM | Crédibilité produit | `login/page.tsx` | 1 |
| **P1** | URL API répétée dans tous les fichiers | Fragile — tout changement d'URL casse plusieurs fichiers | Tous les `.tsx` et hooks | 2 |
| **P1** | `RunForm.tsx` monolithique (530+ lignes) | Impossible à tester unitairement, impossible à faire évoluer vite | `RunForm.tsx` | 2 |
| **P1** | Classes `.btn-*`, `.card`, `bg-primary`, `bg-error` définies mais jamais utilisées | Convention non appliquée — `bg-primary` non résolu sans `tailwind.config` | `globals.css` + composants | 2 |
| **P1** | `@tanstack/react-query`, `zustand`, `zod`, `clsx` déclarés non utilisés | Bundle alourdi inutilement | `package.json` | 2 |
| **P2** | `projectId` hardcodé `'default'` | Empêche toute UX multi-projet future | `RunForm.tsx` | 3 |
| **P2** | Fichier résiduel `page.tsx.new` | Next.js peut l'interpréter de façon inattendue | `runs/create/` | 1 (suppression triviale) |
| **P2** | Artifacts non téléchargeables | Section résultats sans livrable tangible | `runs/[id]/page.tsx` | 2 |
| **P2** | `@aramis/ui` placeholder vide | Design system promis mais inexistant | `packages/ui/` | 3+ |

### 13.2 Ambiguïtés et décisions documentées

| Sujet | Situation | Décision v4 |
|---|---|---|
| camelCase vs snake_case | Divergence frontend/API | Mapping dans `api/client.ts` — frontend toujours en camelCase |
| SSE cross-origin | `EventSource` sans `withCredentials` | À vérifier au déploiement. Si cross-origin : remplacer par `EventSource` avec `withCredentials: true` via polyfill |
| Police exacte | `system-ui` non maîtrisé | Inter via `next/font` — Sprint 2 |
| Téléchargement artifacts | Endpoint non documenté | Implémentation côté frontend conditionnée à la disponibilité d'un URL signé par l'API |
| Multi-projet | `projectId = 'default'` hardcodé | Documenter comme limitation connue. Évolution future : sélecteur de projet en en-tête du wizard |
| Logout automatique | Transition 401 non testée explicitement | `useAuth` sur 401 → `authState = 'anonymous'` → redirect. Tester via Cypress scenario de session expirée |
| `authState = 'degraded'` | stale-closure dans useCallback | Corrigé via `useRef` (section 7.1) |

---

## 14. Plan d'action intégré

> Ce plan intègre et repriorise l'ensemble des recommandations des analyses v1–v3 et de l'audit expert. Il constitue la feuille de route de référence pour l'équipe frontend.

### 14.1 Quick wins — Sprint 1 (3–4 jours)

Objectif : rendre l'interface immédiatement crédible auprès de data scientists et décideurs. Zéro modification backend requise.

| # | Action | Fichier(s) concerné(s) | Effort | Résultat |
|---|---|---|---|---|
| 1 | Remplacer credentials DOM par bouton "Use demo account" | `login/page.tsx` | 2h | Login professionnel, crédibilité restaurée |
| 2 | Mapper snake_case → camelCase dans `api/client.ts` + unifier `StatusBadge` | `client.ts` (nouveau), `StatusBadge.tsx`, pages | 4h | Contrat de données unifié, badges cohérents |
| 3 | Supprimer `page.tsx.new` | `runs/create/` | 5min | Ambiguïté supprimée |
| 4 | Ajouter labels métier dans `PHASE_LABELS` (section 6.6) | `PhaseBreakdown.tsx` | 1h | Monitoring lisible par tout profil |
| 5 | Ajouter 4 KPIs en tête de `/runs` (spec section 3.4) | `runs/page.tsx` + `RunKPIs.tsx` (nouveau) | 3h | Tableau de bord → cockpit |
| 6 | Enrichir section résultats : texte narratif automatique + leaderboard depuis artifacts | `runs/[id]/page.tsx` + `RunNarrative.tsx` + `ModelLeaderboard.tsx` | 4h | Résultats analytiquement crédibles |
| 7 | Animation lancement run (2s séquence textuelle avant redirect) | `runs/create/page.tsx` | 2h | Moment émotionnel fort au lancement |
| 8 | Ajouter `active:scale-95` sur tous les boutons | `globals.css` (.btn) + composants | 1h | Micro-interaction premium immédiate |
| 9 | Configurer tokens Tailwind (`primary`, `error`, etc.) + adopter `.btn-*` | `tailwind.config.ts` + `globals.css` + tous composants | 3h | Convention design unifiée |
| 10 | Configurer `sonner` + premiers toasts (run créé, supprimé, copié) | `layout.tsx` + pages | 2h | Feedback d'action premium |

**Résultat Sprint 1** : l'interface passe de "formulaire interne" à "produit avec une intention de qualité visible". Les moments clés de la démo (login, lancement, résultats) sont qualitativement transformés.

### 14.2 Améliorations structurantes — Sprint 2 (5–7 jours)

Objectif : solidité, guidage utilisateur et expérience monitoring de qualité.

| # | Action | Fichier(s) | Effort | Résultat |
|---|---|---|---|---|
| 11 | Décomposer `RunForm.tsx` en `WizardStepper` + `DatasetSourceStep` + `DatasetSelectStep` + `RunConfigStep` + `RunSummaryPanel` | 5 fichiers nouveaux | 2j | Wizard guidé, maintenable, testable |
| 12 | Implémenter presets Fast / Balanced / Exploration avec specs section 8.6 | `RunConfigStep.tsx` | 4h | Réduction charge cognitive 70% |
| 13 | Aperçu dataset après upload (dimensions + signal qualité) | `DatasetSelectStep.tsx` | 4h | Acte 2 du narratif — "nous avons compris vos données" |
| 14 | Auto-détection expliquée (texte du raisonnement affiché) | `RunConfigStep.tsx` | 3h | Effet intelligence perçue |
| 15 | Centraliser `api/client.ts` + supprimer toutes les occurrences inline d'URL | `client.ts` + tous les hooks/pages | 4h | Maintenabilité drastiquement améliorée |
| 16 | `ConfirmDialog` : `role="dialog"` + focus trap + Escape + animation | `ConfirmDialog.tsx` | 3h | Solidité modale + accessibilité P1 |
| 17 | Labels et `htmlFor` sur tous les `<label>` | Tous les formulaires | 2h | Accessibilité P1 |
| 18 | `role="alert"` sur `<ErrorAlert>` | `ErrorAlert.tsx` | 1h | Annonce accessibilité |
| 19 | `useRunMonitoring` — centralisation (section 7.3) | `useRunMonitoring.ts` (nouveau) | 4h | Perf : timers centralisés, visibilitychange |
| 20 | Polling `useAuth` : 5s → 30s + focus event | `useAuth.ts` | 1h | Perf : réduction charge réseau |
| 21 | Timeline visuelle des phases (SVG nœuds) — remplace tableau | `RunTimeline.tsx` (nouveau) | 1j | Monitoring visuellement engageant |
| 22 | Confetti completion + score counter animation | `runs/[id]/page.tsx` | 3h | Moment émotionnel fort à COMPLETED |
| 23 | Bouton "Partager" + share permalink + toast | `runs/[id]/page.tsx` | 2h | Valeur post-run |
| 24 | Export PDF résultats | `lib/exportPdf.ts` (nouveau) + `runs/[id]/page.tsx` | 4h | Livrable tangible |
| 25 | Highlight RUNNING rows + onglets filtre `/runs` | `runs/page.tsx` | 3h | Pilotage cockpit |
| 26 | Responsive : grilles adaptatives + table → cards mobile | `runs/page.tsx` + `RunForm` | 3h | Solidité partage d'écran |

### 14.3 Refonte stratégique — Sprint 3 et suivants (3–8 semaines)

Objectif : qualité premium durable et scalabilité produit.

| # | Action | Effort | Impact |
|---|---|---|---|
| S1 | Police Inter via `next/font` + adoption globale | 0,5j | Premium visuel immédiat |
| S2 | Icônes `lucide-react` — remplacer emojis et flèches texte | 1j | Cohérence iconographique |
| S3 | Skeletons loading — remplacer spinners plein écran | 1j | Perception de fluidité |
| S4 | Landing page `/` avec proposition de valeur (section 3.2) | 1j | Première impression |
| S5 | Adopter `@tanstack/react-query` pour `/runs` (cache, invalidation) | 2j | Performance, expérience offline-first |
| S6 | Supprimer dépendances inutilisées (`zustand`, `zod` si non adopté, `clsx`) | 0,5j | Bundle réduit |
| S7 | Implémenter `@aramis/ui` réel : `Button`, `Badge`, `Card`, `Modal`, `Timeline`, `Leaderboard`, `ScoreHero` | 3–4 sem. | Design system durable |
| S8 | Comparateur runs `/runs/compare?ids=a,b` | 2j | Valeur analytique avancée |
| S9 | `aria-live` sur zone de statut SSE + titre `document.title` unique | 1j | Accessibilité complète |
| S10 | `prefers-reduced-motion` sur toutes les animations | 0,5j | Accessibilité animations |
| S11 | `@aramis/shared` : étendre les types partagés — `RunStatus` enum + interfaces | 1j | Contrat de données partagé |

---

## 15. Annexes

### 15.1 Inventaire des fichiers analysés

| Chemin | Rôle | État v4 |
|---|---|---|
| `apps/web/src/app/layout.tsx` | Root layout — metadata, body, globals.css | Modifier : Inter font |
| `apps/web/src/app/globals.css` | Styles globaux — Tailwind + utilitaires | Modifier : adopter tokens |
| `apps/web/src/app/page.tsx` | Redirect root → /runs | Modifier : landing légère |
| `apps/web/src/app/login/page.tsx` | Authentification | Modifier : split-screen + bouton démo |
| `apps/web/src/app/runs/page.tsx` | Liste des runs | Modifier : KPIs + onglets + highlight |
| `apps/web/src/app/runs/runs-list-utils.ts` | Fonctions pures : `sortRuns()` | Conserver + ajouter `filterRuns()` |
| `apps/web/src/app/runs/create/page.tsx` | Orchestration wizard | Modifier : déléguer aux sous-composants |
| `apps/web/src/app/runs/create/page.tsx.new` | Fichier résiduel | **Supprimer** |
| `apps/web/src/app/runs/[id]/page.tsx` | Détail, monitoring, résultats | Modifier : enrichissement résultats |
| `apps/web/src/components/ConfirmDialog.tsx` | Modale confirmation | Modifier : accessibilité + animation |
| `apps/web/src/components/ConnectionStatus.tsx` | Indicateur SSE | Modifier : 3 états + timestamp |
| `apps/web/src/components/ErrorAlert.tsx` | Affichage erreur | Modifier : `role="alert"` + `onRetry` |
| `apps/web/src/components/LoadingSpinner.tsx` | Spinner | Conserver pour inline — remplacer par skeletons en plein écran |
| `apps/web/src/components/PageHeader.tsx` | En-tête navigation | Conserver — props inchangées |
| `apps/web/src/components/PhaseBreakdown.tsx` | Tableau phases | Modifier : labels métier |
| `apps/web/src/components/ProgressBar.tsx` | Barre progression globale | Conserver — alimentée par `useRunMonitoring` |
| `apps/web/src/components/RunForm.tsx` | Wizard monolithique | **Décomposer** en 5 sous-composants |
| `apps/web/src/components/StatusBadge.tsx` | Badge statut | **Adopter partout** — supprimer `STATUS_COLORS` inline |
| `apps/web/src/components/run-form-utils.ts` | Utilitaires CSV + heuristique | Conserver — `inferTaskType` correct |
| `apps/web/src/hooks/useAuth.ts` | Session + polling | Modifier : 30s + focus + useRef fix |
| `apps/web/src/hooks/useRunUpdates.ts` | SSE EventSource | Modifier : `isReconnecting` + exposer dans `useRunMonitoring` |
| `apps/web/src/middleware.ts` | Protection routes | Conserver — validation `redirect` à ajouter |
| `apps/web/src/lib/api/client.ts` | **Nouveau** | Client API centralisé + mapping camelCase |
| `apps/web/src/hooks/useRunMonitoring.ts` | **Nouveau** | Centralisation monitoring |
| `apps/web/src/components/RunTimeline.tsx` | **Nouveau** | Timeline SVG phases |
| `apps/web/src/components/ResultsHero.tsx` | **Nouveau** | Hero score COMPLETED |
| `apps/web/src/components/ModelLeaderboard.tsx` | **Nouveau** | Leaderboard modèles |
| `apps/web/src/components/RunNarrative.tsx` | **Nouveau** | Texte narratif automatique |
| `apps/web/src/components/RunKPIs.tsx` | **Nouveau** | 4 KPIs `/runs` |
| `apps/web/src/components/WizardStepper.tsx` | **Nouveau** | Stepper wizard E4 |
| `apps/web/src/components/RunSummaryPanel.tsx` | **Nouveau** | Panneau récapitulatif sticky |
| `apps/web/src/lib/exportPdf.ts` | **Nouveau** | Génération PDF résultats |

### 15.2 Dépendances front-end — état v4

| Dépendance | Version | Usage v4 | Action |
|---|---|---|---|
| `next` | `^14.0.0` | ✓ App Router | Conserver |
| `react` / `react-dom` | `^18.2.0` | ✓ | Conserver |
| `typescript` | `^5.3.3` | ✓ | Conserver |
| `tailwindcss` | `^3.4.0` | ✓ — tokens adoptés | Configurer tokens |
| `vitest` | `^1.0.4` | ✓ | Conserver |
| `@aramis/shared` | `workspace:*` | Marginal (RunStatus) → Étendre | Étendre Sprint 3 |
| `@aramis/ui` | `workspace:*` | ✗ Placeholder | Implémenter Sprint 3+ |
| `@aramis/config` | `workspace:*` | ✗ Non utilisé | Clarifier ou supprimer |
| `@tanstack/react-query` | `^5.28.0` | À adopter Sprint 3 | Adopter pour `/runs` |
| `zustand` | `^4.4.0` | ✗ Non utilisé | Supprimer si non adopté |
| `zod` | `^3.22.4` | ✗ Non utilisé dans web | Adopter pour validation API ou supprimer |
| `clsx` | `^2.0.0` | ✗ Non utilisé | Supprimer (Tailwind merge suffisant) |
| `sonner` | À ajouter | Toasts — Sprint 1 | Installer |
| `canvas-confetti` | À ajouter | Completion — Sprint 2 | Installer |
| `lucide-react` | À ajouter | Icônes — Sprint 3 | Installer |

### 15.3 Vérification de cohérence interne

| Assertion | Vérifiée dans |
|---|---|
| Priorisation P0/P1/P2 cohérente entre sections 1.4, 12.1 et 14 | ✓ Toutes les tables alignées |
| Labels métier section 6.6 correspondent aux codes section 3.5 | ✓ Même dictionnaire |
| Specs presets section 8.6 correspondent aux estimations durée section 3.5 | ✓ Fast=2min, Balanced=5min, Exploration=12min |
| KPIs section 3.4 calculables depuis `runs[]` sans données supplémentaires | ✓ Formules documentées section 3.4 |
| Mapping camelCase section 11.3 cohérent avec correction P0 section 13.1 | ✓ Même fichier `api/client.ts` |
| `useRunMonitoring` section 7.3 résout problèmes perf section 12.2 | ✓ Centralisation + visibilitychange |
| Texte narratif section 3.6 marqué conditionnel si données insuffisantes | ✓ "Si les artifacts ne contiennent pas…" |
| Accessibilité reclassifiée P1 cohérente avec plan d'action Sprint 2 | ✓ Actions 16–18 en Sprint 2 |
| `StatusBadge` unifié P0 Sprint 1 cohérent avec suppression `STATUS_COLORS` | ✓ Action 2 Sprint 1 |
| Aucun "mode démo" ou contenu fictif dans les specs | ✓ Sample datasets = datasets réels importés |

---

*ARAMIS — Spécification UI/UX Interface Web — v4.0 — Avril 2026*

*Ce document remplace les versions v1, v2 et v3. Il constitue la référence unique pour l'équipe frontend. Toute divergence avec le code source constitue un écart à documenter ou à corriger.*
