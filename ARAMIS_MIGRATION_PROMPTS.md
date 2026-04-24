# ARAMIS → Stitch Migration — Séquence de Prompts pour Claude Opus 4.6

> **Document généré par analyse structurelle directe des deux codebases.**
> Chaque prompt est stateless, autonome, et référence les fichiers réels.

---

## PHASE 0 — RAISONNEMENT PRÉLIMINAIRE (À NE PAS SAUTER)

### Résultats de l'inventaire structurel

#### ARAMIS — Pages et composants actuels

| ID  | Fichier | Route | Rôle |
|-----|---------|-------|------|
| A1  | `apps/web/src/app/page.tsx` | `/` | Landing page (redirect → /runs si authentifié) |
| A2  | `apps/web/src/app/login/page.tsx` | `/login` | Login split-screen |
| A3  | `apps/web/src/app/runs/page.tsx` | `/runs` | Runs Dashboard (KPI bar + tabs) |
| A4  | `apps/web/src/app/runs/create/page.tsx` | `/runs/create` | Create Run Wizard (3 steps : Dataset, Models, Configure) |
| A5  | `apps/web/src/app/runs/[id]/page.tsx` | `/runs/[id]` | Run Detail (monitoring + résultats, state-driven) |
| A6  | `apps/web/src/app/layout.tsx` | (global) | Root layout (Inter, Toaster, ErrorBoundary) |

**Composants ARAMIS existants (tous à migrer vers Stitch) :**
`ConfirmDialog`, `ConnectionStatus`, `ErrorAlert`, `ErrorBoundary`, `LoadingSpinner`, `PageHeader`,
`PhaseBreakdown`, `ProgressBar`, `ResultsDashboard`, `RunForm`, `RunKPIs`, `RunSummaryPanel`,
`RunTimeline`, `SkeletonCard`, `StatusBadge`, `WizardStepper`
**Wizard sub-composants :** `wizard/ConfigureStep`, `wizard/DatasetStep`, `wizard/ModelsStep`, `wizard/StepTransition`

---

#### STITCH — Écrans cibles (38 dossiers, 3 documents)

> **Note critique :** `aramis_automl_platform/code.html` et `aramis_landing_page/code.html`
> sont des fichiers **identiques** (diff = 0). Seul `aramis_landing_page` est la référence canonique.
> Le dossier `aramis_intelligence/` ne contient que `DESIGN.md` (pas de code.html).

| Dossier Stitch | Titre réel | Route cible ARAMIS |
|---|---|---|
| `login_screen` | Login — INTELLIGENCE OBSERVATORY | `/login` |
| `aramis_landing_page` | ARAMIS \| Zero Infrastructure. Instant Results. | `/` |
| `aramis_automl_platform` | ⚠️ DOUBLON EXACT de `aramis_landing_page` — ignorer | — |
| `runs_dashboard` | ARAMIS \| Runs Dashboard | `/runs` |
| `launch_animation` | ARAMIS \| Launch Sequence | interstitiel dans `/runs/create` |
| `run_detail_ax_9942_b` | ARAMIS \| Run #AX-9942-B (overview general) | `/runs/[id]` (onglet Overview) |
| `run_monitoring_running` | ARAMIS Intelligence - Run Detail (état RUNNING) | `/runs/[id]` (onglet Monitoring) |
| `run_results_completed_1` | ARAMIS \| Run Detail - Completed (scroll haut) | `/runs/[id]` (onglet Results, partie haute) |
| `run_results_completed_2` | ARAMIS \| Run Detail - Completed (scroll bas) | `/runs/[id]` (onglet Results, partie basse) |
| `run_configuration_detail` | ARAMIS Intelligence \| Run Configuration Detail | `/runs/[id]/config` |
| `create_run_select_data` | ARAMIS Intelligence \| Create Run (étape 1) | `/runs/create` (step 1) |
| `create_run_select_models` | ARAMIS Intelligence - Models (étape 2) | `/runs/create` (step 2) |
| `create_run_configuration` | ARAMIS \| Create Run Wizard (étape 3) | `/runs/create` (step 3) |
| `create_run_advanced_parameters` | ARAMIS Intelligence - Experimental Parameters (étape 4) | `/runs/create` (step 4) |
| `select_dataset_variant` | ARAMIS Intelligence - Select Training Source | modale/drawer dans `/runs/create` step 1 |
| `model_performance_deep_dive_1` | ARAMIS Intelligence \| Run #AX-9942-B Performance (haut) | `/runs/[id]/performance` |
| `model_performance_deep_dive_2` | ARAMIS Intelligence \| Run #AX-9942-B Performance (bas) | `/runs/[id]/performance` |
| `accuracy_deep_dive_analysis_1` | Accuracy Trend Analysis (haut) | `/runs/[id]/accuracy` |
| `accuracy_deep_dive_analysis_2` | Accuracy Trend Analysis (bas) | `/runs/[id]/accuracy` |
| `model_comparison_dashboard` | Model Comparison \| ARAMIS Intelligence | `/runs/[id]/models` |
| `model_inspector_xgboost_v4_pro_1` | Model Inspector — XGBoost v4 Pro (haut) | `/runs/[id]/models/[modelId]` |
| `model_inspector_xgboost_v4_pro_2` | Model Inspector — XGBoost v4 Pro (bas) | `/runs/[id]/models/[modelId]` |
| `champion_performance_metrics_1` | ARAMIS Intelligence \| Champion Model Performance (haut) | `/runs/[id]/champion` |
| `champion_performance_metrics_2` | ARAMIS Intelligence \| Champion Model Performance (bas) | `/runs/[id]/champion` |
| `advanced_performance_analytics` | ARAMIS Intelligence - Performance Metrics | `/runs/[id]/analytics` |
| `global_feature_importance_detail` | ARAMIS Intelligence \| Global Feature Importance | `/runs/[id]/features` |
| `feature_analysis_annual_income_normalized` | ARAMIS \| Feature Deep-Dive | `/runs/[id]/features/[featureId]` |
| `feature_engineering_impact_view` | Feature Engineering Impact \| ARAMIS Intelligence | `/runs/[id]/features/engineering` |
| `feature_influence_matrix` | Feature Influence Matrix | `/runs/[id]/features/matrix` |
| `data_preprocessing_run_ax_9942_b_1` | ARAMIS Intelligence \| Data Preprocessing (haut) | `/runs/[id]/preprocessing` |
| `data_preprocessing_run_ax_9942_b_2` | ARAMIS Intelligence \| Preprocessing Run #AX-9942-B (bas) | `/runs/[id]/preprocessing` |
| `preprocessing_pipeline_flowchart` | ARAMIS Intelligence - Preprocessing V2 | `/runs/[id]/preprocessing/pipeline` |
| `file_browser_interface` | (Dataset browser — File Browser) | `/datasets` |
| `upload_new_dataset_1` | Upload Dataset \| ARAMIS Intelligence (étape 1) | `/datasets/upload` |
| `upload_new_dataset_2` | ARAMIS Intelligence - Dataset Upload (étape 2) | `/datasets/upload` |
| `dataset_detail_analytics_view` | ARAMIS Intelligence - Dataset Details (vue analytics) | `/datasets/[id]` |
| `dataset_detail_customer_behavior_v4.parquet` | ARAMIS Intelligence \| customer_behavior_v4.parquet | `/datasets/[id]` |
| `sensor_monitoring_dashboard` | ARAMIS Intelligence \| Sensor Observatory | `/monitoring` |

---

#### Table de correspondance ARAMIS → Stitch

| Écran ARAMIS | Route | Fichier source | Équivalent Stitch | Action |
|---|---|---|---|---|
| Landing (E1) | `/` | `app/page.tsx` | `aramis_landing_page` | REPLACE |
| Login | `/login` | `app/login/page.tsx` | `login_screen` | REPLACE |
| Runs Dashboard | `/runs` | `app/runs/page.tsx` | `runs_dashboard` | REPLACE |
| Create Run Wizard | `/runs/create` | `app/runs/create/page.tsx` | `create_run_select_data` + `_select_models` + `_configuration` + `_advanced_parameters` | REPLACE + EXPAND (3 steps → 4 steps + modale) |
| Run Detail | `/runs/[id]` | `app/runs/[id]/page.tsx` | `run_detail_ax_9942_b` + `run_monitoring_running` + `run_results_completed_1/_2` | REPLACE + TABS |
| Root Layout | — | `app/layout.tsx` | `DESIGN.md` tokens + sidebar Stitch | REPLACE |
| Composants (×20) | — | `src/components/*` | Stitch dark design system | REPLACE TOTAL |
| *(aucun équivalent)* | `/runs/[id]/config` | — | `run_configuration_detail` | NEW |
| *(aucun équivalent)* | `/runs/[id]/performance` | — | `model_performance_deep_dive_1/_2` | NEW |
| *(aucun équivalent)* | `/runs/[id]/accuracy` | — | `accuracy_deep_dive_analysis_1/_2` | NEW |
| *(aucun équivalent)* | `/runs/[id]/models` | — | `model_comparison_dashboard` | NEW |
| *(aucun équivalent)* | `/runs/[id]/models/[modelId]` | — | `model_inspector_xgboost_v4_pro_1/_2` | NEW |
| *(aucun équivalent)* | `/runs/[id]/champion` | — | `champion_performance_metrics_1/_2` | NEW |
| *(aucun équivalent)* | `/runs/[id]/analytics` | — | `advanced_performance_analytics` | NEW |
| *(aucun équivalent)* | `/runs/[id]/features` | — | `global_feature_importance_detail` | NEW |
| *(aucun équivalent)* | `/runs/[id]/features/[featureId]` | — | `feature_analysis_annual_income_normalized` | NEW |
| *(aucun équivalent)* | `/runs/[id]/features/engineering` | — | `feature_engineering_impact_view` | NEW |
| *(aucun équivalent)* | `/runs/[id]/features/matrix` | — | `feature_influence_matrix` | NEW |
| *(aucun équivalent)* | `/runs/[id]/preprocessing` | — | `data_preprocessing_run_ax_9942_b_1/_2` | NEW |
| *(aucun équivalent)* | `/runs/[id]/preprocessing/pipeline` | — | `preprocessing_pipeline_flowchart` | NEW |
| *(aucun équivalent)* | `/datasets` | — | `file_browser_interface` | NEW |
| *(aucun équivalent)* | `/datasets/upload` | — | `upload_new_dataset_1/_2` | NEW |
| *(aucun équivalent)* | `/datasets/[id]` | — | `dataset_detail_analytics_view` + `dataset_detail_customer_behavior_v4.parquet` | NEW |
| *(aucun équivalent)* | `/monitoring` | — | `sensor_monitoring_dashboard` | NEW |
| `aramis_automl_platform` | — | — | DOUBLON EXACT de `aramis_landing_page` — **NE PAS CRÉER** | IGNORE |

**AMBIGUOUS résolus :**
- `aramis_automl_platform` vs `aramis_landing_page` : fichiers binaires identiques (diff = 0). Référence canonique = `aramis_landing_page`.
- `_1`/`_2` suffixes : captures de scroll du même écran (pas deux routes distinctes).
- `run_detail_ax_9942_b` : onglet Overview de `/runs/[id]`, distinct de monitoring et results.
- `dataset_detail_analytics_view` vs `dataset_detail_customer_behavior_v4.parquet` : même route `/datasets/[id]`, deux états différents du même composant.

---

#### Ordonnancement de la migration (Phase 3)

```
LOT 1 — Design System (P1–P2)         → Fondation, bloquant pour tous les lots suivants
LOT 2 — Layout + Nav (P3)             → Shared shell, bloquant pour toutes les pages
LOT 3 — Composants partagés (P4)      → UI atoms/molecules, bloquant pour toutes les pages
LOT 4 — Pages REPLACE (P5–P9)         → 5 routes existantes, risque de régression API ★★★
LOT 5 — Nouvelles routes Runs (P10–P16)→ Routes analytics dépendent du run_detail (P7)
LOT 6 — Nouvelles routes Datasets (P17–P18) → Indépendantes, parallélisables avec LOT 5
LOT 7 — Preprocessing + Monitoring (P19–P20) → Indépendantes
LOT 8 — Routing + Nettoyage (P21–P22) → Dernier, après toutes les pages créées
PROMPT FINAL — Vérification (PF)       → Audit de complétude postcondition
```

**Prompts à haut risque de régression (★★★) :**
- P5 (layout.tsx) : casse tous les écrans si mal exécuté
- P7 (runs/page.tsx) : route principale, hooks API complexes (`useAuth`, `api.getRuns`)
- P8 (runs/[id]/page.tsx) : SSE, state machine, 3 onglets couplés
- P21 (routing + middleware) : auth guards, redirections

**Checkpoints de vérification :**
- Après LOT 1–2 : `pnpm run build` doit passer sans erreur TypeScript
- Après LOT 3 : Vérifier visuellement la sidebar + layout sur `/login`
- Après LOT 4 : Tester le flux complet login → /runs → create → /runs/[id]
- Après LOT 5–7 : Tester la navigation inter-routes depuis `/runs/[id]`
- Avant PF : `pnpm run build && pnpm run type-check` must pass

---
---

## LOT 1 — DESIGN SYSTEM

---

## PROMPT 1 — Migration du Design System (Tailwind + CSS + Fonts)

**Périmètre** : `apps/web/tailwind.config.ts`, `apps/web/src/app/globals.css`, `apps/web/src/app/layout.tsx`
**Dépendances** : aucune (premier prompt)
**Critère de succès** : `pnpm -F web build` passe sans erreur ; le body de l'application affiche `background: #111319` (dark surface) au lieu du `bg-neutral-50` actuel ; les fonts Manrope et Inter sont chargées

---

```
Tu es un Architect-Engineer senior spécialisé en migration UI/UX React/Next.js TypeScript.

<context>
ARAMIS est un monorepo pnpm/Turborepo situé dans `apps/web/`. Il utilise Next.js avec App Router, TypeScript et Tailwind CSS.
Le design system ACTUEL est light-mode (Inter seul, neutral palette, primary #2563EB).
Le design system CIBLE est défini dans `stitch_professional_web_development/aramis_intelligence/DESIGN.md`.
</context>

<source_of_truth>
Lis le fichier `stitch_professional_web_development/aramis_intelligence/DESIGN.md` dans son intégralité AVANT toute modification.
Lis le fichier `stitch_professional_web_development/runs_dashboard/code.html` pour extraire le bloc `tailwind.config` complet (il contient les tokens de couleur Stitch en production).
</source_of_truth>

<task>
Remplace intégralement les trois fichiers suivants pour faire passer ARAMIS du light-mode au dark design system Stitch :

1. `apps/web/tailwind.config.ts`
   - Remplace TOUTES les couleurs actuelles par les tokens Stitch extraits de `runs_dashboard/code.html`
   - Ajoute les familles de polices : `display: ['Manrope', ...]`, `headline: ['Manrope', ...]`, `sans: ['Inter', ...]`, `mono: ['Roboto Mono', ...]`
   - Conserve `darkMode: 'class'` mais la classe `dark` doit être appliquée par défaut sur `<html>`
   - NE PAS supprimer la configuration `content` ni les plugins existants

2. `apps/web/src/app/globals.css`
   - Supprime toutes les déclarations de couleur light-mode actuelles
   - Applique les variables CSS des tokens Stitch en `:root` ET en `.dark`
   - Règle typographique de base : `body { font-family: 'Inter', sans-serif; background: #111319; color: #e2e2eb; }`
   - Les `h1/h2/h3` doivent utiliser `font-family: 'Manrope'` (class `font-headline`)
   - Conserve les classes utilitaires `.btn`, `.card` mais les ré-implémente selon DESIGN.md §5

3. `apps/web/src/app/layout.tsx`
   - Remplace l'import `Inter` de `next/font/google` par un import combiné `Manrope + Inter + Roboto_Mono`
   - Ajoute la classe `dark` sur `<html>` de façon permanente (dark mode par défaut, non-toggleable)
   - Change `bg-neutral-50 text-neutral-900` en `bg-surface text-on-surface` sur `<body>`
   - NE PAS modifier la structure ErrorBoundary, Toaster, ni le lien skip-to-content

</task>

<analysis_required>
AVANT de générer tout code, produis un bloc <analysis> qui liste :
- Les 5 tokens de couleur les plus critiques extraits du HTML Stitch (avec leurs valeurs hex)
- Les breakpoints CSS à conserver
- Les classes `.btn` et `.card` à ré-implémenter avec leurs équivalents Stitch
</analysis_required>

<constraints>
- NE PAS utiliser de couleurs hardcodées dans globals.css — utiliser uniquement les tokens CSS vars ou classes Tailwind Stitch
- NE PAS modifier les fichiers en dehors du périmètre ci-dessus
- NE PAS changer la logique d'authentification ou de routing dans layout.tsx
- Le build TypeScript ne doit pas introduire de nouvelles erreurs
</constraints>

<success_criterion>
Critère binaire : après `pnpm -F web build`, inspecter le HTML généré de n'importe quelle page → `<html class="dark">` présent, `<body>` contient `bg-surface text-on-surface`, et le CSS bundle contient `#111319` comme couleur de fond.
</success_criterion>
```

---

## PROMPT 2 — Extraction des Tokens Stitch et Création de `design-tokens.ts`

**Périmètre** : nouveau fichier `apps/web/src/lib/design-tokens.ts` + mise à jour `apps/web/src/lib/` uniquement
**Dépendances** : P1 (tailwind.config.ts Stitch doit être en place)
**Critère de succès** : Le fichier `design-tokens.ts` est importable sans erreur TypeScript et exporte au minimum 30 tokens nommés couvrant les 4 catégories (colors, typography, spacing, elevation)

---

```
Tu es un Architect-Engineer senior spécialisé en design systems React/TypeScript.

<context>
Le design system Stitch pour ARAMIS est défini dans :
- `stitch_professional_web_development/aramis_intelligence/DESIGN.md` (spec narrative)
- `stitch_professional_web_development/runs_dashboard/code.html` (tokens Tailwind en production)
- `stitch_professional_web_development/login_screen/code.html` (variante de tokens)
Le repo utilise TypeScript strict. Le fichier `apps/web/tailwind.config.ts` a déjà été migré vers les tokens Stitch (prompt précédent).
</context>

<task>
Crée le fichier `apps/web/src/lib/design-tokens.ts` qui centralise tous les tokens Stitch sous forme de constantes TypeScript typées.

Structure requise :

export const COLORS = {
  surface: { base: '#111319', low: '#191b22', ... }, // tous les surface-* tokens
  primary: { base: '#bac3ff', container: '#4361ee', ... },
  tertiary: { base: '#4edea3', ... },
  error: { base: '#ffb4ab', container: '#93000a', ... },
  // etc.
} as const;

export const TYPOGRAPHY = {
  fontDisplay: "'Manrope', sans-serif",
  fontData: "'Roboto Mono', monospace",
  // tailles, line-heights, letter-spacings extraits de DESIGN.md §3
} as const;

export const ELEVATION = {
  ambientShadow: '0 0 40px -5px rgba(var(--on-surface), 0.06)',
  ghostBorder: '1px solid rgba(var(--outline-variant), 0.15)',
  // etc.
} as const;

export const ANIMATION = {
  transitionSmooth: 'transition-all duration-200 ease-out',
  pulseActive: 'animate-pulse',
} as const;
</task>

<analysis_required>
AVANT de générer le code, produis un bloc <analysis> qui :
1. Liste les tokens présents dans DESIGN.md §7 (Implementation Tokens table)
2. Identifie les tokens supplémentaires présents dans runs_dashboard/code.html mais absents de DESIGN.md
3. Signale tout conflit de valeur entre les deux sources
</analysis_required>

<constraints>
- NE PAS créer de dépendances circulaires avec tailwind.config.ts
- NE PAS exporter des valeurs dynamiques (tout doit être `as const`)
- NE PAS modifier de fichiers existants en dehors du nouveau fichier créé
</constraints>

<success_criterion>
Critère binaire : `import { COLORS } from '@/lib/design-tokens'` fonctionne dans un fichier tsx sans erreur TypeScript ; `COLORS.surface.base === '#111319'` est vrai à la compilation.
</success_criterion>
```

---
---

## LOT 2 — LAYOUT ET NAVIGATION

---

## PROMPT 3 — Création du Layout Principal Stitch (Sidebar + Shell)

**Périmètre** : `apps/web/src/components/AppShell.tsx` (nouveau), `apps/web/src/components/Sidebar.tsx` (nouveau), `apps/web/src/app/layout.tsx` (mise à jour)
**Dépendances** : P1 (design tokens), P2 (design-tokens.ts)
**Critère de succès** : La sidebar Stitch s'affiche sur toutes les routes sauf `/login` et `/` ; elle contient exactement les 5 liens de navigation visibles dans `runs_dashboard/code.html` (Runs, Datasets, Models, Deployments + un lien supplémentaire) ; `pnpm -F web build` passe

---

```
Tu es un Architect-Engineer senior spécialisé en layout Next.js App Router avec TypeScript.

<context>
ARAMIS utilise Next.js App Router (`apps/web/src/app/`). Le layout actuel (`layout.tsx`) est un layout racine sans sidebar.
Le design Stitch introduit une sidebar de navigation latérale persistante, visible sur TOUTES les routes authentifiées.
Référence visuelle : `stitch_professional_web_development/runs_dashboard/code.html` — inspecte le bloc HTML correspondant à la sidebar (navigation latérale gauche).
Routes NON authentifiées (pas de sidebar) : `/` et `/login`.
</context>

<task>

**Étape 1 — Crée `apps/web/src/components/Sidebar.tsx`**
Extrais la sidebar exactement telle qu'elle apparaît dans `runs_dashboard/code.html` :
- Logo "Project ARAMIS" avec tagline "V3.4 Intelligence"
- 5 liens de navigation avec icônes Material Symbols Outlined
- Lien actif : fond `surface-container-high` + texte `primary-container`
- Lien inactif : texte `on-surface-variant/60` + hover `surface-container-high/50`
- Utilisez Next.js `<Link>` et `usePathname()` pour le highlighting actif
- Les hrefs doivent correspondre aux routes réelles : `/runs`, `/datasets`, `/runs/create`, `/monitoring`, et une 5ème déduite du HTML

**Étape 2 — Crée `apps/web/src/components/AppShell.tsx`**
Composant wrapper `'use client'` qui :
- Affiche la Sidebar à gauche (fixed, largeur ~240px) si `pathname !== '/'` ET `pathname !== '/login'`
- Affiche `{children}` dans une zone `main` avec `ml-[240px]` si sidebar visible, sinon pleine largeur
- Intègre `useAuth()` pour rediriger vers `/login` si non authentifié ET que la route n'est pas `/` ni `/login`

**Étape 3 — Mets à jour `apps/web/src/app/layout.tsx`**
Enveloppe `{children}` dans `<AppShell>` à la place du fragment actuel.
Conserve `<ErrorBoundary>` et `<Toaster>`.

</task>

<analysis_required>
AVANT de générer le code, produis un bloc <analysis> contenant :
1. La liste exacte des 5+ liens de nav extraits du HTML `runs_dashboard/code.html` (texte + icône + href cible)
2. La structure CSS exacte de la sidebar (classes Tailwind) extraite du même fichier
3. Le mécanisme de highlighting actif à implémenter (usePathname + startsWith ou exact match)
</analysis_required>

<constraints>
- NE PAS utiliser de state management externe (Zustand, Redux) — usePathname suffit
- NE PAS casser l'auth guard existant dans `middleware.ts`
- La sidebar doit être `position: fixed` (pas sticky) pour rester visible au scroll
- NE PAS modifier `apps/web/src/middleware.ts` dans ce prompt
- Les composants doivent être en TypeScript strict avec props typées
</constraints>

<success_criterion>
Critère binaire : naviguer vers `/runs` affiche la sidebar avec le lien "Runs" en état actif (fond `surface-container-high`), et naviguer vers `/login` n'affiche pas de sidebar.
</success_criterion>
```

---
---

## LOT 3 — COMPOSANTS PARTAGÉS

---

## PROMPT 4 — Migration des Composants UI Partagés (Stitch Style)

**Périmètre** : `apps/web/src/components/` — les 16 fichiers tsx existants UNIQUEMENT
**Dépendances** : P1 (design system), P2 (tokens), P3 (AppShell)
**Critère de succès** : Tous les composants compilent sans erreur TypeScript ; aucun composant ne contient de classe Tailwind `bg-white`, `text-gray-*`, `text-neutral-*`, `bg-neutral-*`, ni de couleur light-mode

---

```
Tu es un Architect-Engineer senior spécialisé en migration de composants React vers un design system dark.

<context>
ARAMIS utilise un set de composants UI dans `apps/web/src/components/`. Ces composants sont actuellement codés avec un design light-mode (Inter, bg-white, neutral palette).
Le design system Stitch cible est dark (`surface: #111319`, palette Material You dark).
Référence de vérité : `stitch_professional_web_development/aramis_intelligence/DESIGN.md` §5 (Components & Interaction Patterns).

Fichiers à migrer (liste exhaustive, ne pas en omettre) :
- ConfirmDialog.tsx, ConnectionStatus.tsx, ErrorAlert.tsx, ErrorBoundary.tsx
- LoadingSpinner.tsx, PageHeader.tsx, PhaseBreakdown.tsx, ProgressBar.tsx
- ResultsDashboard.tsx, RunForm.tsx, RunKPIs.tsx, RunSummaryPanel.tsx
- RunTimeline.tsx, SkeletonCard.tsx, StatusBadge.tsx, WizardStepper.tsx
- wizard/ConfigureStep.tsx, wizard/DatasetStep.tsx, wizard/ModelsStep.tsx, wizard/StepTransition.tsx
</context>

<task>
Pour CHAQUE composant listé :
1. Conserve l'interface TypeScript (props) et la logique fonctionnelle strictement inchangées
2. Remplace UNIQUEMENT le JSX/className pour appliquer le design Stitch
3. Applique les règles de DESIGN.md :
   - Cards : `bg-surface-container-low rounded-xl` (pas de border)
   - Buttons primary : `bg-primary-container text-on-primary-container` avec gradient sur hover
   - StatusBadge : couleur bg à 10% opacity + texte 100% opaque (tertiary pour succès, error pour échec)
   - WizardStepper : layout vertical gauche, steps actifs en `primary` pulse, complétés en `tertiary` check
   - SkeletonCard : animation pulse sur `surface-container-high`
   - ProgressBar : fond `surface-container-high`, fill `primary-container`
   - LoadingSpinner : couleur `primary`
   - ErrorAlert : fond `error-container`, texte `on-error-container`

Règles absolues :
- AUCUNE classe `bg-white`, `bg-gray-*`, `bg-neutral-*`, `text-gray-*`, `text-neutral-*` ne doit subsister
- AUCUNE border visible (1px solid) sauf `ring` pour focus a11y
- Shadows : uniquement `shadow-[0_0_40px_-5px_rgba(0,0,0,0.06)]` si nécessaire
</task>

<analysis_required>
AVANT de générer le code, produis un bloc <analysis> qui :
1. Identifie les 3 composants les plus risqués à migrer (ceux avec la logique UI la plus couplée au style)
2. Liste les classes light-mode les plus fréquentes à remplacer et leur équivalent Stitch
3. Signale tout composant dont la logique fonctionnelle (hooks, callbacks) devra être préservée à l'identique
</analysis_required>

<constraints>
- Ne PAS modifier les signatures de props ni les hooks internes
- Ne PAS supprimer de composants — tous doivent être migrés, même s'ils ne sont pas encore utilisés
- Ne PAS modifier les fichiers de test `.test.ts`
- Traite les composants dans l'ordre : StatusBadge → SkeletonCard → LoadingSpinner → ErrorAlert → les autres
</constraints>

<success_criterion>
Critère binaire : `pnpm -F web type-check` passe sans erreur ; grepping `bg-white\|bg-gray\|bg-neutral` dans `apps/web/src/components/` retourne 0 résultats.
</success_criterion>
```

---
---

## LOT 4 — MIGRATION DES PAGES EXISTANTES (REPLACE)

---

## PROMPT 5 — Remplacement de `/login` → `login_screen`

**Périmètre** : `apps/web/src/app/login/page.tsx` uniquement
**Dépendances** : P1, P3 (AppShell gère déjà la sidebar — login n'en a pas), P4 (composants)
**Critère de succès** : La page `/login` affiche le layout split-screen dark de `login_screen/code.html` ; le form de connexion fonctionne (appel API `POST /api/auth/login` préservé) ; aucune régression sur le redirect post-login

---

```
Tu es un Architect-Engineer senior spécialisé en migration UI React/Next.js TypeScript.

<context>
Fichier cible : `apps/web/src/app/login/page.tsx`
Référence visuelle Stitch : `stitch_professional_web_development/login_screen/code.html`
Design system : dark mode, Manrope pour les headlines, Inter pour les labels de form.

La logique fonctionnelle ACTUELLE à CONSERVER STRICTEMENT :
- Hook `useAuth` et sa logique de redirection post-login
- Fonction `sanitizeRedirect` (sécurité XSS sur le param `redirect`)
- Appel `api.login(email, password)` via `@/lib/api/client`
- Gestion d'erreur via `<ErrorAlert>`
- State : `email`, `password`, `isLoading`, `error`
</context>

<task>
Réécris `apps/web/src/app/login/page.tsx` en remplaçant le JSX par celui extrait de `login_screen/code.html`, tout en conservant la logique fonctionnelle ci-dessus.

Structure visuelle cible extraite de `login_screen/code.html` :
- Layout : 2 colonnes — panneau gauche illustratif (dark, branding ARAMIS), panneau droit form
- Headline du panneau de form : "INTELLIGENCE OBSERVATORY" (tagline) + titre principal
- Champs : email + password avec icônes Material Symbols Outlined, style `bg-surface-container-high rounded-xl border-none`
- Bouton submit : gradient `primary → primary-container`, pleine largeur
- Lien "Use demo account" / "Forgot password" en `text-primary/70`
- Pas de label visible pour email/password (utiliser `aria-label` pour a11y)

Adaptations techniques requises :
- Convertir le HTML statique en JSX avec les event handlers React existants
- Les classes Tailwind doivent correspondre aux tokens de `tailwind.config.ts` (déjà migré)
- Conserver `<Suspense>` autour du composant si `useSearchParams` est utilisé
</task>

<analysis_required>
AVANT de générer le code, produis un bloc <analysis> qui :
1. Liste les éléments HTML de `login_screen/code.html` qui n'ont pas d'équivalent fonctionnel dans le code actuel (éléments purement décoratifs)
2. Identifie les éléments interactifs actuels (form, button, inputs) et leur mapping vers la structure HTML cible
3. Signale tout attribut d'accessibilité manquant dans le HTML Stitch et propose comment les ajouter
</analysis_required>

<constraints>
- NE PAS modifier `apps/web/src/hooks/useAuth.ts`
- NE PAS modifier `apps/web/src/lib/api/client.ts`
- NE PAS supprimer la fonction `sanitizeRedirect`
- La page doit rester compatible avec le middleware d'auth de `apps/web/src/middleware.ts`
</constraints>

<success_criterion>
Critère binaire : naviguer vers `/login` en mode non-authentifié affiche la page dark ; soumettre les credentials de démo redirige vers `/runs` sans erreur console.
</success_criterion>
```

---

## PROMPT 6 — Remplacement de `/` → `aramis_landing_page`

**Périmètre** : `apps/web/src/app/page.tsx` uniquement
**Dépendances** : P1, P3, P4
**Critère de succès** : La page `/` affiche le landing dark de `aramis_landing_page/code.html` ; les utilisateurs authentifiés sont toujours redirigés vers `/runs` ; le CTA "Get Started" pointe vers `/runs/create` ou `/login`

---

```
Tu es un Architect-Engineer senior spécialisé en migration UI React/Next.js TypeScript.

<context>
Fichier cible : `apps/web/src/app/page.tsx`
Référence visuelle Stitch : `stitch_professional_web_development/aramis_landing_page/code.html`
NOTE CRITIQUE : `aramis_automl_platform/code.html` est un doublon exact de `aramis_landing_page/code.html` — n'utilise PAS `aramis_automl_platform` comme référence supplémentaire.

Logique fonctionnelle ACTUELLE à CONSERVER :
- `useAuth()` + `useRouter()` : si authentifié → redirect `/runs` (useEffect)
- La page ne s'affiche qu'aux utilisateurs non-authentifiés (ou en chargement)
</context>

<task>
Réécris `apps/web/src/app/page.tsx` en portant le HTML de `aramis_landing_page/code.html` en JSX React, avec :

1. Conservation de la logique de redirection : `useEffect(() => { if (isAuthenticated) router.push('/runs') }, [isAuthenticated])`
2. Remplacement de `VALUE_PILLARS` par les sections hero/features extraites du HTML Stitch
3. Les CTAs doivent utiliser `<Link>` Next.js vers `/login` (non-authentifié) ou `/runs/create` (authentifié)
4. Les animations CSS présentes dans le HTML Stitch (keyframes, transitions) doivent être portées en `tailwind.config.ts` extend.keyframes ou inline style si nécessaire

Structure visuelle cible :
- Hero section : headline Manrope display, tagline, 2 CTAs
- Features/pillars section : cards Stitch dark
- Footer minimal ou absent (selon le HTML source)
</task>

<analysis_required>
AVANT de générer le code :
1. Identifie toutes les animations CSS présentes dans `aramis_landing_page/code.html` et leur mécanisme (CSS keyframes, Tailwind animate-*, JS)
2. Liste les CTAs et leurs destinations dans le contexte React
3. Vérifie si la page utilise des fonts non encore importées dans layout.tsx (Roboto Mono ?)
</analysis_required>

<constraints>
- NE PAS retirer le guard de redirection pour les utilisateurs authentifiés
- NE PAS importer de librairies d'animation externe non présentes dans package.json
- NE PAS afficher la sidebar sur cette page (AppShell l'exclut déjà pour `pathname === '/'`)
</constraints>

<success_criterion>
Critère binaire : un utilisateur non-authentifié voit la landing dark ; un utilisateur authentifié arrivant sur `/` est redirigé automatiquement vers `/runs` en < 100ms.
</success_criterion>
```

---

## PROMPT 7 — Remplacement de `/runs` → `runs_dashboard`

**Périmètre** : `apps/web/src/app/runs/page.tsx`, `apps/web/src/app/runs/runs-list-utils.ts`
**Dépendances** : P1–P4 (design system + composants)
**Critère de succès** : La page `/runs` affiche le dashboard dark de `runs_dashboard/code.html` ; les tabs (All / Active / Completed / Failed / Cancelled) fonctionnent ; les runs RUNNING sont surlignés ; le bouton "New Run" navigue vers `/runs/create` ; le delete confirmation via `<ConfirmDialog>` est préservé

---

```
Tu es un Architect-Engineer senior spécialisé en migration UI React/Next.js TypeScript.

<context>
Fichier cible : `apps/web/src/app/runs/page.tsx`
Référence visuelle Stitch : `stitch_professional_web_development/runs_dashboard/code.html`

Logique fonctionnelle ACTUELLE à CONSERVER :
- Hook `useAuth` + guard de redirection
- `useEffect` pour fetch `api.getRuns()` avec retry
- State : `runs`, `isLoading`, `error`, `activeTab` (TAB_CONFIG), `deletingRunId`
- Fonctions : `sortRuns` (depuis runs-list-utils.ts), `handleDelete`, `handleRetry`
- Composants utilisés : `SkeletonLine`, `SkeletonBlock`, `ErrorAlert`, `ConfirmDialog`, `PageHeader`, `StatusBadge`, `RunKPIs`
- `TAB_CONFIG` array avec les 5 tabs (ALL / RUNNING / COMPLETED / FAILED / CANCELLED)
</context>

<task>
Réécris `apps/web/src/app/runs/page.tsx` en portant le HTML de `runs_dashboard/code.html` en JSX, avec :

1. KPI bar en haut (runs actifs, complétés, taux de succès) → utilise `<RunKPIs>` migré
2. Tab navigation horizontale → state `activeTab` existant
3. Table/liste des runs avec :
   - Highlight visuel pour les runs en état RUNNING/QUEUED (ring ou fond `primary-container/10`)
   - `<StatusBadge>` Stitch pour chaque run
   - Lien vers `/runs/[id]` sur chaque row
   - Bouton delete → `<ConfirmDialog>`
4. États vides (no runs, tab vide) → skeleton Stitch approprié
5. Bouton "New Run" → `<Link href="/runs/create">` placé dans le header

Navigation Stitch spécifique :
- Les tabs doivent utiliser le style tab actif `text-primary border-b-2 border-primary` (extrait de runs_dashboard/code.html)
- Pas de dividers entre les rows de la table — utiliser gap de 4px (DESIGN.md §5)
</task>

<analysis_required>
AVANT de générer le code :
1. Extrait la structure exacte de la table/liste de runs du HTML `runs_dashboard/code.html` (colonnes, badges, actions)
2. Identifie les KPI cards dans le HTML et leur mapping vers les props de `<RunKPIs>`
3. Vérifie si `runs-list-utils.ts` doit être modifié (probablement non — logique pure)
</analysis_required>

<constraints>
- NE PAS modifier `runs-list-utils.ts` ni son test
- NE PAS retirer le tab filtering (TAB_CONFIG doit rester fonctionnel)
- NE PAS utiliser `window.location.reload()` dans `handleRetry` (l'actuel utilise déjà un setState)
- Les données affichées sont dynamiques (API) — pas de mocks statiques dans le JSX final
</constraints>

<success_criterion>
Critère binaire : sur `/runs`, les tabs filtrent correctement les runs ; le fond est dark (#111319) ; `pnpm -F web type-check` passe sans erreur nouvelle.
</success_criterion>
```

---

## PROMPT 8 — Remplacement de `/runs/[id]` → Run Detail Multi-Onglets

**Périmètre** : `apps/web/src/app/runs/[id]/page.tsx` uniquement
**Dépendances** : P1–P4, P7 (runs/page doit être opérationnel)
**Critère de succès** : `/runs/[id]` affiche 3 onglets (Overview / Monitoring / Results) mappés respectivement sur `run_detail_ax_9942_b`, `run_monitoring_running`, et `run_results_completed_1+2` ; le SSE via `useRunMonitoring` est préservé ; le PDF export reste fonctionnel

---

```
Tu es un Architect-Engineer senior spécialisé en migration UI React/Next.js TypeScript.

<context>
Fichier cible : `apps/web/src/app/runs/[id]/page.tsx`
Références visuelles Stitch (3 écrans pour 3 états du même composant) :
- `stitch_professional_web_development/run_detail_ax_9942_b/code.html` → onglet "Overview"
- `stitch_professional_web_development/run_monitoring_running/code.html` → onglet "Monitoring" (état RUNNING)
- `stitch_professional_web_development/run_results_completed_1/code.html` → onglet "Results" (partie haute)
- `stitch_professional_web_development/run_results_completed_2/code.html` → onglet "Results" (suite — même onglet, contenu additionnel en scroll)

Logique fonctionnelle ACTUELLE à CONSERVER INTÉGRALEMENT :
- `useRunMonitoring(runId)` → SSE temps réel, state machine (RUNNING/QUEUED/COMPLETED/FAILED)
- `useAuth()` + guard
- Composants : `ConnectionStatus`, `ProgressBar`, `PhaseBreakdown`, `RunTimeline`, `StatusBadge`, `ResultsDashboard`
- `handleCancel()`, `handleDelete()` avec ConfirmDialog
- `exportPdf()` via `@/lib/exportPdf`
- Permalink copy (navigator.clipboard)
</context>

<task>
Réécris `apps/web/src/app/runs/[id]/page.tsx` avec une architecture à onglets :

**Structure des onglets :**
```
type RunTab = 'overview' | 'monitoring' | 'results';
const [activeTab, setActiveTab] = useState<RunTab>('monitoring'); // default RUNNING → monitoring
```

**Onglet Overview** (toujours visible) :
- Portage JSX de `run_detail_ax_9942_b/code.html`
- Affiche : header run (nom, status badge, timestamps), RunSummaryPanel, lien vers sous-routes analytics

**Onglet Monitoring** (visible si `run.status === 'RUNNING' | 'QUEUED'`) :
- Portage JSX de `run_monitoring_running/code.html`
- Intègre `<ConnectionStatus>`, `<ProgressBar>`, `<PhaseBreakdown>` existants (migrés Stitch)
- SSE actif via `useRunMonitoring`

**Onglet Results** (visible si `run.status === 'COMPLETED'`) :
- Portage JSX de `run_results_completed_1/code.html` + `run_results_completed_2/code.html` (concaténation verticale)
- Intègre `<ResultsDashboard>` et `<RunTimeline>` existants (migrés Stitch)
- Bouton "Export PDF" fonctionnel

**Navigation vers sous-routes analytics :**
Dans l'onglet Overview, ajouter des liens vers :
- `/runs/[id]/models` — "Model Comparison"
- `/runs/[id]/performance` — "Performance Deep-Dive"
- `/runs/[id]/features` — "Feature Importance"
- `/runs/[id]/preprocessing` — "Preprocessing Pipeline"
Ces liens doivent être visibles uniquement si `run.status === 'COMPLETED'`.
</task>

<analysis_required>
AVANT de générer le code :
1. Compare les 3 fichiers HTML Stitch pour identifier les éléments communs (header, sidebar liens) vs spécifiques à chaque onglet
2. Identifie la gestion du state SSE : comment l'onglet actif doit-il changer automatiquement selon le statut du run ?
3. Liste tous les props des composants utilisés (`ResultsDashboard`, `PhaseBreakdown`, etc.) pour garantir leur compatibilité
</analysis_required>

<constraints>
- NE PAS supprimer `useRunMonitoring` — le SSE doit rester actif même en onglet Overview
- NE PAS modifier les hooks `useRunMonitoring.ts`, `useRunUpdates.ts`
- Le switch d'onglet ne doit PAS déclencher de re-fetch API (utiliser les données déjà chargées)
- L'onglet "Results" ne doit s'afficher que si `run.status === 'COMPLETED'` (guard dans le JSX)
</constraints>

<success_criterion>
Critère binaire : naviguer vers `/runs/[id]` d'un run RUNNING affiche l'onglet Monitoring actif avec la barre de progression en temps réel ; sur un run COMPLETED, l'onglet Results est sélectionnable et affiche `<ResultsDashboard>`.
</success_criterion>
```

---

## PROMPT 9 — Remplacement de `/runs/create` → Wizard 4 Étapes + Launch Animation

**Périmètre** : `apps/web/src/app/runs/create/page.tsx`, `apps/web/src/components/wizard/` (4 fichiers), `apps/web/src/components/WizardStepper.tsx`
**Dépendances** : P1–P4, P8
**Critère de succès** : Le wizard affiche 4 étapes (Data → Models → Config → Advanced Parameters) avec la navigation Stitch ; la `launch_animation` s'affiche après soumission ; le POST vers l'API de création de run est préservé

---

```
Tu es un Architect-Engineer senior spécialisé en migration UI React/Next.js TypeScript.

<context>
Fichiers cibles :
- `apps/web/src/app/runs/create/page.tsx`
- `apps/web/src/components/wizard/DatasetStep.tsx`
- `apps/web/src/components/wizard/ModelsStep.tsx`
- `apps/web/src/components/wizard/ConfigureStep.tsx`
- `apps/web/src/components/wizard/StepTransition.tsx` (à créer ou adapter pour Step 4)
- `apps/web/src/components/WizardStepper.tsx`

Références visuelles Stitch :
- `stitch_professional_web_development/create_run_select_data/code.html` → Step 1 : Dataset
- `stitch_professional_web_development/create_run_select_models/code.html` → Step 2 : Models
- `stitch_professional_web_development/create_run_configuration/code.html` → Step 3 : Config
- `stitch_professional_web_development/create_run_advanced_parameters/code.html` → Step 4 : Advanced Parameters (NOUVEAU)
- `stitch_professional_web_development/select_dataset_variant/code.html` → Modale de sélection de variant de dataset (dans Step 1)
- `stitch_professional_web_development/launch_animation/code.html` → Animation post-soumission

Logique fonctionnelle ACTUELLE à CONSERVER :
- State machine wizard : `step` (0-3), `RunFormData`, validation par step
- `handleSubmit()` → `api.createRun(data)` → navigation vers `/runs/[id]`
- `LAUNCH_MESSAGES` array (4 messages) avec séquence animée
- `LaunchState = 'idle' | 'animating' | 'done'`
- Auth guard via `useAuth`
- `<ConfirmDialog>` pour abandon du wizard
</context>

<task>

**Étape 1 — Crée un Step 4 `AdvancedParametersStep.tsx`**
Porte `create_run_advanced_parameters/code.html` en composant React avec :
- Props : `{ value: AdvancedParams; onChange: (v: AdvancedParams) => void }`
- Champs extraits du HTML Stitch (paramètres expérimentaux : learning rate, max iterations, etc.)
- Ajoute `AdvancedParams` à l'interface `RunFormData` dans `run-form-utils.ts`

**Étape 2 — Mise à jour `WizardStepper.tsx`**
Porte la structure visuelle Stitch (vertical, left-aligned) depuis `create_run_select_data/code.html` :
- 4 steps au lieu de 3
- Icônes de check `tertiary` pour les steps complétés
- Pulse `primary` pour le step actif
- Opacité 40% pour les steps futurs

**Étape 3 — Mise à jour des 3 steps existants**
Porte le JSX de chaque step vers les écrans Stitch correspondants.
Dans `DatasetStep.tsx`, ajoute la modale `SelectDatasetVariantModal` (HTML : `select_dataset_variant/code.html`).

**Étape 4 — Mise à jour de `create/page.tsx`**
Remplace `LAUNCH_MESSAGES` et la séquence d'animation par le portage de `launch_animation/code.html`.
Le wizard passe de 3 à 4 steps.

</task>

<analysis_required>
AVANT de générer le code :
1. Extrait la liste exacte des champs avancés de `create_run_advanced_parameters/code.html` (types, valeurs par défaut)
2. Identifie la structure de `select_dataset_variant/code.html` (modal vs page inline vs drawer)
3. Vérifie la compatibilité de `RunFormData` avec l'ajout d'`AdvancedParams` sans casser `run-form-utils.test.ts`
</analysis_required>

<constraints>
- NE PAS modifier `run-form-utils.test.ts` ni le contrat de test
- Si `AdvancedParams` est ajouté, il doit avoir des valeurs par défaut pour ne pas casser les tests existants
- La soumission du run doit toujours fonctionner avec ou sans paramètres avancés (optionnels)
- NE PAS changer l'URL `/runs/create` — pas de sous-routes pour les steps
</constraints>

<success_criterion>
Critère binaire : le wizard affiche 4 steps navigables ; soumettre le formulaire à l'étape 4 déclenche l'animation de lancement et redirige vers `/runs/[new_id]`.
</success_criterion>
```

---
---

## LOT 5 — NOUVELLES ROUTES ANALYTICS (RUN)

---

## PROMPT 10 — Route `/runs/[id]/config` → `run_configuration_detail`

**Périmètre** : nouveau fichier `apps/web/src/app/runs/[id]/config/page.tsx`
**Dépendances** : P3 (AppShell), P4 (composants), P8 (liens depuis run detail)
**Critère de succès** : `/runs/[id]/config` affiche la configuration du run au format Stitch ; les données sont chargées depuis `api.getRun(id)` ; la page est accessible depuis l'onglet Overview du run detail

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveau fichier : `apps/web/src/app/runs/[id]/config/page.tsx`
Référence visuelle : `stitch_professional_web_development/run_configuration_detail/code.html`
Infrastructure disponible : `api.getRun(id)` dans `apps/web/src/lib/api/client.ts` retourne les données complètes du run incluant sa configuration.
</context>

<task>
Crée `apps/web/src/app/runs/[id]/config/page.tsx` :

1. Récupère `runId` via `useParams()`
2. Charge le run via `api.getRun(runId)` (useEffect + useState)
3. Affiche toutes les propriétés de configuration du run : dataset, target column, task type, metric, models sélectionnés, paramètres avancés
4. Porte le layout visuel de `run_configuration_detail/code.html` en JSX Stitch
5. Bouton "Back to Run" → `<Link href={`/runs/${runId}`}>`
6. Gestion des états : loading (SkeletonCard), erreur (ErrorAlert), data

Auth guard : `useAuth()` avec redirect `/login` si non authentifié.
</task>

<analysis_required>
AVANT de générer le code :
1. Extrait la structure exacte de `run_configuration_detail/code.html` : quelles sections de configuration sont affichées ?
2. Mappe chaque section affichée vers le champ correspondant dans le type `Run` de `apps/web/src/lib/api/client.ts`
3. Identifie les champs du run qui n'ont pas d'équivalent dans le HTML Stitch (à ignorer ou afficher dans une section "Autres")
</analysis_required>

<constraints>
- NE PAS créer de nouvel appel API — utiliser uniquement `api.getRun()` existant
- NE PAS modifier `apps/web/src/lib/api/client.ts`
- La page doit être `'use client'`
</constraints>

<success_criterion>
Critère binaire : naviguer vers `/runs/[id]/config` pour un run existant affiche ses paramètres de configuration dans le layout dark Stitch, sans erreur console.
</success_criterion>
```

---

## PROMPT 11 — Routes Performance et Accuracy Deep-Dive

**Périmètre** : `apps/web/src/app/runs/[id]/performance/page.tsx` (nouveau) + `apps/web/src/app/runs/[id]/accuracy/page.tsx` (nouveau)
**Dépendances** : P4, P8
**Critère de succès** : Les deux routes affichent leurs écrans Stitch respectifs avec les données du run ; chaque page a un lien retour vers `/runs/[id]`

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveaux fichiers :
- `apps/web/src/app/runs/[id]/performance/page.tsx`
- `apps/web/src/app/runs/[id]/accuracy/page.tsx`

Références visuelles :
- Performance : `stitch_professional_web_development/model_performance_deep_dive_1/code.html` (partie haute) + `model_performance_deep_dive_2/code.html` (partie basse — même page, contenu additionnel)
- Accuracy : `stitch_professional_web_development/accuracy_deep_dive_analysis_1/code.html` + `accuracy_deep_dive_analysis_2/code.html` (idem — même page, scroll)

Source de données : `api.getRunResults(runId)` ou `api.getRun(runId)` — vérifier lequel retourne les métriques de performance.
</context>

<task>
Crée les deux pages avec la même architecture :

1. Auth guard (`useAuth`)
2. `runId` via `useParams()`
3. Fetch des résultats du run via l'API disponible
4. Portage JSX des écrans HTML Stitch correspondants (les _1 et _2 sont concaténés verticalement dans une seule page scrollable)
5. Graphiques/charts : si le HTML Stitch utilise des SVG statiques, les remplacer par des composants React avec les données dynamiques du run (utiliser les valeurs de l'API pour les labels et valeurs numériques, conserver la structure SVG du HTML pour le rendu visuel)
6. Breadcrumb / retour : `← Run #[runId]` lié vers `/runs/[id]`

Page performance (`model_performance_deep_dive`) : affiche métriques du modèle champion (accuracy, F1, ROC-AUC, confusion matrix structure).
Page accuracy (`accuracy_deep_dive_analysis`) : affiche tendances d'accuracy, courbes d'apprentissage.
</task>

<analysis_required>
AVANT de générer le code :
1. Examine `apps/web/src/lib/api/client.ts` et identifie la fonction qui retourne les résultats/métriques d'un run
2. Extrait des fichiers HTML Stitch les données "hardcodées" (ex: "94.2% accuracy") et identifie leur type (numérique flottant, pourcentage, entier)
3. Identifie si les graphiques sont en SVG pur, Canvas, ou CSS — et propose la stratégie d'hydratation avec données dynamiques
</analysis_required>

<constraints>
- NE PAS créer de nouveaux endpoints API — utiliser uniquement les méthodes existantes de `api`
- Les SVG statiques du HTML Stitch peuvent être conservés si les données ne sont pas disponibles dans l'API (afficher des placeholders avec les valeurs de l'API dans les champs textuels)
- Ces routes doivent uniquement être accessibles si `run.status === 'COMPLETED'` (afficher un message sinon)
</constraints>

<success_criterion>
Critère binaire : `/runs/[id]/performance` et `/runs/[id]/accuracy` s'affichent sans erreur pour un run COMPLETED ; les valeurs numériques affichées correspondent aux données réelles du run (pas hardcodées).
</success_criterion>
```

---

## PROMPT 12 — Route `/runs/[id]/models` → Model Comparison Dashboard

**Périmètre** : `apps/web/src/app/runs/[id]/models/page.tsx` (nouveau)
**Dépendances** : P4, P8
**Critère de succès** : La page affiche la liste des modèles comparés du run dans le layout `model_comparison_dashboard` ; chaque modèle a un lien vers `/runs/[id]/models/[modelId]`

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveau fichier : `apps/web/src/app/runs/[id]/models/page.tsx`
Référence visuelle : `stitch_professional_web_development/model_comparison_dashboard/code.html`
Source de données : `api.getRunResults(runId)` ou `api.getRun(runId)` — les résultats incluent un tableau de modèles avec leurs métriques.
</context>

<task>
Crée `apps/web/src/app/runs/[id]/models/page.tsx` :

1. Auth guard + `useParams()` pour `runId`
2. Fetch des résultats du run et extraction de la liste de modèles avec métriques
3. Portage JSX de `model_comparison_dashboard/code.html` :
   - Table de comparaison des modèles (nom, accuracy, F1, temps d'entraînement, rank)
   - Mise en évidence du modèle champion (badge "Champion" en `tertiary`)
   - Chaque row cliquable → `<Link href={`/runs/${runId}/models/${modelId}`}>`
4. Tri des modèles par accuracy décroissante (champion en tête)
5. Breadcrumb : `← Run #[runId]`

Note : `modelId` peut être le slug/nom du modèle (ex: `xgboost_v4_pro`) si l'API ne retourne pas d'UUID par modèle.
</task>

<analysis_required>
AVANT de générer le code :
1. Extrait la structure de table de `model_comparison_dashboard/code.html` (colonnes exactes)
2. Examine `apps/web/src/lib/api/client.ts` pour comprendre la structure du type `RunResults` et où se trouvent les modèles et leurs métriques
3. Propose un schéma de `modelId` (slug ou index) compatible avec la route `/models/[modelId]`
</analysis_required>

<constraints>
- Accessible uniquement si `run.status === 'COMPLETED'`
- NE PAS modifier `api/client.ts`
- Le champion model doit être identifié via `apps/web/src/lib/champion.ts` (existant)
</constraints>

<success_criterion>
Critère binaire : la page affiche N modèles (N = nombre réel retourné par l'API) dans le layout dark Stitch avec le champion identifié ; cliquer sur un modèle navigue vers la route correcte.
</success_criterion>
```

---

## PROMPT 13 — Route `/runs/[id]/models/[modelId]` → Model Inspector

**Périmètre** : `apps/web/src/app/runs/[id]/models/[modelId]/page.tsx` (nouveau)
**Dépendances** : P12
**Critère de succès** : La page affiche les détails complets du modèle dans le layout `model_inspector_xgboost_v4_pro` (parties 1+2 concaténées) ; retour vers `/runs/[id]/models`

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveau fichier : `apps/web/src/app/runs/[id]/models/[modelId]/page.tsx`
Références visuelles (même page, scroll) :
- `stitch_professional_web_development/model_inspector_xgboost_v4_pro_1/code.html` (haut)
- `stitch_professional_web_development/model_inspector_xgboost_v4_pro_2/code.html` (bas)
Paramètres de route : `runId` + `modelId` (slug du modèle, ex: `xgboost_v4_pro`)
</context>

<task>
Crée `apps/web/src/app/runs/[id]/models/[modelId]/page.tsx` :

1. `useParams()` → `runId` + `modelId`
2. Fetch des résultats du run, filtrage du modèle par `modelId`
3. Portage JSX des deux fichiers HTML Stitch (concaténation verticale) :
   - Header : nom du modèle, badge Champion/Challenger, métriques clés en large
   - Hyperparamètres du modèle
   - Courbes d'évaluation (ROC, PR curve — SVG statiques hydratés avec données dynamiques)
   - Feature importances du modèle spécifique
4. Breadcrumb : `← Model Comparison` → `/runs/[id]/models`
</task>

<analysis_required>
AVANT de générer le code :
1. Extrait les sections des deux fichiers HTML Stitch et identifie la ligne de coupure entre _1 et _2
2. Mappe les valeurs numériques statiques vers les champs disponibles dans le type modèle de l'API
3. Identifie les éléments purement décoratifs (sans équivalent dans l'API) à conserver en statique
</analysis_required>

<constraints>
- Si `modelId` ne correspond à aucun modèle dans les résultats du run, afficher une `ErrorAlert` + lien retour
- Accessible uniquement si `run.status === 'COMPLETED'`
</constraints>

<success_criterion>
Critère binaire : `/runs/[id]/models/xgboost_v4_pro` (ou équivalent slug réel) s'affiche avec les données du modèle concerné, sans erreur console.
</success_criterion>
```

---

## PROMPT 14 — Routes Champion, Analytics, et Feature Importance

**Périmètre** : 4 nouveaux fichiers — `champion/page.tsx`, `analytics/page.tsx`, `features/page.tsx`, `features/[featureId]/page.tsx` + `features/engineering/page.tsx` + `features/matrix/page.tsx`
**Dépendances** : P4, P8
**Critère de succès** : Les 6 routes s'affichent avec le layout Stitch correspondant ; toutes accessibles depuis l'onglet Overview du run detail

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveaux fichiers (6) :
- `apps/web/src/app/runs/[id]/champion/page.tsx`
- `apps/web/src/app/runs/[id]/analytics/page.tsx`
- `apps/web/src/app/runs/[id]/features/page.tsx`
- `apps/web/src/app/runs/[id]/features/[featureId]/page.tsx`
- `apps/web/src/app/runs/[id]/features/engineering/page.tsx`
- `apps/web/src/app/runs/[id]/features/matrix/page.tsx`

Références visuelles Stitch (mapping 1-1) :
- champion → `champion_performance_metrics_1/code.html` + `champion_performance_metrics_2/code.html`
- analytics → `advanced_performance_analytics/code.html`
- features → `global_feature_importance_detail/code.html`
- features/[featureId] → `feature_analysis_annual_income_normalized/code.html`
- features/engineering → `feature_engineering_impact_view/code.html`
- features/matrix → `feature_influence_matrix/code.html`
</context>

<task>
Crée les 6 fichiers de page avec la structure commune suivante :

```typescript
// Structure type pour chaque page
'use client';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api/client';
// imports composants Stitch...

export default function [PageName]Page() {
  const { id: runId, featureId } = useParams(); // selon la route
  const { isAuthenticated } = useAuth();
  // fetch + state...
  return (/* JSX Stitch */);
}
```

Pour chaque page :
1. Porte le HTML Stitch correspondant en JSX
2. Hydrate les valeurs statiques avec les données réelles du run (best-effort — si une donnée n'est pas disponible dans l'API, conserver la valeur statique du HTML avec un commentaire `// TODO: connect to API`)
3. Ajoute un breadcrumb contextuel vers la page parente

Pour `features/[featureId]/page.tsx` :
- `featureId` est le slug de la feature (ex: `annual_income_normalized`)
- Afficher les infos de la feature correspondante si disponible dans les résultats du run

</task>

<analysis_required>
AVANT de générer le code :
1. Extrait de chaque fichier HTML Stitch les données numériques clés (titre, métriques, labels) pour comprendre le niveau de richesse attendu
2. Identifie quelles données sont disponibles dans `api.getRunResults()` vs ce qui nécessiterait un nouvel endpoint (marquer TODO)
3. Propose un ordre de création (de la plus simple à la plus complexe)
</analysis_required>

<constraints>
- Toutes les pages : accessible uniquement si `run.status === 'COMPLETED'`
- NE PAS créer de nouveaux appels API backend — utiliser les endpoints existants + TODO comments pour les données manquantes
- Un test `pnpm -F web type-check` doit passer après la création de ces 6 fichiers
</constraints>

<success_criterion>
Critère binaire : les 6 routes répondent avec un statut HTTP 200 et affichent du contenu Stitch dark (fond `#111319`) pour un run COMPLETED ; `pnpm -F web type-check` passe.
</success_criterion>
```

---

## PROMPT 15 — Routes Preprocessing

**Périmètre** : `apps/web/src/app/runs/[id]/preprocessing/page.tsx` (nouveau) + `apps/web/src/app/runs/[id]/preprocessing/pipeline/page.tsx` (nouveau)
**Dépendances** : P4, P8
**Critère de succès** : Les deux routes s'affichent avec le layout Stitch correspondant

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveaux fichiers :
- `apps/web/src/app/runs/[id]/preprocessing/page.tsx`
- `apps/web/src/app/runs/[id]/preprocessing/pipeline/page.tsx`

Références visuelles :
- preprocessing → `stitch_professional_web_development/data_preprocessing_run_ax_9942_b_1/code.html` + `data_preprocessing_run_ax_9942_b_2/code.html` (même page, scroll)
- preprocessing/pipeline → `stitch_professional_web_development/preprocessing_pipeline_flowchart/code.html`
</context>

<task>
Crée les deux pages avec auth guard, `useParams()`, fetch du run via `api.getRun(runId)`.

Page `preprocessing` :
- Porte les deux fichiers HTML Stitch (concaténation verticale)
- Affiche les étapes de preprocessing : imputation, normalisation, encoding, feature selection
- Hydrate les noms de colonnes/features avec les données réelles du run si disponibles
- Lien vers `preprocessing/pipeline`

Page `preprocessing/pipeline` :
- Porte le flowchart visuel de `preprocessing_pipeline_flowchart/code.html`
- Si le flowchart est un SVG, le porter en composant React SVG avec les étapes hydratées si possible
- Breadcrumb : `← Preprocessing Details` → `/runs/[id]/preprocessing`
</task>

<analysis_required>
AVANT de générer le code :
1. Détermine si `preprocessing_pipeline_flowchart/code.html` utilise SVG, Canvas ou HTML/CSS pur pour le flowchart
2. Identifie dans l'API si les étapes de preprocessing sont exposées (dans les résultats ou les logs du run)
</analysis_required>

<constraints>
- Accessible uniquement si `run.status === 'COMPLETED'`
- Si le flowchart est un SVG complexe, le porter intégralement comme composant JSX (pas d'`<img>` src)
</constraints>

<success_criterion>
Critère binaire : `/runs/[id]/preprocessing` et `/runs/[id]/preprocessing/pipeline` s'affichent sans erreur pour un run COMPLETED.
</success_criterion>
```

---
---

## LOT 6 — NOUVELLES ROUTES DATASETS

---

## PROMPT 16 — Nouvelles Routes `/datasets` et `/datasets/upload`

**Périmètre** : `apps/web/src/app/datasets/page.tsx` (nouveau) + `apps/web/src/app/datasets/upload/page.tsx` (nouveau)
**Dépendances** : P3 (AppShell + sidebar), P4
**Critère de succès** : `/datasets` affiche le file browser Stitch avec les datasets disponibles ; `/datasets/upload` affiche le wizard d'upload en 2 étapes ; les deux routes sont liées depuis la sidebar

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveaux fichiers :
- `apps/web/src/app/datasets/page.tsx`
- `apps/web/src/app/datasets/upload/page.tsx`

Références visuelles :
- datasets → `stitch_professional_web_development/file_browser_interface/code.html`
- datasets/upload → `stitch_professional_web_development/upload_new_dataset_1/code.html` (étape 1) + `upload_new_dataset_2/code.html` (étape 2)

API disponible : examiner `apps/api/src/routes/datasets.ts` et `apps/web/src/lib/api/client.ts` pour identifier les endpoints de listing et d'upload de datasets.
</context>

<task>

**Page `/datasets` :**
1. Auth guard + fetch liste des datasets via l'API datasets
2. Porte le JSX de `file_browser_interface/code.html` :
   - Barre de recherche (filtrage côté client sur le nom)
   - Grille ou liste de fichiers/datasets avec nom, taille, date, statut
   - Multi-sélection (état local uniquement, pas d'action back-end requise pour cette itération)
   - Bouton "Upload Dataset" → `<Link href="/datasets/upload">`
   - Chaque dataset cliquable → `<Link href={`/datasets/${datasetId}`}>`
3. Gestion loading/erreur avec composants Stitch

**Page `/datasets/upload` :**
1. Wizard 2 étapes (state `step: 1 | 2`)
2. Étape 1 (portage `upload_new_dataset_1/code.html`) : drag-and-drop de fichier + sélection format
3. Étape 2 (portage `upload_new_dataset_2/code.html`) : configuration du dataset (nom, description, colonnes cibles suggérées)
4. Soumission → appel API upload (utiliser l'endpoint existant dans `api/client.ts`)
5. Succès → redirect vers `/datasets/[newId]` ou `/datasets`

</task>

<analysis_required>
AVANT de générer le code :
1. Examine `apps/web/src/lib/api/client.ts` et identifie les méthodes disponibles pour les datasets (getDatasets, uploadDataset, etc.)
2. Extrait la structure de l'interface dataset (type `Dataset`) depuis `packages/shared/src/schemas/dataset.ts`
3. Identifie le mécanisme de drag-and-drop dans `upload_new_dataset_1/code.html` (native HTML5 vs lib externe)
</analysis_required>

<constraints>
- NE PAS créer de nouveaux endpoints API backend pour cette itération
- Si l'API upload n'existe pas dans `api/client.ts`, créer un stub avec commentaire TODO
- Le drag-and-drop doit utiliser uniquement les APIs natives HTML5 (pas de lib externe)
- `apps/web/src/middleware.ts` doit être mis à jour pour protéger `/datasets/*` (voir P21)
</constraints>

<success_criterion>
Critère binaire : `/datasets` liste les datasets disponibles (ou affiche un état vide approprié) ; `/datasets/upload` guide l'utilisateur en 2 étapes et accepte un fichier .csv ou .parquet.
</success_criterion>
```

---

## PROMPT 17 — Route `/datasets/[id]` → Dataset Detail

**Périmètre** : `apps/web/src/app/datasets/[id]/page.tsx` (nouveau)
**Dépendances** : P16
**Critère de succès** : `/datasets/[id]` affiche les détails du dataset avec analytics dans le layout Stitch ; retour vers `/datasets`

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveau fichier : `apps/web/src/app/datasets/[id]/page.tsx`
Références visuelles (deux états du même composant) :
- `stitch_professional_web_development/dataset_detail_analytics_view/code.html` — vue analytics
- `stitch_professional_web_development/dataset_detail_customer_behavior_v4.parquet/code.html` — vue fichier spécifique
Ces deux fichiers représentent le MÊME composant dans des états différents (analytics tab actif vs data explorer tab actif).
</context>

<task>
Crée `apps/web/src/app/datasets/[id]/page.tsx` avec une architecture à onglets :

1. Auth guard + `useParams()` → `datasetId`
2. Fetch du dataset via l'API (`api.getDataset(datasetId)`)
3. Deux onglets :
   - "Analytics" → portage de `dataset_detail_analytics_view/code.html`
   - "Data Explorer" → portage de `dataset_detail_customer_behavior_v4.parquet/code.html`
4. Header commun : nom du fichier (h1), badge de statut, taille, date d'upload
5. Onglet Analytics : statistiques descriptives, distribution des colonnes
6. Onglet Data Explorer : preview tabulaire des premières lignes du dataset
7. Bouton "Use in New Run" → `<Link href="/runs/create">` avec pré-sélection du dataset (via query param ou sessionStorage)
8. Breadcrumb : `← Datasets` → `/datasets`
</task>

<analysis_required>
AVANT de générer le code :
1. Compare les deux fichiers HTML Stitch pour identifier les éléments communs (header) vs spécifiques à chaque onglet
2. Examine `packages/shared/src/schemas/dataset.ts` pour connaître la structure complète du type Dataset
3. Identifie si l'API expose un endpoint de preview/schema du dataset
</analysis_required>

<constraints>
- Si l'API de preview n'existe pas, afficher un message "Preview not available" avec style Stitch approprié
- NE PAS casser le flow `/runs/create` existant en ajoutant la pré-sélection du dataset (utilisez un query param optionnel)
</constraints>

<success_criterion>
Critère binaire : `/datasets/[id]` s'affiche pour un dataset existant ; les deux onglets sont navigables ; le fond est dark Stitch.
</success_criterion>
```

---
---

## LOT 7 — MONITORING

---

## PROMPT 18 — Route `/monitoring` → Sensor Monitoring Dashboard

**Périmètre** : `apps/web/src/app/monitoring/page.tsx` (nouveau)
**Dépendances** : P3 (sidebar), P4
**Critère de succès** : `/monitoring` affiche le dashboard de monitoring des capteurs dans le layout Stitch ; la route est accessible depuis la sidebar

---

```
Tu es un Architect-Engineer senior spécialisé en développement React/Next.js TypeScript.

<context>
Nouveau fichier : `apps/web/src/app/monitoring/page.tsx`
Référence visuelle : `stitch_professional_web_development/sensor_monitoring_dashboard/code.html`
Note : cette page est conceptuellement distincte du monitoring de runs — elle représente un tableau de bord de monitoring de données en production (sensors, data drift, etc.).
</context>

<task>
Crée `apps/web/src/app/monitoring/page.tsx` :

1. Auth guard + portage JSX de `sensor_monitoring_dashboard/code.html`
2. Pour les éléments de données dynamiques (graphiques, compteurs) : conserver les valeurs statiques du HTML avec des commentaires `// TODO: connect to monitoring API` pour les futurs endpoints
3. Si le HTML contient des animations (sparklines, gauges animées) : les porter en CSS/Tailwind animations sans dépendance externe
4. Le titre de page doit être "Sensor Observatory" (tiré du HTML Stitch)
5. Ajouter des indicateurs de statut en temps réel (simulés via `useState` + `setInterval` avec variation ±2% des valeurs statiques)

Sidebar : vérifier que le lien "Monitoring" dans `Sidebar.tsx` (P3) pointe vers `/monitoring`.
</task>

<analysis_required>
AVANT de générer le code :
1. Extrait les métriques et composants visuels de `sensor_monitoring_dashboard/code.html` (types de graphiques, unités, labels)
2. Identifie les animations présentes et leur complexité d'implémentation en React
3. Détermine si les données "temps réel" simulées doivent utiliser l'infrastructure SSE existante ou un simple setInterval
</analysis_required>

<constraints>
- NE PAS installer de librairie de graphiques externe si le rendu SVG/CSS du HTML Stitch est suffisant
- Le `setInterval` de simulation doit être nettoyé dans le `useEffect` cleanup pour éviter les memory leaks
</constraints>

<success_criterion>
Critère binaire : `/monitoring` s'affiche avec le layout Stitch dark, les compteurs s'animent légèrement, et la page ne provoque pas de fuite mémoire (cleanup correct).
</success_criterion>
```

---
---

## LOT 8 — ROUTING, NETTOYAGE ET CONFIGURATION

---

## PROMPT 19 — Mise à Jour du Routing Global (Middleware + Navigation Guards)

**Périmètre** : `apps/web/src/middleware.ts`, `apps/web/src/hooks/useAuth.ts` (lecture seule), `apps/web/src/app/layout.tsx` (éventuellement)
**Dépendances** : P5–P18 (toutes les pages doivent exister)
**Critère de succès** : Toutes les routes authentifiées redirigent vers `/login` si non-authentifié ; les nouvelles routes `/datasets/*`, `/monitoring` et `/runs/[id]/*` sont couvertes par le middleware

---

```
Tu es un Architect-Engineer senior spécialisé en sécurité et routing Next.js App Router.

<context>
Fichier cible : `apps/web/src/middleware.ts`
Le middleware actuel protège un périmètre de routes limité (initialement `/runs/*`).
De nouvelles routes ont été créées : `/datasets`, `/datasets/upload`, `/datasets/[id]`, `/monitoring`, et `/runs/[id]/config`, `/runs/[id]/performance`, `/runs/[id]/accuracy`, `/runs/[id]/models`, `/runs/[id]/models/[modelId]`, `/runs/[id]/champion`, `/runs/[id]/analytics`, `/runs/[id]/features`, `/runs/[id]/features/*`, `/runs/[id]/preprocessing`, `/runs/[id]/preprocessing/pipeline`.

Routes publiques (PAS de protection) : `/`, `/login`, `/_next/*`, `/favicon.ico`, `/api/auth/*`
</context>

<task>
Mets à jour `apps/web/src/middleware.ts` pour :

1. Étendre le matcher aux nouvelles routes :
```typescript
export const config = {
  matcher: [
    '/runs/:path*',
    '/datasets/:path*',
    '/monitoring',
    // ne PAS inclure '/', '/login', '/_next/*', '/api/auth/*'
  ],
};
```

2. Conserver la logique de vérification JWT existante (ne pas modifier le mécanisme d'auth)

3. Conserver la logique de `sanitizeRedirect` pour le paramètre `redirect` : étendre `VALID_REDIRECT_PREFIXES` pour inclure `/datasets` et `/monitoring`

4. Vérifier et mettre à jour la constante `VALID_REDIRECT_PREFIXES` dans `apps/web/src/app/login/page.tsx` en conséquence (si elle existe dans ce fichier)
</task>

<analysis_required>
AVANT de modifier le middleware :
1. Lis le contenu actuel complet de `apps/web/src/middleware.ts` et identifie exactement les routes actuellement protégées
2. Identifie le mécanisme de vérification JWT utilisé (cookie name, header, etc.)
3. Vérifie si `VALID_REDIRECT_PREFIXES` est défini dans le middleware ou dans `login/page.tsx` (ou les deux)
</analysis_required>

<constraints>
- NE PAS modifier la logique de vérification JWT/auth existante
- NE PAS protéger `/api/*` routes (ce sont des routes backend)
- Le matcher doit utiliser la syntaxe Next.js correcte (pas de regex custom sauf si déjà présente)
- Effectuer un test mental de chaque nouvelle route : l'accès non-authentifié doit rediriger vers `/login?redirect=[originalPath]`
</constraints>

<success_criterion>
Critère binaire : accéder à `/datasets` sans token JWT redirige vers `/login?redirect=%2Fdatasets` ; accéder à `/monitoring` sans token redirige vers `/login?redirect=%2Fmonitoring`.
</success_criterion>
```

---

## PROMPT 20 — Nettoyage des Fichiers Obsolètes et Validation Finale du Build

**Périmètre** : `apps/web/src/components/` (suppression des composants non utilisés), `apps/web/src/lib/` (nettoyage), vérification globale
**Dépendances** : P1–P19 (TOUT doit être en place)
**Critère de succès** : `pnpm run build` (turbo) passe sans erreur ; aucun import dead-code dans les composants ; aucune classe CSS light-mode ne subsiste

---

```
Tu es un Architect-Engineer senior spécialisé en qualité de codebase React/TypeScript.

<context>
La migration complète ARAMIS → Stitch est terminée (prompts P1–P19 exécutés).
Objectif : vérifier et nettoyer le codebase pour garantir la postcondition finale.
</context>

<task>

**Étape 1 — Audit des imports morts**
Vérifie chaque fichier dans `apps/web/src/components/` :
- Identifie les composants qui ne sont importés nulle part (composants orphelins)
- Pour chaque orphelin : vérifier s'il est exporté depuis un barrel `index.ts` ou directement utilisé dans les pages
- NE PAS supprimer un composant sans avoir confirmé qu'il n'est importé nulle part

**Étape 2 — Audit des classes CSS light-mode résiduelles**
Grep dans tout `apps/web/src/` les patterns suivants et corrige chaque occurrence :
- `bg-white` → remplacer par `bg-surface-container-low` ou `bg-surface-container`
- `text-gray-[0-9]+` → remplacer par l'équivalent `on-surface-variant`
- `bg-neutral-[0-9]+` → remplacer par le token Stitch approprié selon le contexte
- `border-gray-[0-9]+` → supprimer ou remplacer par `ring-outline-variant/15`

**Étape 3 — Vérification de complétude des routes**
Produis la liste de TOUTES les routes définies dans `apps/web/src/app/` (en listant les `page.tsx`) et confirme qu'elles correspondent exactement à la table de mapping de la Phase 0.

**Étape 4 — Fix des erreurs TypeScript résiduelles**
Lance une analyse mentale de `pnpm -F web type-check` et identifie les sources probables d'erreur (types manquants, props incorrectes) introduites pendant la migration.

**Étape 5 — Vérification next.config**
Confirme que `apps/web/next.config.js` (ou `.ts`) ne contient pas de restrictions de routes qui bloqueraient les nouvelles routes.

</task>

<analysis_required>
AVANT d'effectuer des suppressions :
1. Génère la liste complète des composants actuels et leur utilisation déclarée
2. Liste tous les fichiers créés pendant la migration (P1–P19) qui n'existaient pas avant
3. Identifie les tests (`.test.ts`) qui pourraient être cassés par les modifications de cette étape
</analysis_required>

<constraints>
- NE PAS supprimer les fichiers `.test.ts` même si leurs imports semblent cassés
- NE PAS supprimer `run-form-utils.ts`, `runs-list-utils.ts`, `champion.ts`, `exportPdf.ts`, `modelName.ts`, `phaseLabels.ts` — ils sont utilisés par la logique fonctionnelle
- NE PAS modifier les fichiers dans `apps/api/`, `apps/worker/`, `packages/`
- Chaque suppression de fichier doit être justifiée par un grep confirmant 0 import
</constraints>

<success_criterion>
Critère binaire : `pnpm run build` (à la racine du monorepo) complète sans erreur TypeScript ni erreur de build Next.js ; `grep -r "bg-white\|text-gray-\|bg-neutral-" apps/web/src/` retourne 0 résultats.
</success_criterion>
```

---
---

## PROMPT FINAL — Vérification de Complétude (Postcondition Stricte)

**Périmètre** : lecture seule de tout `apps/web/src/app/` — aucune modification de code
**Dépendances** : P1–P20 (TOUS exécutés)
**Critère de succès** : rapport de conformité binaire — PASS ou FAIL avec liste exhaustive des écarts

---

```
Tu es un Architect-Engineer senior chargé de l'audit de conformité post-migration.

<context>
La migration ARAMIS → Stitch est déclarée terminée.

POSTCONDITION STRICTE À VÉRIFIER :
"Après migration, l'application ARAMIS ne contient QUE les écrans présents dans stitch_professional_web_development/ — ni plus, ni moins."

Ceci signifie :
1. Chaque écran Stitch (dossier avec code.html) doit avoir un équivalent implémenté dans ARAMIS
2. Aucun écran ARAMIS ne doit subsister sans équivalent Stitch
3. L'architecture des routes doit correspondre à la table de mapping définie

EXCEPTIONS DOCUMENTÉES (ne pas les marquer comme FAIL) :
- `aramis_automl_platform` : doublon exact de `aramis_landing_page` — non implémenté séparément, CONFORME
- `aramis_intelligence/DESIGN.md` : document de spec, pas un écran — non applicable
- `aramis_ux_analysis_specifications.md`, `aramis_ux_spec_mvp3.0.md`, `audit_de_coh_rence_aramis_intelligence.md` : documents — non applicables
- Les suffixes `_1` / `_2` : scroll states du même écran — implémentés comme page unique scrollable, CONFORME
</context>

<task>
Effectue un audit exhaustif en 3 passes :

**Passe 1 — Couverture Stitch → ARAMIS**
Pour chaque dossier Stitch avec `code.html` (liste exhaustive ci-dessous), confirme l'existence d'un `page.tsx` ARAMIS correspondant :

| Écran Stitch | Route ARAMIS attendue | Statut |
|---|---|---|
| login_screen | /login | ? |
| aramis_landing_page | / | ? |
| runs_dashboard | /runs | ? |
| launch_animation | /runs/create (interstitiel) | ? |
| create_run_select_data | /runs/create (step 1) | ? |
| create_run_select_models | /runs/create (step 2) | ? |
| create_run_configuration | /runs/create (step 3) | ? |
| create_run_advanced_parameters | /runs/create (step 4) | ? |
| select_dataset_variant | /runs/create (modale step 1) | ? |
| run_detail_ax_9942_b | /runs/[id] (onglet Overview) | ? |
| run_monitoring_running | /runs/[id] (onglet Monitoring) | ? |
| run_results_completed_1 | /runs/[id] (onglet Results) | ? |
| run_results_completed_2 | /runs/[id] (onglet Results, suite) | ? |
| run_configuration_detail | /runs/[id]/config | ? |
| model_performance_deep_dive_1 | /runs/[id]/performance | ? |
| model_performance_deep_dive_2 | /runs/[id]/performance (suite) | ? |
| accuracy_deep_dive_analysis_1 | /runs/[id]/accuracy | ? |
| accuracy_deep_dive_analysis_2 | /runs/[id]/accuracy (suite) | ? |
| model_comparison_dashboard | /runs/[id]/models | ? |
| model_inspector_xgboost_v4_pro_1 | /runs/[id]/models/[modelId] | ? |
| model_inspector_xgboost_v4_pro_2 | /runs/[id]/models/[modelId] (suite) | ? |
| champion_performance_metrics_1 | /runs/[id]/champion | ? |
| champion_performance_metrics_2 | /runs/[id]/champion (suite) | ? |
| advanced_performance_analytics | /runs/[id]/analytics | ? |
| global_feature_importance_detail | /runs/[id]/features | ? |
| feature_analysis_annual_income_normalized | /runs/[id]/features/[featureId] | ? |
| feature_engineering_impact_view | /runs/[id]/features/engineering | ? |
| feature_influence_matrix | /runs/[id]/features/matrix | ? |
| data_preprocessing_run_ax_9942_b_1 | /runs/[id]/preprocessing | ? |
| data_preprocessing_run_ax_9942_b_2 | /runs/[id]/preprocessing (suite) | ? |
| preprocessing_pipeline_flowchart | /runs/[id]/preprocessing/pipeline | ? |
| file_browser_interface | /datasets | ? |
| upload_new_dataset_1 | /datasets/upload (step 1) | ? |
| upload_new_dataset_2 | /datasets/upload (step 2) | ? |
| dataset_detail_analytics_view | /datasets/[id] (onglet Analytics) | ? |
| dataset_detail_customer_behavior_v4.parquet | /datasets/[id] (onglet Data Explorer) | ? |
| sensor_monitoring_dashboard | /monitoring | ? |

**Passe 2 — Absence d'écrans orphelins ARAMIS**
Liste tous les `page.tsx` existants dans `apps/web/src/app/`.
Pour chacun, confirme qu'il correspond à au moins un écran Stitch.
Tout `page.tsx` sans équivalent Stitch doit être marqué ORPHELIN (violation de postcondition).

**Passe 3 — Conformité du design system**
Vérifie sur 5 pages représentatives (login, runs, runs/[id], datasets, monitoring) :
- [ ] Fond `background: #111319` (surface token)
- [ ] Police Manrope pour les headlines
- [ ] Absence de `border-[color]` (règle no-line)
- [ ] Classe `dark` sur `<html>`
- [ ] Aucun `bg-white` résiduel

</task>

<output_format>
Produis un rapport structuré :

## RAPPORT DE CONFORMITÉ POST-MIGRATION

### Résultat global : PASS ✅ / FAIL ❌

### Passe 1 — Couverture Stitch → ARAMIS
[Table complète avec statut IMPLÉMENTÉ ✅ / MANQUANT ❌ pour chaque écran]

### Passe 2 — Écrans orphelins ARAMIS
[Liste des page.tsx avec CONFORME ✅ ou ORPHELIN ❌]

### Passe 3 — Design system
[Checklist par page]

### Actions correctives requises (si FAIL)
[Liste ordonnée et priorisée des corrections]
</output_format>

<constraints>
- Ce prompt est en LECTURE SEULE — ne modifier aucun fichier
- Tout écart par rapport à la table de mapping doit être signalé, même mineur
- Les exceptions documentées ci-dessus ne doivent PAS être marquées comme FAIL
- Si une correction est nécessaire, référencer le prompt correspondant (P1–P20) plutôt que de ré-implémenter
</constraints>

<success_criterion>
Critère binaire : le rapport retourne PASS global si et seulement si les 37 écrans Stitch (hors doublons et docs) ont un équivalent implémenté ET aucun `page.tsx` ARAMIS n'est orphelin.
</success_criterion>
```

---

## NOTES D'EXÉCUTION

### Ordre strict d'exécution
```
P1 → P2 → P3 → P4 → P5 → P6 → P7 → P8 → P9
                                ↓
P10 → P11 → P12 → P13 → P14 → P15
                               ↓
P16 → P17 → P18 → P19 → P20 → PF
```

### Checkpoints obligatoires
- Après P4 : `pnpm -F web type-check` → 0 erreur
- Après P9 : test fonctionnel du flux complet `/ → /login → /runs → /runs/create → /runs/[id]`
- Après P15 : vérification que les nouvelles routes analytics retournent HTTP 200
- Après P20 : `pnpm run build` complet → 0 erreur

### Stack technique de référence
- Framework : Next.js App Router (monorepo pnpm/Turborepo)
- Langage : TypeScript strict
- Style : Tailwind CSS v3 + tokens Stitch dark mode
- Fonts : Manrope (display/headline) + Inter (body) + Roboto Mono (data)
- Auth : JWT via cookie, guard dans `middleware.ts` + `useAuth` hook
- API : Fetch wrapper dans `apps/web/src/lib/api/client.ts`
- Realtime : SSE via `useRunMonitoring` + `useRunUpdates`
