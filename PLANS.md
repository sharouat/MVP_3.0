## 2026-04-24 - Plan Sprint 1 quick wins UX confiance produit

### Objet

Corriger en moins d'une journee cinq defauts UX a fort impact confiance, sans refonte fonctionnelle:
- remplacer le signal `Live` de Monitoring par `Simulated demo telemetry`;
- centraliser la version produit;
- fusionner les entrees de navigation `Dashboard` et `Experiments`;
- remplacer les emojis d'artefacts dans `ResultsDashboard` par des icones Material Symbols;
- retirer la promesse `encrypted at rest` tant qu'elle n'est pas prouvee par le backend.

### Principe de correction

Ces corrections sont volontairement des quick wins:
1. elles ne changent pas le comportement algorithmique ARAMIS;
2. elles reduisent les promesses non prouvees;
3. elles diminuent les fausses affordances et contradictions visibles;
4. elles doivent rester bornees aux composants web concernes, sauf creation d'une constante partagee frontend.

### Increment S1-A - Monitoring honnete

But:
- supprimer l'ambiguite entre telemetrie reelle et simulation;
- conserver la page utile pour demo, mais sans la presenter comme production live.

Fichier cible:
- `apps/web/src/app/monitoring/page.tsx`

Travail:
1. Remplacer le badge/header `Live` par `Simulated demo telemetry`.
2. Remplacer `Real-time production monitoring` par une formulation explicite de demo.
3. Remonter le `DemoNotice` ou un badge equivalent au-dessus des KPIs.
4. Renommer les libelles critiques pour eviter toute interpretation operationnelle:
   - `Production status` -> `Demo signal status`;
   - `Live throughput` -> `Simulated throughput`;
   - `System health` -> `Demo system health`.
5. Ne pas supprimer les donnees simulees si elles servent la demo, mais les marquer sur chaque bloc principal.

Critere d'acceptation:
- aucun texte visible ne suggere une telemetrie backend reelle;
- `rg -n "Live|production monitoring|Real-time production" apps/web/src/app/monitoring/page.tsx` ne retourne plus de promesse non qualifiee.

Validation:
- `pnpm --filter @aramis/web exec tsc --noEmit`
- relecture visuelle code-only des libelles de monitoring.

### Increment S1-B - Version produit centralisee

But:
- supprimer les contradictions `V3.4 Intelligence` / `v4.2.0`;
- etablir une source de verite unique pour nom, version et label produit.

Fichiers cibles:
- `apps/web/src/lib/product.ts` ou `apps/web/src/lib/app-metadata.ts` a creer;
- `apps/web/src/components/Sidebar.tsx`;
- `apps/web/src/app/login/page.tsx`;
- `apps/web/src/app/settings/page.tsx`;
- eventuellement `apps/web/src/app/page.tsx` si le label produit y est duplique.

Travail:
1. Creer une constante frontend unique:
   - `PRODUCT_NAME = "ARAMIS"`;
   - `PRODUCT_VERSION = "v4.2.0"` ou autre valeur retenue;
   - `PRODUCT_EDITION = "Stitch Observatory"` ou label equivalent si utile.
2. Remplacer toutes les versions hardcodees dans Sidebar, Login et Settings.
3. Eviter de changer les metadata npm/package tant que le sprint cible seulement l'UX web.
4. Ajouter un commentaire court uniquement si la version est volontairement independante du package version.

Critere d'acceptation:
- `rg -n "V3\\.4|v4\\.2\\.0|Intelligence" apps/web/src` ne montre plus de version hardcodee hors constante.

Validation:
- `pnpm --filter @aramis/web exec tsc --noEmit`
- recherche anti-regression sur les versions.

### Increment S1-C - Fusion Dashboard / Experiments

But:
- eliminer la collision de navigation ou deux entrees differentes pointent vers `/runs`;
- reduire l'ambiguite du modele mental.

Fichier cible:
- `apps/web/src/components/Sidebar.tsx`

Travail:
1. Supprimer l'une des deux entrees `Dashboard` / `Experiments`.
2. Recommandation: conserver une entree unique `Runs` ou `Experiments` vers `/runs`.
3. Ajuster la logique `isActive` pour ne plus traiter `/runs/[id]` comme une entree separee artificielle.
4. Verifier que `/runs/create`, `/datasets`, `/monitoring`, `/settings` restent distincts.
5. Ne pas creer de nouvelle route si le sprint doit rester quick win.

Critere d'acceptation:
- une seule entree du menu pointe vers `/runs`;
- `NAV_ITEMS` ne contient plus deux items avec le meme `href`;
- la page detail run reste accessible et active l'entree unique de runs.

Validation:
- `pnpm --filter @aramis/web exec tsc --noEmit`
- relecture de `NAV_ITEMS` et de la fonction d'active state.

### Increment S1-D - Iconographie ResultsDashboard

But:
- remplacer les emojis d'artefacts par une iconographie coherente avec le reste de l'application;
- supprimer les risques d'encodage/mojibake sur la surface resultats.

Fichier cible:
- `apps/web/src/components/ResultsDashboard.tsx`

Travail:
1. Remplacer la table d'icones emoji par des noms Material Symbols:
   - `submission` -> `upload_file`;
   - `report` -> `description`;
   - `model` -> `model_training`;
   - `log` -> `article`;
   - fallback -> `insert_drive_file`.
2. Rendre l'icone avec `<span className="material-symbols-outlined">...</span>`.
3. Conserver les couleurs existantes seulement si hors scope; sinon les remplacer par variantes de design tokens dans Sprint 2.
4. Verifier que les labels d'artefacts restent textuels et accessibles.

Critere d'acceptation:
- aucun emoji n'est utilise comme icone d'artefact dans `ResultsDashboard`;
- la surface utilise la meme famille iconographique que le reste du web.

Validation:
- `pnpm --filter @aramis/web exec tsc --noEmit`
- `rg -n "📄|📊|🧠|📝|📁|emoji" apps/web/src/components/ResultsDashboard.tsx`

### Increment S1-E - Retrait du claim `encrypted at rest`

But:
- retirer une promesse de securite non demontree dans le flux upload inspecte;
- eviter une garantie produit que le code ne prouve pas.

Fichier cible:
- `apps/web/src/app/datasets/upload/page.tsx`

Travail:
1. Remplacer `encrypted at rest` par une formulation prouvable:
   - `CSV stored for ARAMIS processing`;
   - ou `Validated before run creation`;
   - ou `Stored according to workspace storage policy` seulement si cette politique existe et est visible.
2. Retirer toute mention de chiffrement, isolation utilisateur ou securite forte non supportee par le code inspecte.
3. Garder les contraintes reelles: CSV, taille max, validation schema, target selection si presentes.

Critere d'acceptation:
- `rg -n "encrypted|encryption|at rest|only to you|secure upload" apps/web/src/app/datasets/upload/page.tsx` ne retourne plus de promesse non prouvee.

Validation:
- `pnpm --filter @aramis/web exec tsc --noEmit`
- recherche anti-regression sur les claims securite.

### Ordre d'execution recommande

1. S1-A Monitoring honnete
2. S1-E Retrait du claim securite
3. S1-C Fusion navigation
4. S1-B Version centralisee
5. S1-D Iconographie resultats

Justification:
- traiter d'abord les risques de tromperie produit;
- ensuite corriger la navigation et les contradictions visibles;
- finir par la coherence visuelle a faible risque.

### Definition de fini

- Monitoring ne se presente plus comme une telemetrie live reelle;
- aucune promesse `encrypted at rest` ne reste visible sans preuve backend;
- une seule entree de sidebar pointe vers `/runs`;
- la version produit est lue depuis une constante unique;
- `ResultsDashboard` n'utilise plus d'emojis pour les artefacts;
- `pnpm --filter @aramis/web exec tsc --noEmit` passe;
- les recherches anti-regression listees ci-dessus sont propres.

## 2026-04-24 - Plan Sprint 2 UX / verite backend-front

### Objet

Definir un Sprint 2 concret, priorise et verifiable pour traiter les ecarts a plus fort impact apres les quick wins Sprint 1:
- corriger les classements / champions faux quand la metrique est a minimiser;
- remonter les diagnostics d'echec backend dans l'UI;
- retirer le faux claim de securite datasets ou implementer un contrat honnete;
- rendre les metadonnees dataset reelles apres upload;
- neutraliser les pages proxy qui affirment trop par rapport au backend reel.

### Strategie

1. Corriger d'abord les defauts qui peuvent faire prendre une mauvaise decision metier a l'utilisateur.
2. Corriger ensuite les defauts de confiance qui font croire a des garanties ou des traces inexistantes.
3. Finir par les surfaces analytiques proxy les plus trompeuses, sans refonte structurelle complete.

### Increments

#### S2-A - Verite des scores et leaderboards

But:
- garantir qu'une metrique `lower is better` ne produise jamais un champion, un tri ou une barre visuelle faux.

Travail:
- corriger `apps/api/src/services/view-dto-service.ts` pour trier `model_scores` selon la metrique;
- corriger `apps/web/src/app/runs/[id]/models/page.tsx` pour normaliser les barres de score en mode minimisation;
- verifier les helpers deja corrects (`getChampionFromResults`, `sortRuns`, `ResultsDashboard`) et ne toucher que les zones encore divergentes.

Validation:
- tests API cibles sur DTO `accuracy/champion/performance` avec metrique de regression;
- tests web cibles sur largeur/ordre des model cards si utile;
- `tsc` web + api.

#### S2-B - Diagnostics d'echec visibles

But:
- exposer en frontend les erreurs reelles de run deja disponibles dans le backend.

Travail:
- etendre `packages/shared/src/schemas/run.ts` et le mapper web pour inclure `errorCode` / `errorMessage`;
- propager ces champs depuis `apps/api/src/routes/runs.ts`;
- afficher un panneau de diagnostic utile dans `apps/web/src/app/runs/[id]/page.tsx` pour les runs `FAILED`.

Validation:
- tests shared / web sur mapping snake_case -> camelCase;
- test API cible si necessaire sur `/runs/detail/:id`;
- `tsc` web + api.

#### S2-C - Contrat datasets honnete

But:
- supprimer le faux claim "accessible only to you" tant qu'il n'existe pas de controle d'acces dataset par utilisateur;
- rendre les metadonnees `rowCount` / `columnCount` reelles apres upload.

Travail:
- corriger le wording dans `apps/web/src/app/datasets/upload/page.tsx`;
- calculer `row_count_estimate` et `column_count_estimate` dans `apps/api/src/routes/datasets.ts` au moment de l'upload;
- verifier que `/datasets` et `/datasets/[id]` affichent alors des valeurs utiles.

Validation:
- tests API cibles upload -> metadonnees;
- recherche texte anti-regression sur les faux claims de securite;
- `tsc` web + api.

#### S2-D - Neutralisation des proxies trompeurs

But:
- faire en sorte que les pages analytiques non branchees restent explicites sur leur nature derivee / illustrative.

Travail:
- durcir les disclaimers et le wording sur:
  - `apps/web/src/app/runs/[id]/preprocessing/page.tsx`
  - `apps/web/src/app/runs/[id]/preprocessing/pipeline/page.tsx`
  - `apps/web/src/app/runs/[id]/features/page.tsx`
- remplacer les termes factuellement faux (`permutation importance`, `SMOTE applied`, `Pipeline Integrity High`) par des formulations honnetes alignees sur `top_features`, `diagnostics`, ou `proxy`.

Validation:
- recherche texte anti-regression sur les termes retires;
- relecture code-only des pages;
- `tsc` web.

### Ordre d'execution recommande

1. S2-A verite des scores
2. S2-B diagnostics d'echec
3. S2-C contrat datasets honnete
4. S2-D neutralisation proxies

### Risques

- S2-A: risque faible a moyen si plusieurs surfaces ont duplique la logique `lower is better`.
- S2-B: risque faible, principalement contractuel.
- S2-C: risque moyen sur le cout upload si le comptage CSV est mal borne; garder une implementation simple et robuste.
- S2-D: risque faible fonctionnel, mais fort impact wording/credibilite.

### Definition de fini

- aucun DTO ou ecran de comparaison ne presente un champion faux sur metrique de regression;
- un run `FAILED` expose le code et le message d'erreur reels;
- l'upload dataset n'affirme plus une isolation inexistante;
- les datasets uploades affichent des metadonnees coherentes;
- les pages proxy restantes ne revendiquent plus des capacites non serialisees par le backend.

## 2026-04-24 - Plan de correction Sprint 1 UX quick wins

### Objet

Definir un plan de correction rigoureux, borne et verifiable pour quatre quick wins UX critiques:
- corriger les URLs de telechargement d'artefacts;
- brancher `datasetId` sur `/runs/create`;
- realigner la validation upload client/serveur;
- retirer ou marquer explicitement les claims non supportes sur landing/login/config.

### Strategie

1. Corriger d'abord les ecarts qui cassent une action utilisateur reelle (`download_url`, `datasetId`, validation upload).
2. Corriger ensuite les ecarts de credibilite produit a faible risque (claims non supportes).
3. Valider chaque lot avec preuves locales ciblees avant de passer au suivant.

### Increments

#### QW1-A - URLs de telechargement d'artefacts

But:
- garantir que toute URL de telechargement retournee par l'API soit resolvable depuis le frontend web;
- eliminer les liens visuellement actifs qui pointent vers le mauvais host.

Travail:
- verifier le contrat `download_url` emis par `apps/api/src/routes/runs.ts`;
- choisir une source de verite unique:
  - soit URL absolue emise par l'API;
  - soit path relatif et prefixage centralise via `api.baseUrl` cote web;
- corriger les surfaces qui consomment encore des URLs brutes.

Validation:
- test cible du contrat API si necessaire;
- verification TypeScript des consommateurs web;
- preuve manuelle par references de code sur les surfaces `ResultsDashboard` et detail modele.

#### QW1-B - Preselection dataset via `datasetId`

But:
- faire en sorte que `Use in New Run` depuis `/datasets/[id]` produise un effet observable et deterministic dans `/runs/create`.

Travail:
- lire `datasetId` via query params dans la page de creation ou dans `RunForm`;
- preselectionner le dataset correspondant;
- charger schema/preview associes;
- conserver les gardes existants si le dataset n'existe pas ou si le schema echoue.

Validation:
- test cible web si le repo couvre ce flux;
- verification anti-regression du wizard dataset -> configure;
- preuve de consommation effective du parametre et du chargement de schema.

#### QW1-C - Alignement validation upload client/serveur

But:
- supprimer les cas ou un fichier est accepte cote client puis refuse cote serveur sans contrat coherent.

Travail:
- comparer `apps/web/src/lib/datasetUploadPolicy.ts` et `apps/api/src/routes/datasets.ts`;
- decider une politique unique sur:
  - extension/MIME;
  - limite de taille;
  - message d'erreur user-facing;
- appliquer la meme regle des deux cotes.

Validation:
- tests cibles web/API sur taille et type de fichier;
- verification des messages d'erreur retournes;
- recontrole des limites affichees sur wizard et page upload dataset.

#### QW1-D - Neutralisation des claims non supportes

But:
- retirer toute promesse produit non demontree par le code inspecte;
- ou la marquer explicitement comme illustrative/demo/proxy.

Travail:
- inventorier les claims non supportes sur:
  - `apps/web/src/app/page.tsx`
  - `apps/web/src/app/login/page.tsx`
  - `apps/web/src/app/runs/[id]/config/page.tsx`
- classer chaque claim:
  - retirer;
  - reformuler vers une capacite reelle;
  - marquer `demo`/`illustrative`;
- unifier wording/versioning si necessaire quand cela evite une contradiction directe.

Validation:
- relecture code-only des surfaces touchees;
- recherche texte anti-regression sur les claims supprimes ou reformules;
- verification que les surfaces conservees restent honnetes sur leur statut reel.

### Ordre d'execution recommande

1. QW1-A `download_url`
2. QW1-B `datasetId`
3. QW1-C validation upload
4. QW1-D claims non supportes

### Risques

- QW1-A: risque faible, essentiellement contractuel.
- QW1-B: risque moyen sur l'etat du wizard si la preselection court-circuite un reset attendu.
- QW1-C: risque moyen si des fixtures/tests reposent sur un MIME permissif.
- QW1-D: risque faible fonctionnel, mais risque produit si le wording restant devient trop vague.

### Definition de fini

- aucun lien de telechargement actif ne pointe vers un host faux ou non resolu;
- `datasetId` depuis dataset detail pre-remplit reellement la creation de run;
- client et serveur partagent une politique d'upload coherente et verifiable;
- les surfaces landing/login/config ne promettent plus de capacites non supportees sans marquage explicite.

## 2026-04-23 - Audit UX/Ergonomie exhaustif + couverture backend/frontend ARAMIS

### Objet

Produire un audit UX exhaustif, strictement ancre dans le code, sur l'application web ARAMIS afin de:
- cartographier routes, composants transverses, contrats frontend et capacites backend reellement branchees;
- verifier la fiabilite UX des parcours critiques, la credibilite produit et la robustesse percue;
- etablir une matrice de couverture bidirectionnelle backend ↔ frontend sans valider implicitement de faux mappings.

### Methode

1. Cartographier les surfaces frontend critiques, la navigation globale et les contrats de donnees visibles.
2. Reconstituer les endpoints, services, workers, types partages et capacites produit reellement supportees.
3. Auditer les axes UX demandes (navigation, hierarchie, transitions, ergonomie, design system, accessibilite).
4. Etablir la matrice de couverture backend/frontend et classer chaque ecart.
5. Rediger un verdict direct, priorise, avec references de code precises et niveau de certitude explicite.

### Livrables

- audit structure par axes avec observations, impacts, causes probables et corrections concretes;
- matrice de couverture backend ↔ frontend demonstrable par le code;
- matrice de priorite et top actions immediates.

## 2026-04-09 - TTD corrections Kaggle coherence pipeline

### Objet

Corriger en mode TTD les incoherences de pipeline qui peuvent materially nuire au score Kaggle:
- alignement TF-IDF entre Phase 1, Phase 2, Phase 3 et Phase 4;
- alignement TF-IDF avec le sous-echantillonnage Phase 1;
- imputation mediane fit-on-train/apply-on-eval au lieu d'une imputation par bloc.

### Strategie TTD

1. Ecrire des tests rouges minimaux qui exposent les ecarts de representation et d'imputation.
2. Introduire des helpers partages de construction de matrices pour reutiliser exactement les memes transformations entre phases.
3. Introduire un artefact d'imputation appris sur le train et le propager sur validation / Df / submission.
4. Rejouer les tests cibles puis les checks requis selon la portee effective.

### Increments

#### TTD-K1 - Tests rouges TF-IDF coherence

- ajouter un test qui prouve que `phase2` et `phase3` reconstruisent aujourd'hui un baseline sans TF-IDF alors que `phase4` l'ajoute;
- ajouter un test qui prouve que le TF-IDF Phase 1 suit `data.exploration()` au lieu de `effective_rows` quand le subsampling est actif.

#### TTD-K2 - Constructeur partage de matrices

- extraire un helper partage pour construire les matrices baseline a partir de `Phase0Result`, avec prise en charge uniforme des colonnes numeric/boolean et des colonnes TF-IDF;
- reutiliser ce helper dans `phase1`, `phase2`, `phase3` et `phase4`;
- conserver les comportements contextuels deja distincts pour one-hot / target-mean / candidats.

#### TTD-K3 - Imputation fit/apply coherente

- ajouter un artefact d'imputation par colonne appris sur le train;
- appliquer ces medianes sur validation / train-final / submission au lieu d'apprendre une mediane sur chaque bloc;
- couvrir le contrat par des tests cibles.

## 2026-04-09 - Audit coherence code-only ARAMIS

### Objet

Realiser un audit technique strictement ancre dans le code source ARAMIS, sans utiliser la specification ni aucun artefact externe, afin de:
- cartographier les dependances entre composants implementes;
- identifier les prerequis implicites et les sorties exploitees en aval;
- relever uniquement les incoherences reelles qui degradent la fiabilite, la robustesse ou la coherence algorithmique.

### Methode

1. Inventorier les modules et points d'entree reels dans `aramis/src/`.
2. Reconstituer les dependances de donnees et de controle entre phases, stats, modeles et couches contract/io.
3. Verifier la coherence interne, inter-composants et algorithmique sur les chemins executes.
4. Formaliser uniquement les findings soutenus par des references de code precises.

### Livrables

- cartographie des dependances code-only;
- findings avec localisation, nature, impact et recommandation;
- mention explicite des zones inspectees sans incoherence materielle retenue.

## 2026-04-15 - Audit statistique critique ARAMIS

### Objet

Produire un audit technique et methodologique de la validite statistique d'ARAMIS strictement a partir du code source implemente, afin de:
- verifier si les relations detectees peuvent etre considerees robustes ou si elles sont surtout des artefacts de recherche automatisee;
- identifier les sources concretes de faux positifs, leakage, instabilite et non-reproductibilite;
- formuler des stress tests et corrections actionnables classes par impact/effort.

### Methode

1. Cartographier le pipeline reel de generation/evaluation/selection dans `aramis/src/`.
2. Inspecter les points critiques: split, CV, permutations, corrections multiples, target encoding, selection P1/P2/P3/P4 et empilements.
3. Relever uniquement les defauts materiels et les hypotheses non justifiees par le code.
4. Produire un verdict explicite sur la fiabilite actuelle, avec limites d'evidence quand le code ou les artefacts manquent.

### Livrables

- findings classes par criticite avec references de code precises;
- revue de solidite statistique (CV, permutations, FDR, stabilite);
- batterie de stress tests obligatoires;
- recommandations actionnables classees par impact/effort;
- verdict final de confiance avec conditions minimales d'usage.

## 2026-04-15 - Plan de correction robustesse statistique ARAMIS

### Objet

Definir un plan de correction executable, priorise et testable pour durcir la validite statistique d'ARAMIS sur huit axes:
- corriger immediatement le bug TF-IDF/subsampling en Phase 1;
- restaurer une vraie couche de confirmation non re-utilisee apres Phase 3, ou cesser de presenter P2 comme une confirmation finale;
- remplacer le NDR optionnel monopermutation par un controle nul obligatoire multi-permutations avec estimation empirique de FDR;
- ajouter une selection de stabilite par graines / resamples avant reporting;
- interdire la significativite P2 pour `f1` et `roc_auc` tant qu'aucune statistique par observation defendable n'est implementee;
- activer par defaut les garde-fous critiques, ou introduire un mode `trustworthy` bloquant;
- implementer reellement la calibration permutationnelle du prefilter, ou supprimer les options fantomes;
- exposer explicitement l'instabilite de selection dans les artefacts.

### Strategie

Ordre retenu:
1. Corriger d'abord les defauts invalidants a faible cout qui peuvent fabriquer ou mal etiqueter du signal.
2. Introduire ensuite les garde-fous methodologiques obligatoires qui changent le contrat statistique du pipeline.
3. Ajouter enfin les couches de stabilite, calibration et reporting qui transforment les sorties en resultats auditablement fiables.

### Increments

#### RS-A1 - Correctif immediat TF-IDF / subsampling P1

**Fichier principal** : `aramis/src/pipeline/phase1.rs`

- faire derivation TF-IDF strictement depuis `effective_rows` quand le subsampling P1 est actif;
- garantir l'alignement exact `raw_strings.len() == y.len() == n_rows` pour tout chemin P1;
- ajouter une regression test textuelle avec `analytics.phase1_max_samples < n_exploration`.

Preuve attendue:
- test rouge puis vert sur designeurs de lignes et valeurs TF-IDF;
- absence de desalignement row/label sous subsampling classification.

#### RS-A2 - Contrat de confirmation statistique non re-utilisee

**Fichiers principaux** :
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/pipeline/phase4.rs`
- `aramis/src/config/schema.rs`

Decision cible:
- introduire une vraie couche `confirmation_holdout` non reutilisee par Phase 3/4 pour les claims statistiques;
- si cette couche n'est pas encore implementee, renommer immediatement le langage artefact/API de P2 pour supprimer le mot `CONFIRMED` comme validation finale.

Option recommandee:
- court terme: renommer `CONFIRMED` -> `PASSED_P2` et toute formulation "confirmed feature";
- moyen terme: reserver un bloc de confirmation final jamais reutilise pour la selection de `Df`.

Preuve attendue:
- mapping explicite entre statut P2 et statut final;
- test garantissant qu'aucune ligne du bloc de confirmation final n'entre dans `Df`.

#### RS-A3 - NDR obligatoire multi-permutations + FDR empirique

**Fichiers principaux** :
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/config/schema.rs`
- artefacts / audit associes

- remplacer le `NDR_CHECK` top-N monopermutation par un module multi-permutations;
- calculer pour chaque run:
  - nombre de candidats retenus sous permutations,
  - distribution nulle de `delta_cv`,
  - estimation empirique de FDR / FDP selon seuils P1 et P2;
- rendre ce controle obligatoire pour les modes fiables;
- ajouter un statut bloquant si la masse de faux positifs attendus depasse le seuil admissible.

Preuve attendue:
- tests sur dataset aleatoire: FDR empirique basse et blocage si inflation;
- artefact de synthese avec `n_perm`, quantiles nuls, `expected_false_discoveries`, `empirical_fdr`.

#### RS-A4 - Selection de stabilite

**Fichiers principaux** :
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/config/schema.rs`

- evaluer recurrence des candidats sur plusieurs graines CV et resamples de lignes;
- definir un critere minimal de retention:
  - frequence de selection P1,
  - frequence de passage P2,
  - frequence de presence finale P3;
- filtrer ou taguer les candidats instables avant reporting final.

Preuve attendue:
- tests avec signal fort stable vs signal faible instable;
- artefact listant `selection_frequency`, `delta_cv_mean`, `delta_cv_std`.

#### RS-A5 - Interdiction P2 pour `f1` et `roc_auc`

**Fichiers principaux** :
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/config/schema.rs`

- bloquer la significativite P2 quand `metrics.primary in {f1, roc_auc}` tant qu'aucune statistique par observation defendable n'existe;
- soit:
  - erreur de configuration explicite en mode strict,
  - soit skip P2 significance avec statut `UNSUPPORTED_METRIC_FOR_SIGNIFICANCE`.

Preuve attendue:
- tests de rejet / skip explicite;
- disparition du proxy log-loss silencieux pour ces metriques.

#### RS-A6 - Mode fiable / trustworthy

**Fichiers principaux** :
- `aramis/src/config/schema.rs`
- `aramis/src/pipeline/phase0.rs`
- `aramis/src/app/run.rs`

- introduire un mode `trustworthy` ou equivalent;
- en mode `trustworthy`, imposer:
  - `bootstrap_enabled = true`
  - `analytics_ndr_check = true` ou son successeur multi-permutations
  - `analytics_holdout_check = true`
  - `analytics_leakage_sniff = true`
- hors mode `trustworthy`, autoriser l'execution mais marquer les artefacts comme non fiables.

Preuve attendue:
- validation config bloquante si garde-fous critiques desactives en mode fiable;
- audit explicite du niveau de confiance du run.

#### RS-A7 - Calibration permutationnelle du prefilter

**Fichiers principaux** :
- `aramis/src/stats/prefilter.rs`
- `aramis/src/config/schema.rs`
- `aramis/src/app/run.rs`

Option recommandee:
- implementer reellement `prefilter_calibrate_threshold` et `prefilter_n_perm_cal`;
- estimer un seuil empirique de score sous nul avant P1;
- sinon supprimer ces options du schema et de la documentation de sortie.

Preuve attendue:
- tests montrant que le seuil calibre se deplace sur donnees nulles vs structurees;
- plus aucun flag de config mort.

#### RS-A8 - Artefacts d'instabilite et intervalles d'effet

**Fichiers principaux** :
- `aramis/src/contract/artefacts.rs`
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/pipeline/phase3.rs`

- ajouter des artefacts dedies:
  - `selection_stability.csv`
  - `null_control_report.txt`
  - `effect_intervals.csv`
- y reporter:
  - sensibilite aux graines,
  - sensibilite aux resamples,
  - intervalles bootstrap des deltas,
  - statut de confiance du candidat.

Preuve attendue:
- fichiers deterministes, schema fixe, coverage tests.

### Ordre d'execution recommande

`RS-A1 -> RS-A5 -> RS-A6 -> RS-A2 -> RS-A3 -> RS-A7 -> RS-A4 -> RS-A8`

Rationale:
- `RS-A1` et `RS-A5` retirent des invalidites directes a faible cout;
- `RS-A6` fixe rapidement le contrat d'usage fiable;
- `RS-A2` clarifie le sens statistique des sorties avant d'ajouter de nouveaux controles;
- `RS-A3` et `RS-A7` installent les verrous nuls;
- `RS-A4` et `RS-A8` capitalisent ensuite pour la stabilite et le reporting.

### Validation

1. tests unitaires et integration cibles par increment;
2. `cargo fmt --check`
3. `rtk cargo clippy -- -D warnings 2>&1`
4. `rtk cargo test --lib 2>&1`
5. `rtk cargo test 2>&1` si le chantier touche le pipeline complet
6. `powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1`
7. `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1`

### Decision rules

- ne pas presenter un controle comme "statistique" s'il ne protege pas reellement contre la reutilisation adaptative des donnees;
- toute nouvelle sortie "reliable/trustworthy" doit etre bloquee si les garde-fous obligatoires ne sont pas actifs;
- prioriser les corrections qui reduisent les faux positifs et clarifient le contrat des artefacts avant tout enrichissement fonctionnel.

## 2026-04-15 - Plan TDD detaille robustesse statistique ARAMIS

### Objet

Transformer le plan de correction robustesse en increments TDD independants, avec:
- test rouge minimal;
- correction minimale;
- refactor local;
- preuve attendue;
- ordre d'integration limitant le risque de regression statistique.

### Sequencement TDD recommande

#### TDD-R1 - P1 TF-IDF / subsampling

**But** : supprimer tout desalignement entre lignes subsamplees, labels et colonnes TF-IDF.

Tests rouges:
- `phase1_tfidf_uses_effective_rows_when_subsampled`
- `phase1_tfidf_row_count_matches_sampled_y`
- `phase1_tfidf_sampled_rows_preserve_id_to_text_alignment`

Implementation minimale:
- faire construire `raw_strings` a partir de `effective_rows`;
- interdire tout chemin ou `tfidf_matrix` est derive d'un nombre de lignes different de `n_rows`.

Refactor:
- extraire un helper de collecte des colonnes texte a partir d'un slice de `DataRow`.

#### TDD-R2 - P2 metrics unsupported for significance

**But** : bloquer la pseudo-significativite de `f1` et `roc_auc`.

Tests rouges:
- `phase2_rejects_f1_for_statistical_significance`
- `phase2_rejects_roc_auc_for_statistical_significance`
- `phase2_supported_metric_still_runs_significance`

Implementation minimale:
- garde explicite avant calcul des erreurs par ligne / p-values;
- message d'erreur ou statut de skip normalise.

Refactor:
- centraliser `metric_supports_phase2_significance(metric_name)`.

#### TDD-R3 - trustworthy mode contract

**But** : rendre explicite le niveau de confiance du run et bloquer le faux mode fiable.

Tests rouges:
- `trustworthy_mode_rejects_when_bootstrap_disabled`
- `trustworthy_mode_rejects_when_null_control_disabled`
- `trustworthy_mode_rejects_when_holdout_disabled`
- `trustworthy_mode_rejects_when_leakage_sniff_disabled`
- `non_trustworthy_mode_marks_run_untrusted`

Implementation minimale:
- nouvelle cle config `analytics.trustworthy_mode` ou equivalent;
- validation config / pre-run gate;
- audit line normative du type `RUN_TRUST_LEVEL=trusted|untrusted`.

Refactor:
- helper unique `validate_trustworthy_contract(config)`.

#### TDD-R4 - langage P2 et contrat de confirmation

**But** : cesser d'annoncer une confirmation finale tant que Validation est reutilise en P3.

Tests rouges:
- `phase2_status_no_longer_uses_confirmed_label_when_reused_downstream`
- `phase2_csv_schema_uses_passed_p2_or_equivalent_status`
- `phase3_never_interprets_p2_status_as_final_confirmation`

Implementation minimale:
- renommer `CONFIRMED` -> `PASSED_P2` ou statut equivalent;
- mettre a jour artefacts, audit et code de selection aval.

Refactor:
- enum centralisee pour les statuts P2 au lieu de litteraux disperses.

#### TDD-R5 - vraie couche de confirmation finale non re-utilisee

**But** : introduire un bloc de confirmation final hors selection.

Tests rouges:
- `confirmation_holdout_rows_are_excluded_from_df`
- `final_confirmation_reports_candidates_without_feeding_phase3_selection`
- `phase4_reports_final_confirmation_status_separately_from_df_selection`

Implementation minimale:
- nouveau split logique sur `Expl+Val` vs `confirmation_holdout`, ou reservation explicite des lignes de confirmation;
- P3 construit `Df` sans ce bloc;
- nouveau rapport final de confirmation.

Refactor:
- abstraire les vues de donnees pour rendre impossible l'acces accidental au bloc de confirmation depuis P3.

#### TDD-R6 - NDR multi-permutations obligatoire

**But** : remplacer la sanity check top-N mono-permutation par un controle nul defendable.

Tests rouges:
- `null_control_runs_multiple_permutations`
- `null_control_reports_empirical_fdr`
- `null_control_can_fail_trustworthy_run_on_inflated_false_discoveries`
- `null_control_is_not_skippable_in_trustworthy_mode`

Implementation minimale:
- nouvelle config `analytics.null_control_n_perm` et seuils empiriques;
- boucle de permutations avec memoization raisonnable du baseline si possible;
- artefact `null_control_report`.

Refactor:
- extraire un module dedie `pipeline/null_control.rs`.

#### TDD-R7 - calibration permutationnelle du prefilter

**But** : supprimer le faux contrat `prefilter_calibrate_threshold` / `n_perm_cal`.

Tests rouges:
- `prefilter_threshold_calibration_uses_n_perm_cal`
- `prefilter_calibration_changes_threshold_on_null_data`
- `prefilter_disabled_calibration_preserves_previous_static_threshold`

Implementation minimale:
- calcul d'un seuil empirique sous permutations pour la score method supportee;
- si non supporte, erreur explicite plutot que flag ignore.

Refactor:
- separer `score_raw_features` et `calibrate_prefilter_threshold`.

#### TDD-R8 - selection de stabilite

**But** : mesurer puis exiger la recurrence des candidats.

Tests rouges:
- `stability_selection_rejects_candidates_below_frequency_threshold`
- `stability_selection_keeps_strong_recurrent_signal`
- `stability_selection_reports_seed_and_resample_frequencies`

Implementation minimale:
- config `stability_n_seeds`, `stability_n_resamples`, `stability_min_frequency`;
- agrégat par `candidate_id` sur repetitions;
- filtre ou tag de sortie.

Refactor:
- module dedie `pipeline/stability.rs` avec structures de resume.

#### TDD-R9 - artefacts d'instabilite et intervalles d'effet

**But** : rendre l'incertitude visible et deterministe.

Tests rouges:
- `selection_stability_csv_is_emitted_with_fixed_schema`
- `effect_intervals_csv_contains_bootstrap_or_resample_intervals`
- `artefacts_mark_unstable_candidates_explicitly`

Implementation minimale:
- nouveaux IDs d'artefacts;
- emission deterministe triee;
- raccordement aux resultats bootstrap / stability / null control.

Refactor:
- helpers de serialization dedies pour eviter la duplication de formats CSV/TXT.

### Ordre d'execution final

`TDD-R1 -> TDD-R2 -> TDD-R3 -> TDD-R4 -> TDD-R5 -> TDD-R6 -> TDD-R7 -> TDD-R8 -> TDD-R9`

### Gates par bloc

- bloc 1 (`R1-R4`) : `fmt`, `clippy`, `test --lib`
- bloc 2 (`R5-R7`) : `fmt`, `clippy`, `test --lib`, `test`
- bloc 3 (`R8-R9`) : `fmt`, `clippy`, `test --lib`, `test`, `gate_v1`, `gate`

## 2026-03-25 - Target Encoding candidat P1 fold-aware

### Objet

Introduire `target_mean(col)` comme candidat P1 evaluable par `delta_cv` sans leakage, tout en respectant les contraintes ARAMIS:
- pas d'acces Test avant P3;
- determinisme strict;
- pas de reconstruction implicite non contextuelle pour une transformation qui depend de la target;
- pas de fuite de target dans `Df`.

### Decision d'architecture

Le chantier est retenu en `correct now`, avec restriction initiale:
- active uniquement pour `Regression` et `BinaryClassification`;
- desactive pour `MulticlassClassification`.

Le point non negociable est le cycle de vie suivant:
- P1: `fit_on_train_fold -> apply_on_val_fold`
- P2: `fit_on_Expl -> apply_on_Val`
- P3: `cross-fit on Df` pour construire la colonne train finale
- P4: `fit_on_full_Df -> apply_on_submission`

Le plan initial est refuse en l'etat sur deux points:
- `raw_cat_*` ne doit pas etre expose publiquement sans garde-fou de phase;
- une simple `TargetEncMap` finale ne suffit pas pour construire `Df` sans leakage.

### Increments

#### TE-A1 - Helpers purs de target encoding

**Fichier principal** : `aramis/src/pipeline/target_encode.rs`

Ajouter des primitives reutilisables, sans mutation de `Phase0Result`:
- `TargetEncMap`
- `fit_target_enc_map(raw_col, y, row_idx, smoothing_m)`
- `apply_target_enc_map(raw_col, map, row_idx)`
- `cross_fit_target_encoding(raw_col, y, folds, smoothing_m)`

Contraintes:
- `BTreeMap` uniquement;
- categories non vues -> `global_mean`;
- manquants -> representation deterministe unique;
- aucun `HashMap`, aucun `panic!` de chemin nominal.

Preuve attendue:
- tests unitaires purs sur map, unseen, smoothing, determinisme.

#### TE-A2 - Snapshot controle des colonnes categorielles brutes

**Fichiers principaux** : `aramis/src/pipeline/phase0.rs`, `aramis/src/app/facade.rs`

Ajouter un stockage interne des colonnes categorielle brutes, sans exposition publique brute:
- `RawCategoricalSnapshot { expl, val, test }`

Regles:
- snapshot juste apres typage, avant one-hot / target encoding / label encoding;
- snapshot reserve aux colonnes `Categorical`;
- acces par accesseurs controles seulement;
- aucun acces Test avant P3.

Preuve attendue:
- tests de non-regression sur la discipline `DatasetView`;
- verification qu'aucun chemin P1/P2 ne lit les categories Test.

#### TE-A3 - Ajout de `Transformation::TargetMean`

**Fichiers principaux** : `aramis/src/features/catalog.rs`, `aramis/src/pipeline/phase2.rs`, `aramis/src/pipeline/phase3.rs`

Ajouter:
- `Transformation::TargetMean`
- `candidate_id -> target_mean(col)`
- support de parsing dans P2/P3

Regles:
- transformation unaire;
- ne doit pas passer par le chemin `apply()` stateless existant;
- pas de `panic!` comme interface de controle.

Preuve attendue:
- tests parse/unparse;
- test format `target_mean(col_a)`.

#### TE-A4 - Generation des candidats P1

**Fichier principal** : `aramis/src/pipeline/phase1.rs`

Ajouter la generation de candidats `target_mean(col)`:
- scenario `ADD` uniquement;
- seulement pour colonnes `Categorical`;
- seulement si `problem_type` est regression ou binaire;
- initialement, exclure les colonnes deja target-encodees dans le baseline P0.

Decision de coexistence retenue pour le premier increment:
- conserver le target encoding P0 existant;
- ne pas generer `TargetMean` pour les colonnes deja encodees en baseline.

Preuve attendue:
- test de generation presence/absence selon type de probleme et baseline.

#### TE-A5 - Evaluation P1 fold-aware

**Fichier principal** : `aramis/src/pipeline/phase1.rs`

Brancher `evaluate_candidate`:
- chemin stateless existant pour les transformations numeriques;
- chemin contextuel pour `TargetMean`.

Pour `TargetMean`:
- a chaque fold:
  - fit du map sur `train_idx`;
  - application sur `train_idx` et `val_idx`;
  - injection de la colonne dans les matrices de fold;
- baseline inchangee.

Preuve attendue:
- test anti-leakage fold-aware;
- test determinisme;
- test integration P1 avec retention/exclusion selon `delta_min`.

#### TE-A6 - Stockage P1 de l'artefact utile a P2

**Fichier principal** : `aramis/src/pipeline/phase1.rs`

Ajouter dans `Phase1Result`:
- `target_mean_selected: BTreeMap<String, TargetMeanArtifact>`

Contenu minimal:
- `full_expl_map: TargetEncMap`

Regle:
- ce stockage sert uniquement a P2;
- il ne doit pas etre reutilise tel quel pour construire `Df` en P3.

Preuve attendue:
- test de presence pour un candidat retenu.

#### TE-A7 - Application explicite en P2

**Fichier principal** : `aramis/src/pipeline/phase2.rs`

Ajouter une branche speciale de reconstruction:
- train: application de `full_expl_map` sur Expl;
- validation: application du meme map sur Val.

Regles:
- unseen category en Val -> `global_mean`;
- aucun fallback vers `compute_candidate_column_from_id` stateless.

Preuve attendue:
- test de reconstruction P2;
- test unseen category.

#### TE-A8 - Construction correcte de `Df` en P3

**Fichier principal** : `aramis/src/pipeline/phase3.rs`

Pour tout `FINAL_ADD target_mean(col)`:
- produire la colonne train par `cross_fit_target_encoding` sur `Df = Expl + Val`;
- append cette colonne a `df_matrix`;
- fitter en parallele `full_df_map` sur tout `Df` et le stocker pour P4.

Ajouter dans `Phase3Result`:
- `target_mean_final_maps: BTreeMap<String, TargetEncMap>`

Regles:
- il est interdit de faire `fit on full Df -> apply on full Df` pour la colonne train;
- zero acces Test pour fitter le map.

Preuve attendue:
- test `Df` cross-fit;
- verif determinisme;
- verif de non-leakage par construction.

#### TE-A9 - Application en P4

**Fichier principal** : `aramis/src/pipeline/phase4.rs`

Pour la soumission externe:
- lire la colonne categorielle brute dans le CSV de soumission;
- appliquer `Phase3Result.target_mean_final_maps[col]`;
- unseen -> `global_mean`.

Regles:
- ne pas dependre de `raw_cat_test` interne pour la soumission;
- reutiliser la validation de schema de soumission existante.

Preuve attendue:
- test d'application P4 sur CSV externe;
- test colonne absente -> erreur normale;
- run de verification avec presence de `target_mean(...)` dans les artefacts P1/P2/P3.

### Tests minimaux obligatoires

1. `target_enc_map_basic`
2. `target_enc_fold_aware_no_leakage`
3. `target_enc_unseen_category`
4. `target_enc_smoothing_rare`
5. `target_enc_deterministic`
6. `target_enc_candidate_id_format`
7. `target_enc_candidate_generated_in_phase1`
8. `target_enc_candidate_evaluated_fold_aware`
9. `target_enc_p2_rebuild_from_expl_map`
10. `target_enc_p3_cross_fit_df`
11. `target_enc_p4_submission_apply`

### Risques et garde-fous

- Leakage train en P3
  Mitigation: cross-fit obligatoire sur `Df`; interdire `full-fit -> self-apply`

- Lecture Test avant P3
  Mitigation: snapshot brut non public, acces controles par phase

- Explosion du nombre de candidats
  Mitigation: integrer `TargetMean` dans `max_candidates` et la troncature existante

- Coexistence avec TE P0
  Mitigation: premier increment = ne pas candidater les colonnes deja TE en baseline

- Surcout memoire
  Mitigation: snapshot limite aux colonnes `Categorical`, revue des allocations avant merge

- Semantique multiclass incoherente
  Mitigation: feature desactivee pour multiclass

### Ordre d'execution recommande

`TE-A1 -> TE-A2 -> TE-A3 -> TE-A4 -> TE-A5 -> TE-A6 -> TE-A7 -> TE-A8 -> TE-A9`

### Gate final

Avant cloture:

1. `cargo fmt --check`
2. `rtk cargo clippy -- -D warnings 2>&1`
3. `rtk cargo test --lib 2>&1`
4. `rtk cargo test 2>&1` si le chantier touche les runs de pipeline complets
5. `grep -rn 'HashMap' src/ | grep -v '//.*HashMap'` -> vide
6. `grep -rn 'println!\|eprintln!\|print!' src/` -> vide
7. run de verification avec trace de `target_mean(...)` dans les artefacts P1/P2/P3
8. verification empirique sans regression manifeste sur un dataset de reference

## 2026-03-25 - Corrections revue critique ARAMIS

1. Retablir une source unique de verite pour `PiiGuard` entre `run_phase0` et les `ArtefactProxy`.
2. Extraire ou reutiliser une sanitisation normative unique pour aligner Phase 4 sur Phase 0.
3. Durcir la validation de soumission:
   - exiger les colonnes brutes `Numeric` et `Boolean`;
   - resoudre la colonne ID par header au lieu de supposer l'index 0.
4. Ajouter les tests minimaux couvrant:
   - blocage PII effectif sur ecriture;
   - sanitisation coherente des colonnes accentuees;
   - rejet d'une colonne booleenne manquante;
   - extraction correcte de l'ID hors position 0.
5. Valider par `cargo fmt --check`, `rtk cargo test --lib 2>&1`, puis checks supplementaires selon ce que l'environnement autorise.

## Plan #OOF-STACK — Stacking OOF avec meta-learner

**Référence** : Amélioration │ 2 │ Majeur │ Élevé │
**Fichier principal** : `src/pipeline/phase4.rs`
**Fonctions ciblées** : `oof_stacking_blend`, `select_meta_alpha`
**Date** : 2026-03-24

---

### Contexte

L'implémentation actuelle (`oof_stacking_blend`) fonctionne : k-fold OOF → Ridge meta-learner avec alpha CV → prédiction submission. Les notebooks Kaggle (voir `Examples Kaggle/`) montrent 4 améliorations concrètes non implémentées.

**Résultats mesurés** : OOF stacking → RMSLE 0.13371 (Kaggle). Blend top-3 → 0.13800 (dégradé car simplex sélectionne un seul modèle à poids=1.0).

---

### Analyse des écarts — 5 points

#### EX-OOF-01 — Vérification de diversité (corrélation OOF) `[CORRIGER]`

**Observation** : Aucune vérification de corrélation entre colonnes OOF avant fitting du meta-learner.
**Impact Kaggle** : corr > 0.9999 entre prédicteurs OOF → Ridge instable, ensemble dégradé vs best single model.
**Gain concret** : Détection et élimination des modèles redondants → meta-learner plus stable.

**Implémentation** :
```
Après construction de oof_mat (ligne ~1067), avant select_meta_alpha :
  - Calculer matrice de corrélation n_valid × n_valid (pearson sur colonnes OOF)
  - Pour chaque paire (i,j) avec |corr(i,j)| > CORR_THRESHOLD (= 0.95) :
      → Éliminer le modèle avec le rang P1 le plus faible (ou indice plus grand si pas de baseline)
      → Logger W-BLEND-CORR dans audit log (WarnCode)
  - Reconstruire valid_indices après filtrage
```

**Zones touchées** :
- `phase4.rs::oof_stacking_blend` : ajout du bloc de filtrage (±30 lignes)
- `io/audit_log.rs::WarnCode` : ajouter `BlendCorrelatedModels`

**Risque** : Faible. Logique additive après construction OOF, avant fitting.
**Validation** : test unitaire — 2 colonnes OOF identiques → une éliminée, audit log contient W-BLEND-CORR.

---

#### EX-OOF-02 — Non-négativité des poids Ridge `[CORRIGER]`

**Observation** : `RidgeRegression::fit` peut apprendre des poids négatifs sur les colonnes OOF.
**Impact** : Un poids négatif = meta-learner qui "inverse" un modèle. Incohérent pour un ensemble de régresseurs positifs.
**Kaggle** : `LinearRegression(positive=True)` standard dans les notebooks de fusion.
**Gain concret** : Poids économiquement interprétables, stabilité accrue.

**Implémentation** : Post-fit weight clipping (minimal, sans modifier Ridge internals) :
- Après `meta_ridge.fit(&oof_mat, y_train_t)?` : exposer les weights via `weights_mut()`, clipper à `max(0.0)`, renormaliser par la somme.
- Si somme ≤ 1e-12 (tous négatifs) : fallback poids égaux.

**Zones touchées** :
- `models/ridge.rs` : ajouter `pub fn weights(&self) -> &[f64]` et `pub fn set_weights(&mut self, w: Vec<f64>)`
- `phase4.rs::oof_stacking_blend` : bloc post-fit (±10 lignes)

**Risque** : Faible. Seul le comportement Ridge avec poids négatifs est modifié.
**Validation** : test unitaire — OOF matrix avec une colonne de bruit → poids ≥ 0 après clipping.

---

#### EX-OOF-03 — Méta-features agrégées (mean, std des prédictions OOF) `[CORRIGER]`

**Observation** : L'OOF matrix contient uniquement les prédictions brutes (n_train × n_models). Les notebooks Kaggle ajoutent mean et std comme features supplémentaires.
**Gain concret** : Ridge peut exploiter l'accord/désaccord des modèles comme signal méta → amélioration marginale mais mesurable (Kaggle: ~0.001 RMSLE).

**Implémentation** :
- Après construction de `oof_mat` compact (n_train × n_valid) :
  - Calculer par ligne : `row_mean = mean(preds_i)`, `row_std = std(preds_i)` (std=0 si n_valid=1)
  - Appender 2 colonnes → oof_mat devient n_train × (n_valid + 2)
  - Même extension pour `submit_mat`

**Zones touchées** :
- `phase4.rs::oof_stacking_blend` : extension oof_mat et submit_mat (±20 lignes)

**Risque** : Faible. Ridge gère n_features arbitraire.
**Validation** : test unitaire — 2 modèles → après extension, n_cols == 4.

---

#### EX-OOF-04 — Métrique primaire dans select_meta_alpha `[ACCEPTÉ — à ne pas corriger]`

**Observation** : `select_meta_alpha` minimise toujours RMSE indépendamment de la métrique primaire.
**Pourquoi accepté** : RMSE est une perte L2 universelle cohérente pour sélectionner l'alpha d'un Ridge meta-learner. L'optimisation via MAE ou R² sur un meta-learner Ridge ne déplace pas significativement le minimum d'alpha en pratique. La complexité ajoutée fragilise sans gain réel mesurable.

---

#### EX-OOF-05 — Logging des poids et alpha du meta-learner `[CORRIGER]`

**Observation** : Aucun audit trail de l'alpha sélectionné ni des poids Ridge assignés à chaque modèle.
**Gain concret** : Observabilité → diagnostic en cas de comportement inattendu.
**Coût** : Zéro risque, uniquement additif.

**Implémentation** :
- Ajouter `audit: &mut AuditLog` à la signature de `oof_stacking_blend`
- Après `select_meta_alpha` : logger `META_ALPHA alpha=<val>`
- Après post-fit clipping (EX-OOF-02) : logger `META_WEIGHT model=<name> weight=<wi>` pour chaque modèle valide

**Zones touchées** :
- `phase4.rs::oof_stacking_blend` : nouvelle signature + 2 blocs logging (±10 lignes)
- `phase4.rs::run_phase4` : propager `audit` à l'appel de `oof_stacking_blend`

---

### Ordre d'implémentation

| # | Item | Effort | Dépendance |
|---|------|--------|------------|
| 1 | EX-OOF-05 — Signature audit + logging | S (~20 lignes) | Aucune |
| 2 | EX-OOF-02 — Non-négativité Ridge | S (~20 lignes) | `models/ridge.rs` exposer weights |
| 3 | EX-OOF-01 — Diversité / corrélation | M (~50 lignes) | EX-OOF-05 (audit dispo) |
| 4 | EX-OOF-03 — Méta-features agrégées | S (~20 lignes) | Aucune |

---

### Tests à ajouter (minimum)

1. `oof_stacking_blend_logs_meta_alpha` — audit contient "META_ALPHA" après appel
2. `oof_meta_weights_nonnegative_after_clipping` — Ridge avec sortie négative → poids ≥ 0
3. `oof_stacking_blend_removes_correlated_column` — 2 colonnes OOF identiques → n_valid = 1 après filtrage
4. `oof_mat_has_mean_std_columns` — après extension, n_cols = n_models + 2

---

### Gates de validation

```bash
rtk cargo build 2>&1
rtk cargo test --lib 2>&1
grep -rn 'HashMap' src/ | grep -v '//.*HashMap'   # vide
grep -rn 'println!\|eprintln!\|print!' src/        # vide
rtk cargo clippy -- -D warnings 2>&1
cargo fmt --check
```

---

## 2026-03-19 - Analyse ARAMIS_Avant_Apres

1. Extraire exhaustivement les corrections mentionnees dans `ARAMIS_Avant_Apres.docx`.
2. Verifier pour chacune:
   - le comportement actuel du code ARAMIS;
   - l'exigence normative exacte dans `ARAMIS_V15_2_25_4.docx`;
   - le gain technique reel attendu si correction.
3. Classer chaque point en `correct now`, `accepted / do not correct`, ou `insufficient evidence`.
4. Produire un plan de correction priorise, avec zones touchees, risques, preuves attendues et parcours de validation.

## 2026-03-19 - Implementation des corrections retenues

1. EX-016:
   - aligner les flags `models_enable_*` avec le support reel du factory;
   - interdire proprement les activations FFI non supportees plutot que simuler un check vide.
2. EX-021:
   - ajouter le leakage sniffing juste apres Phase 0;
   - operer sur les features source numeriques, avec noms sanitizes seulement.
3. EX-020:
   - implementer le vrai NDR sur cible permutee pour le top-N Phase 1;
   - conserver la determinisme et eviter la duplication fragile du scoring.
4. EX-023:
   - ajouter le holdout consistency check en Phase 4 apres selection de `global_model*`.
5. Valider par `fmt`, `clippy`, tests, puis gates si les checks precedents passent.

## 2026-04-08 - Audit web full-stack UX/navigation/robustesse

### Objet

Auditer exclusivement le code source implemente dans `apps/web`, `apps/api`, `apps/worker` et les packages partages afin d'identifier les problemes reels qui degradent:
- la coherence de navigation et des ecrans;
- la clarte des interactions et la qualite UX;
- la robustesse d'execution;
- la synchronisation frontend/backend.

### Perimetre et regles

- source unique: le code;
- aucune utilisation normative de la specification, de documents annexes ou d'hypotheses produit externes;
- priorite aux defauts reproductibles ou fortement etayes par les flux et contrats visibles dans le code;
- sortie attendue: findings techniques avec impact concret et correction actionnable.

### Plan

1. Cartographier les routes, pages, composants interactifs, hooks de donnees et endpoints exposes.
2. Reconstituer les parcours utilisateur principaux et leurs dependances d'etat, de navigation et de timing.
3. Verifier l'alignement reel frontend/backend:
   - schemas, payloads, statuts, transformations, invalidation/refetch.
4. Relever uniquement les problemes materiels sur navigation, UX, robustesse et synchronisation.
5. Consolider les constats avec references de code precises et expliciter les incertitudes restantes.

### Validation de l'audit

- revue croisee des routes UI et API implementees;
- verification locale des parcours critiques par lecture de code et dependances;
- aucune conclusion non ancree dans un fichier/fonction/composant identifiable.

## 2026-04-08 - Corrections audit web full-stack

### Objet

Corriger les defauts materiels identifies dans le parcours web:
- fuite d'etat entre upload CSV et dataset existant dans `RunForm`;
- parsing CSV UI fragile sur champs quotes/virgules;
- doubles actions destructives depuis les modales;
- perte definitive du temps reel apres incident SSE;
- perte de `best_score = 0` entre API et UI.

### Increments

#### WEB-A1 - Integrite du flux de creation

**Fichier principal** : `apps/web/src/components/RunForm.tsx`

- introduire une source de dataset explicite;
- centraliser les resets d'etat lies au changement de source ou de dataset;
- supprimer toute dependance implicite a `uploadedColumns.length > 0` pour determiner le mode de configuration;
- rendre la configuration coherente avec la source reellement selectionnee.

Preuve attendue:
- test ou verification ciblee du scenario upload -> retour -> dataset existant;
- absence de colonnes d'un upload precedent dans le flux dataset existant.

#### WEB-A2 - Parsing CSV robuste pour l'inspection UI

**Fichier principal** : `apps/web/src/components/RunForm.tsx`

- remplacer le parsing ad hoc par un parseur CSV qui respecte quotes, virgules et echappements;
- conserver l'usage borne a l'inspection UI locale.

Preuve attendue:
- test avec champs quotes contenant des virgules;
- alignement correct colonnes / valeurs echantillonnees.

#### WEB-A3 - Verrouillage des actions destructives

**Fichiers principaux** :
- `apps/web/src/app/runs/page.tsx`
- `apps/web/src/app/runs/[id]/page.tsx`
- `apps/web/src/components/ConfirmDialog.tsx`

- propager les etats `isDeleting` / `isCancelling` au dialog;
- ajouter un garde-fou dans les handlers pour ignorer une seconde action pendant la mutation;
- empecher les etats visuels contradictoires pendant l'execution.

Preuve attendue:
- une seule requete par confirmation;
- boutons de modale desactives pendant la requete.

#### WEB-A4 - Resilience SSE et resynchronisation

**Fichiers principaux** :
- `apps/web/src/hooks/useRunUpdates.ts`
- `apps/web/src/app/runs/[id]/page.tsx`

- ne pas couper definitivement le flux au premier incident transitoire;
- ajouter une strategie de reconnexion avec backoff;
- resynchroniser l'ecran via fetch detail / phases apres incident ou reprise.

Preuve attendue:
- le detail de run se remet a jour sans refresh manuel apres une erreur SSE simulee;
- l'etat `isConnected` redevient vrai apres reprise.

#### WEB-A5 - Conservation de `best_score = 0`

**Fichiers principaux** :
- `apps/api/src/routes/runs.ts`
- `apps/web/src/app/runs/[id]/page.tsx` si ajustement mineur necessaire

- remplacer les tests de verite par des tests nullish pour les scores numeriques.

Preuve attendue:
- un score `0` traverse API -> UI sans etre converti en `null`.

### Validation

1. tests ou checks cibles web/api sur les zones touchees;
2. verification du diff sur les 5 anomalies corrigees;
3. explicitation de tout point non verifie.

## 2026-04-08 - TDD corrections audit web restant

### Objet

Corriger en TDD les 5 anomalies web encore ouvertes:
- incoherence auth entre ecrans web et endpoints de listing;
- `targetColumn` arbitraire sur dataset existant;
- liste des runs bloquee apres erreur transitoire;
- tri score qui traite `0` comme absent;
- nettoyage incomplet des connexions SSE fermees.

### Strategie

Ordre retenu:
1. `AUTH-ALIGN`
2. `DATASET-SCHEMA`
3. `RUNS-LIST`
4. `SSE-CLEANUP`

Raison:
- supprimer d'abord l'ambiguite d'acces aux donnees;
- fiabiliser ensuite le parcours critique de creation de run;
- corriger ensuite les regressions de liste et le backend SSE.

### Increments

#### TDD-A1 - AUTH-ALIGN

**Fichiers principaux** :
- `apps/api/src/routes/runs.ts`
- `apps/api/src/routes/datasets.ts`
- `apps/web/src/hooks/useAuth.ts`
- `apps/web/src/app/runs/page.tsx`

Boucle TDD:
- ecrire les tests rouges API pour exiger une session sur `GET /runs` et `GET /datasets`;
- ecrire les tests rouges UI pour interdire l'affichage persistant de `/runs` quand `useAuth()` conclut a une session invalide;
- proteger les endpoints de listing avec `requireAuth`;
- rediriger / bloquer le rendu de `/runs` tant que l'auth n'est pas validee.

Preuve attendue:
- `GET /runs` et `GET /datasets` -> `401` sans session;
- `/runs` ne reste pas visible si `user === null` hors chargement.

#### TDD-A2 - DATASET-SCHEMA

**Fichiers principaux** :
- `apps/api/src/routes/datasets.ts`
- `apps/api/src/routes/runs.ts`
- `apps/web/src/components/RunForm.tsx`

Boucle TDD:
- tests rouges pour exposer les colonnes d'un dataset existant;
- tests rouges pour rejeter `target_column` absent du dataset lors du `POST /runs`;
- tests rouges UI pour imposer un select controle sur dataset existant;
- implementation backend + UI minimale;
- refactor de l'etat de schema dans le formulaire.

Preuve attendue:
- impossible de creer un run avec une cible inexistante;
- plus de champ libre pour la cible des datasets existants.

#### TDD-A3 - RUNS-LIST

**Fichier principal** : `apps/web/src/app/runs/page.tsx`

Boucle TDD:
- test rouge de reprise apres erreur transitoire;
- test rouge de tri score avec `0`, valeur definie et `null`;
- correction minimale de la remise a zero d'erreur et du comparateur;
- extraction optionnelle d'un helper de tri pur si cela simplifie les tests.

Preuve attendue:
- la liste revient automatiquement apres succes;
- `0` est trie comme un score valide.

#### TDD-A4 - SSE-CLEANUP

**Fichier principal** : `apps/api/src/routes/updates.ts`

Boucle TDD:
- test rouge d'ouverture / fermeture SSE;
- test rouge sur suppression du registre et nettoyage heartbeat;
- implementation d'une structure de connexion explicite;
- refactor du broadcast et du cancel sans usage de `this`.

Preuve attendue:
- aucune connexion fermee ne reste referencee;
- aucun heartbeat ne survit a la fermeture.

### Validation

1. tests rouges puis verts par increment;
2. verification du diff par parcours utilisateur;
3. explicitation des checks bloques par l'environnement si necessaire.

## 2026-04-08 - Corrections UX/navigation web restant

### Objet

Corriger les dernieres anomalies web encore ouvertes sur:
- preservation de la destination initiale lors du passage par `/login`;
- robustesse de `useAuth()` en cas de panne transitoire;
- alignement de `/runs/create` sur le meme garde d'auth que `/runs`;
- resynchronisation entre dataset visuellement selectionne et schema charge dans `RunForm`;
- validation symetrique de `test_dataset_id` a la creation d'un run.

### Ordre

1. `LOGIN-REDIRECT`
2. `AUTH-DEGRADED`
3. `CREATE-GUARD`
4. `EXISTING-DATASET-STATE`
5. `TEST-DATASET-VALIDATION`

### Increments

#### UXW-A1 - LOGIN-REDIRECT

**Fichiers principaux** :
- `apps/web/src/middleware.ts`
- `apps/web/src/app/login/page.tsx`

- propager `pathname + search` dans `redirect`;
- conserver `/runs` comme fallback si `redirect` absent.

Preuve attendue:
- un acces direct a une page protegee revient a cette page apres login.

#### UXW-A2 - AUTH-DEGRADED

**Fichiers principaux** :
- `apps/web/src/hooks/useAuth.ts`
- `apps/web/src/app/runs/page.tsx`

- distinguer session invalide et panne transitoire;
- ne mettre `user = null` que sur `401`;
- exposer un etat de degradation consommable par les ecrans.

Preuve attendue:
- une erreur reseau sur `auth/me` ne provoque plus une deconnexion visuelle immediate.

#### UXW-A3 - CREATE-GUARD

**Fichier principal** : `apps/web/src/app/runs/create/page.tsx`

- aligner la page sur `useAuth()` au lieu d'un check local ad hoc;
- ne pas rendre le formulaire comme exploitable si l'auth est incertaine ou degradee;
- rendre visibles les erreurs de chargement des datasets proteges.

Preuve attendue:
- `/runs/create` suit la meme logique d'auth que `/runs`.

#### UXW-A4 - EXISTING-DATASET-STATE

**Fichier principal** : `apps/web/src/components/RunForm.tsx`

- supprimer les etats hybrides "dataset selectionne sans schema";
- soit reinitialiser la selection au retour, soit recharger le schema automatiquement.

Decision retenue:
- reinitialiser aussi `selectedTrainDataset` et `selectedTestDataset` au retour au choix de source pour garder un etat simple et fiable.

Preuve attendue:
- aucun bouton "Proceed" ne peut echouer parce que le schema est vide alors qu'un dataset est encore affiche comme selectionne.

#### UXW-A5 - TEST-DATASET-VALIDATION

**Fichier principal** : `apps/api/src/routes/runs.ts`

- si `test_dataset_id` est present, verifier son existence avant `createRun`;
- retourner une erreur de validation explicite sur ce champ.

Preuve attendue:
- aucun run n'est persiste avec un dataset test inexistant.

### Validation

1. revue du diff sur les 5 points;
2. checks cibles si l'environnement les autorise;
3. explicitation de toute verification bloquee.

## 2026-04-08 - TDD corrections detail/auth web restant

### Objet

Corriger les incoherences encore ouvertes sur:
- acces au detail de run sans authentification reelle;
- blocage complet de `/runs` quand `auth/me` tombe transitoirement;
- etat `COMPLETED` sans resultats visibles ni message;
- echec de chargement des datasets masque sur `/runs/create`;
- actions protegees visibles sans session confirmee sur le detail.

### Ordre retenu

1. `DETAIL-AUTH`
2. `AUTH-DEGRADED-NONBLOCKING`
3. `DETAIL-RESULTS-FALLBACK`
4. `CREATE-DATASETS-ERROR`
5. `DETAIL-PROTECTED-ACTIONS`

### Increments

#### TDD-B1 - DETAIL-AUTH

**Fichiers principaux** :
- `apps/api/src/routes/runs.ts`
- `apps/api/src/routes/updates.ts`
- `apps/web/src/app/runs/[id]/page.tsx`

Boucle TDD:
- tests rouges API pour `detail`, `results`, `phases`, `updates` sans session;
- protection backend de ces routes avec `requireAuth`;
- garde web partage sur le detail pour redirection login quand auth = `anonymous`.

Preuve attendue:
- plus aucun ecran detail n'est construit depuis des endpoints publics.

#### TDD-B2 - AUTH-DEGRADED-NONBLOCKING

**Fichiers principaux** :
- `apps/web/src/hooks/useAuth.ts`
- `apps/web/src/app/runs/page.tsx`
- `apps/web/src/app/runs/create/page.tsx`

Boucle TDD:
- tests rouges pour conserver l'utilisateur en cas d'erreur transitoire;
- conserver les donnees deja chargees quand auth = `degraded`;
- afficher un indicateur non bloquant plutot qu'un ecran d'erreur total.

Preuve attendue:
- une panne transitoire de `auth/me` n'interrompt plus la consultation en cours.

#### TDD-B3 - DETAIL-RESULTS-FALLBACK

**Fichier principal** : `apps/web/src/app/runs/[id]/page.tsx`

Boucle TDD:
- tests rouges sur `COMPLETED` + echec `fetchResults`;
- ajout d'un etat `resultsError` distinct;
- affichage d'un message visible + retry.

Preuve attendue:
- un run termine n'apparait plus vide sans explication.

#### TDD-B4 - CREATE-DATASETS-ERROR

**Fichier principal** : `apps/web/src/components/RunForm.tsx`

Boucle TDD:
- tests rouges sur echec `GET /datasets`;
- separation `datasetsLoadError` / `uploadError`;
- affichage de l'erreur sur l'ecran initial de selection.

Preuve attendue:
- l'utilisateur distingue absence de dataset et indisponibilite backend.

#### TDD-B5 - DETAIL-PROTECTED-ACTIONS

**Fichier principal** : `apps/web/src/app/runs/[id]/page.tsx`

Boucle TDD:
- tests rouges sur visibilite de `Kill Run`;
- masquer les actions mutantes tant que la session n'est pas confirmee;
- aligner les affordances sur les droits reels backend.

Preuve attendue:
- aucune action protegee n'est visible dans un etat auth incertain.

### Validation

1. tests rouges puis verts par increment;
2. verification des parcours `/runs`, `/runs/create`, `/runs/[id]`;
3. explicitation de tout blocage d'execution lie a l'environnement.

## 2026-04-09 - Correction exhaustive des incoherences web/API restantes

### Objet

Corriger l'ensemble des anomalies web/API encore ouvertes sur:
- protection incoherente des endpoints detail/results/phases/updates/download/queue;
- absence de canal d'auth technique pour le worker;
- etats auth contradictoires ou degradations bloquantes dans le frontend;
- feedbacks absents ou trompeurs sur `/runs`, `/runs/create`, `/runs/[id]`;
- incoherences de navigation et de mise a jour d'etat apres actions utilisateur.

### Strategie

Ordre retenu:
1. `ACCESS-ALIGN`
2. `AUTH-STATE`
3. `RUN-DETAIL-UX`
4. `RUNS-LIST-UX`
5. `CREATE-RUN-UX`
6. `NAV-FALLBACKS`

Raison:
- verrouiller d'abord les contrats backend/web/worker;
- corriger ensuite les ecrans qui dependent de ces contrats;
- finir par les affordances et retours utilisateurs.

### Increments

#### FIX-C1 - ACCESS-ALIGN

**Fichiers principaux** :
- `apps/api/src/middleware/auth.ts`
- `apps/api/src/routes/runs.ts`
- `apps/api/src/routes/datasets.ts`
- `apps/api/src/routes/updates.ts`
- `apps/api/src/routes/queue.ts`
- `packages/config/src/api.ts`
- `packages/config/src/worker.ts`
- `apps/worker/src/services/*.ts`

- introduire un mecanisme d'auth technique API/worker;
- proteger `detail`, `results`, `phases`, `updates`, `download`, `queue`;
- conserver l'acces session utilisateur pour l'UI et l'acces token technique pour le worker.

Preuve attendue:
- endpoints detail/download/queue non utilisables sans session ou token worker valide;
- worker mis a jour pour transmettre ce token sur tous ses appels.

#### FIX-C2 - AUTH-STATE

**Fichiers principaux** :
- `apps/web/src/hooks/useAuth.ts`
- `apps/web/src/app/runs/page.tsx`
- `apps/web/src/app/runs/create/page.tsx`

- supprimer les etats auth contradictoires au logout;
- rendre l'etat `degraded` non bloquant quand des donnees locales existent;
- aligner le comportement de `/runs` et `/runs/create`.

Preuve attendue:
- logout force `anonymous`;
- panne transitoire `auth/me` ne casse plus la consultation en cours.

#### FIX-C3 - RUN-DETAIL-UX

**Fichiers principaux** :
- `apps/web/src/app/runs/[id]/page.tsx`
- `apps/web/src/components/PhaseBreakdown.tsx`
- `apps/web/src/hooks/useRunUpdates.ts`

- aligner la page detail sur `useAuth()`;
- masquer les actions protegees hors auth confirmee;
- ajouter `resultsError` et `phasesError` visibles;
- clarifier l'etat "temps reel" vs resynchronisation HTTP.

Preuve attendue:
- un run `COMPLETED` sans results affiche un message utile;
- un echec des phases n'efface plus silencieusement le bloc;
- les actions mutantes ne sont visibles qu'en auth confirmee.

#### FIX-C4 - RUNS-LIST-UX

**Fichiers principaux** :
- `apps/web/src/app/runs/page.tsx`
- `apps/web/src/app/runs/runs-list-utils.ts`

- utiliser des setters fonctionnels pour les mutations locales;
- aligner polling, erreur d'ecran et reprise automatique;
- conserver les donnees en etat degrade.

Preuve attendue:
- suppression sans ecrasement d'etat stale;
- la liste reste coherentement consultable pendant les pannes transitoires.

#### FIX-C5 - CREATE-RUN-UX

**Fichiers principaux** :
- `apps/web/src/components/RunForm.tsx`
- `apps/web/src/app/runs/create/page.tsx`
- `apps/api/src/routes/runs.ts`

- separer `datasetsLoadError`, `uploadError`, `existingSchemaError`;
- afficher les erreurs au bon ecran;
- conserver la validation train/test dataset.

Preuve attendue:
- l'utilisateur distingue echec datasets, echec upload, echec schema;
- pas d'etat ambigu "pas de dataset" vs "chargement casse".

#### FIX-C6 - NAV-FALLBACKS

**Fichiers principaux** :
- `apps/web/src/components/PageHeader.tsx`
- `apps/web/src/app/page.tsx`
- ecrans profonds web concernes

- ajouter des `backHref` explicites sur les pages profondes;
- remplacer les redirections full reload par une navigation d'application.

Preuve attendue:
- navigation de retour deterministe depuis les ecrans detail/create;
- `/` redirige sans rechargement plein navigateur.

### Validation

1. relire le diff par parcours utilisateur;
2. executer les checks cibles si l'environnement les autorise;
3. documenter tout point non verifie a cause du blocage `spawn EPERM`.

## Plan d'execution repo-compatible - robustesse statistique ARAMIS (2026-04-16)

### Objectif

Transformer les recommandations statistiques prioritaires en chantier executable dans le depot ARAMIS, sans ambiguite sur:
- l'ordre de livraison;
- les modules a modifier;
- les contrats a casser ou preserv er;
- les preuves minimales avant fermeture.

Perimetre retenu:
1. inference par nested resampling;
2. null-control multi-permutations obligatoire;
3. stabilite multi-graines et artefacts associes;
4. interdiction du langage causal dans les sorties standard.

### Decision d'implementation

Ordre retenu:
1. `STAT-N1` nested resampling et separation stricte search/test;
2. `STAT-N2` null-control empirique obligatoire multi-permutations;
3. `STAT-N3` stabilite multi-graines / multi-resamples + reporting;
4. `STAT-N4` garde de langage non causal sur les artefacts.

Raison:
- `STAT-N1` corrige le vice central d'inference post-selection;
- `STAT-N2` doit se brancher sur la nouvelle couche de confirmation, pas sur l'ancienne logique P1 seule;
- `STAT-N3` doit reutiliser les nouveaux agregats outer/seed pour eviter un second refactor;
- `STAT-N4` est simple mais ne doit pas masquer l'absence de correction statistique.

### Increments

#### STAT-N1 - Nested Resampling

**But** :
- supprimer toute p-value finale calculee sur un candidat selectionne sur le meme bloc de donnees;
- isoler tuning, generation, troncature et confirmation dans des niveaux distincts.

**Fichiers principaux** :
- `aramis/src/app/run.rs`
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/pipeline/grid_search.rs`
- `aramis/src/stats/cv.rs`
- `aramis/src/config/schema.rs`
- `aramis/src/pipeline/target_encode.rs`
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/pipeline/nested_inference.rs` (nouveau module attendu)

**Travail concret** :
- introduire une orchestration `nested_inference` sur le bloc `Exploration+Validation` courant, en conservant `Test` intact;
- definir des folds externes `outer` via les utilitaires CV existants;
- deplacer dans l'inner loop toutes les etapes supervis ees: prefilter, grid search, generation, target encoding fold-aware, troncature, scoring `delta_cv`;
- figer les hyperparametres et la shortlist produits par l'inner loop avant toute evaluation sur `outer_holdout`;
- agreger par candidat les `row_deltas` hors-echantillon des folds externes;
- faire la decision statistique finale uniquement sur ces deltas outer, puis propager les candidats confirmes vers P3.

**Contraintes de conception** :
- ne pas reintroduire de fuite via `fit_target_enc_map`, `stratified_truncate` ou `run_grid_search` sur `outer_holdout`;
- ne pas laisser `phase1_max_candidates` jouer le role de correction multiplicite;
- conserver le determinisme pour une graine donnee.

**Contrats a faire evoluer** :
- `Phase2Result` ne doit plus representer une simple confirmation du bloc Validation, mais la synthese de confirmation outer;
- `phase2_results.csv` et `log/stats_audit.txt` doivent expliciter `outer_folds`, `inner_search`, `out_of_sample_only`;
- `final_report.txt` doit indiquer que la confirmation finale est hors-echantillon.

**Preuve attendue** :
- aucun candidat ne peut obtenir une p-value finale s'il n'a pas ete evalue hors du bloc qui a servi a sa selection;
- grid search, target encoding supervise et troncature target-aware n'utilisent jamais le holdout externe;
- les tests nuls simples chutent fortement par rapport au pipeline actuel.

#### STAT-N2 - Null-Control Multi-Permutations Obligatoire

**But** :
- remplacer le NDR actuel trop faible par une calibration empirique de la machine a faux positifs.

**Fichiers principaux** :
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/nested_inference.rs`
- `aramis/src/config/schema.rs`
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/app/run.rs`

**Travail concret** :
- rendre le controle nul obligatoire en supprimant la possibilite d'execution nominale sans NDR;
- remplacer l'unique permutation par un lot de permutations parametre (`analytics.ndr_permutations`);
- executer la procedure nulle sur la meme logique de shortlist/confirmation que la procedure nominale, au moins sur la couche de confirmation outer;
- stocker la distribution empirique des confirmations nulles: moyenne, p95, max, taux de runs avec au moins un candidat confirme;
- echouer explicitement en mode strict si la machine confirme trop souvent sous permutation.

**Contrats a faire evoluer** :
- `analytics_ndr_check` devient implicite/obligatoire;
- nouveaux champs de config: `analytics_ndr_permutations`, `analytics_ndr_fail_rate_max`, `analytics_ndr_warn_rate_max`;
- `stats_audit.txt` et `final_report.txt` doivent exposer les stats nulles empiriques.

**Preuve attendue** :
- sur dataset nul ou cible permutee repetee, ARAMIS confirme quasi-zero candidat;
- deux runs meme seed produisent la meme distribution nulle;
- une seule permutation ne suffit plus a passer en mode nominal.

#### STAT-N3 - Stabilite Multi-Graines et Reporting

**But** :
- cesser d'exposer des candidats comme fiables sans mesure de sensibilite aux partitions et aux perturbations.

**Fichiers principaux** :
- `aramis/src/config/schema.rs`
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/nested_inference.rs`
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/contract/artefacts.rs` (si nouvel artefact requis)

**Travail concret** :
- relever la valeur par defaut de `repro_n_cv_seeds`;
- ajouter des agregats de stabilite par candidat: `selection_frequency`, `outer_presence_rate`, `delta_cv_mean`, `delta_cv_std`, `p_value_dispersion` ou equivalent;
- brancher ces agregats sur les decisions finales avec seuil explicite minimal;
- exposer ces informations dans les sorties standard, sans casser inutilement les artefacts existants;
- si besoin, ajouter un artefact dedie du type `stability_audit.txt`.

**Contrats a faire evoluer** :
- `feature_audit.txt` doit distinguer score ponctuel et stabilite;
- `phase2_results.csv` ou `stats_audit.txt` doit contenir les agregats de stabilite finaux;
- `final_report.txt` doit expliciter le nombre de graines et le niveau de stabilite.

**Preuve attendue** :
- un signal fort reste retenu sur plusieurs graines;
- un signal nul ou fragile n'atteint pas le seuil de stabilite;
- les artefacts montrent l'instabilite au lieu de la masquer.

#### STAT-N4 - Interdiction du Langage Causal

**But** :
- empecher toute formulation causale dans les rapports standard d'ARAMIS.

**Fichiers principaux** :
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/app/run.rs`
- `aramis/src/io/audit_log.rs` si messages user-facing concernes
- `aramis/src/contract/artefacts.rs` uniquement si un artefact de conformite textuelle est ajoute

**Travail concret** :
- centraliser le vocabulaire des artefacts user-facing;
- bannir les termes causaux interdits (`cause`, `effet`, `impact`, `driver`, `explains`, etc.);
- remplacer par un lexique correlatif (`association`, `correlation`, `candidate`, `out-of-sample`, `stability`);
- ajouter un validateur lexical sur les artefacts produits.

**Preuve attendue** :
- aucun artefact standard n'emploie un vocabulaire causal;
- la tentative d'introduire un terme banni fait echouer un test unitaire cible.

### Strategie de livraison

1. poser d'abord les tests rouges et les nouveaux contrats de config pour `STAT-N1`;
2. livrer la couche `nested_inference` sans supprimer immediatement tous les helpers actuels si un mode transitoire est necessaire;
3. rebrancher ensuite le NDR sur cette nouvelle couche pour `STAT-N2`;
4. ajouter les agregats de stabilite et les artefacts dans `STAT-N3`;
5. finir par la police lexicale `STAT-N4` une fois les rapports stabilises.

### Validation attendue

Pour chaque increment:
1. tests unitaires cibles des nouveaux contrats;
2. `cargo fmt --check`;
3. `rtk cargo clippy -- -D warnings 2>&1`;
4. `rtk cargo test --lib 2>&1`;
5. `rtk cargo test 2>&1` si orchestration ou artefacts modifies;
6. `powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1`;
7. `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1`.

### Risques et garde-fous

- risque principal: patcher `phase2.rs` sans isoler l'inner/outer loop laisserait intacte l'invalidite statistique;
- risque secondaire: exploser le temps de calcul sans budget explicite pour les permutations et multi-graines;
- garde-fou: faire apparaitre des limites de compute explicites dans la config effective et dans les artefacts.

## 2026-04-17 - Audit coherence ML/stat code-only ARAMIS

### Objet

Realiser un audit technique strictement fonde sur le code source ARAMIS, sans utiliser la specification ni aucun artefact externe, afin de:
- cartographier les dependances entre composants ML/statistiques implementes;
- identifier leurs prerequis implicites et leurs sorties exploitees en aval;
- relever uniquement les incoherences reelles qui peuvent nuire a la fiabilite, la robustesse ou la coherence algorithmique.

### Methode

1. Inventorier les points d'entree et modules executes dans `aramis/src/`.
2. Reconstituer les flux de donnees et contrats implicites entre `app/`, `pipeline/`, `stats/`, `models/`, `data/`, `contract/` et `io/`.
3. Verifier la coherence interne, inter-composants et algorithmique sur les chemins reels.
4. Formaliser uniquement les findings soutenus par des references de code precises.

### Livrables

- cartographie des dependances code-only;
- findings avec localisation, nature, impact et recommandation;
- mention explicite des zones inspectees sans incoherence materielle retenue.

## 2026-04-17 - Plan TDD corrections coherence ML/stat ARAMIS

### Objet

Corriger en TDD quatre anomalies materielles detectees dans le pipeline ML/stat ARAMIS:
- fuite supervisee en P1 via target encoding global;
- contrat d'imputation incoherent entre folds et phases;
- agregation outer biaisee dans `nested_inference`;
- derive du contrat TF-IDF dans la branche nested.

### Strategie

Ordre retenu:
1. retirer d'abord la fuite supervisee la plus directe en P1;
2. realigner ensuite le contrat TF-IDF nested pour eviter un espace de features divergent pendant les corrections suivantes;
3. unifier l'imputation fit/apply entre selection, confirmation, Df et submission;
4. corriger enfin l'agregation outer une fois les representations stabilisees.

### Increments

#### TDD-CM1 - Target encoding P1 strictement fold-aware

**But** :
- supprimer tout target encoding global materialise avant P1;
- garantir que les lignes holdout de CV P1 ne voient jamais une statistique calculee avec leur propre cible.

**Fichiers principaux** :
- `aramis/src/app/run.rs`
- `aramis/src/pipeline/target_encode.rs`
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/nested_inference.rs`

**Tests rouges** :
- `phase1_global_target_encoding_is_not_applied_before_cv`
- `phase1_target_encoded_fold_values_depend_only_on_train_fold`
- `nested_fold_phase0_does_not_require_global_target_encode_maps_for_p1`

**Implementation minimale** :
- retirer `execute_target_encode()` du chemin nominal avant P1;
- conserver les colonnes categorielle brutes comme source de verite pour les chemins supervises;
- faire produire en P1 les colonnes target-encoded uniquement via `fit_target_enc_map` / `apply_target_enc_map` sur train/test de fold;
- ne pas permettre a P2/P3 de dependre d'un target encoding global pre-materialise pour les chemins d'evaluation.

**Refactor local** :
- centraliser le branchement "candidate necessite target encoding fold-aware" dans un helper unique;
- reduire les acces indirects a `phase0.target_encode_maps` aux seuls usages predictifs legitimement finaux.

#### TDD-CM2 - Contrat TF-IDF nested aligne sur la config

**But** :
- faire en sorte que le mode nested/trustworthy utilise le meme budget TF-IDF que le pipeline nominal.

**Fichiers principaux** :
- `aramis/src/pipeline/nested_inference.rs`
- `aramis/src/pipeline/phase0.rs`

**Tests rouges** :
- `nested_refit_tfidf_uses_configured_max_features`
- `nested_refit_tfidf_preserves_nominal_feature_budget`

**Implementation minimale** :
- passer `config.data_tfidf_max_features` a `refit_local_tfidf`;
- remplacer `TfidfVectorizer::new(corpus.len().max(1))` par le max de features configure;
- garantir que les noms et tailles des colonnes TF-IDF restent compatibles avec les consommateurs aval.

**Refactor local** :
- eviter toute logique de budget TF-IDF dupliquee entre `phase0` et `nested_inference`.

#### TDD-CM3 - Imputation fit/apply coherente entre folds et phases

**But** :
- imposer partout un contrat unique: fit sur train pertinent, apply sur eval/submission avec les memes medianes;
- supprimer les recalculs locaux de medianes qui changent la representation entre phases.

**Fichiers principaux** :
- `aramis/src/pipeline/feature_matrix.rs`
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/pipeline/phase4.rs`

**Tests rouges** :
- `phase1_fold_imputation_uses_train_fold_only`
- `phase2_validation_reuses_exploration_medians`
- `phase3_df_final_matrix_reuses_fitted_imputer_contract`
- `phase4_submission_reuses_df_imputer`

**Implementation minimale** :
- brancher P1 sur un fit/apply par fold au lieu d'une imputation globale avant decoupage;
- brancher P2 sur un imputer fitte sur `Exploration` applique a `Validation`;
- brancher P3 sur un fit/apply par fold pour l'evaluation puis un imputer final pour `Df`;
- brancher P4 sur l'imputer final de `Df` pour la submission;
- supprimer les appels residuels a `impute_nan_median()` la ou ils cassent ce contrat.

**Refactor local** :
- faire de `feature_matrix.rs` le point d'entree unique de construction des matrices numeriques;
- stocker explicitement l'imputer final utile a P4 si necessaire.

#### TDD-CM4 - Agregation outer exhaustive dans nested_inference

**But** :
- calculer les stats outer sur la grille complete des folds outer, pas seulement sur les folds deja confirmes.

**Fichiers principaux** :
- `aramis/src/pipeline/nested_inference.rs`
- `aramis/src/pipeline/phase2.rs` si un type partage doit evoluer

**Tests rouges** :
- `nested_outer_presence_rate_counts_unconfirmed_folds`
- `nested_outer_stats_use_full_fold_grid_per_candidate`
- `nested_phase2_results_report_total_outer_coverage`

**Implementation minimale** :
- enregistrer une observation outer par fold et par candidat shortlistable/evalue;
- distinguer explicitement `not_shortlisted`, `evaluated_rejected`, `evaluated_passed`;
- calculer `outer_presence_rate`, `outer_positive_rate`, dispersion, CI et tests sur cette grille complete;
- mettre a jour `phase2_results.csv` et `stats_audit.txt` pour exposer la couverture outer reelle.

**Refactor local** :
- separer le type d'agregation outer du type final `Phase2Row`;
- centraliser le calcul des stats outer dans un helper qui ne depend plus d'une liste deja filtree.

### Ordre d'execution

`TDD-CM1 -> TDD-CM2 -> TDD-CM3 -> TDD-CM4`

### Validation

Par increment:
1. tests rouges puis verts cibles;
2. `cargo fmt --check`;
3. `rtk cargo clippy -- -D warnings 2>&1`;
4. `rtk cargo test --lib 2>&1`.

Apres integration complete:
1. `rtk cargo test 2>&1`;
2. `powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1`;
3. `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1`.

### Garde-fous

- ne pas reintroduire de target encoding global sous une autre forme dans P1;
- ne pas corriger l'imputation en laissant des chemins paralleles encore actifs;
- ne pas faire porter a `outer_presence_rate` une ambiguite entre "non shortlist e" et "observe negatif";
- maintenir le determinisme des artefacts et des tie-breaks existants.

## 2026-04-21 - Lancement local ARAMIS Web

### Objet

Executer la procedure de lancement ARAMIS Web depuis zero sur le workspace courant et verifier si la pile `apps/api`, `apps/web`, `apps/worker` demarre effectivement avec la configuration locale.

### Methode

1. Verifier les prerequis locaux utiles (`node`, `pnpm`, `psql`) ainsi que les scripts declares dans les packages web.
2. Verifier ou corriger la configuration `.env.local`, puis installer les dependances si necessaire.
3. Verifier la disponibilite PostgreSQL, lancer la pile de dev, puis controler les endpoints de sante et la redirection web.
4. Consigner les blocages materiels ou l'evidence de lancement reussi.

### Validation

1. versions prerequises relevees;
2. `.env.local` coherent avec la procedure;
3. dependances presentes;
4. `pnpm dev` lance sans echec bloquant;
5. `http://localhost:3001/health` repond;
6. `http://localhost:3000` repond et redirige vers `/login`.

### Garde-fous

- garder `ARAMIS_BINARY_PATH` vide pour rester en mode mock;
- ne pas modifier le code applicatif tant qu'un blocage de lancement n'exige pas un correctif cible;
- distinguer clairement les blocages environnementaux des blocages applicatifs.

## 2026-04-22 - Audit coherence ML/stat code-only ARAMIS

### Objet

Realiser un audit technique strictement ancre dans le code source ARAMIS, sans utiliser la specification, la documentation ou tout autre artefact externe, afin de:
- cartographier les dependances reelles entre composants ML/statistiques;
- identifier pour chaque composant ses prerequis implicites et ses sorties exploitees en aval;
- relever uniquement les incoherences materielles qui peuvent nuire a la fiabilite, la robustesse ou la coherence algorithmique.

### Methode

1. Reconstituer les points d'entree executes (`main`, `app/run`, `phase0..phase4`, chemins nested) et les principaux types de passage.
2. Cartographier les dependances de donnees entre `data`, `features`, `pipeline`, `stats`, `models`, `contract` et `io`.
3. Verifier la coherence interne, inter-composants et algorithmique sur les chemins reels uniquement.
4. Formaliser seulement les findings soutenus par des references de code precises et un impact concret.

### Livrables

- cartographie code-only des dependances et prerequis implicites;
- findings materiels avec localisation, nature, impact et recommandation;
- mention explicite des zones inspectees sans incoherence materielle retenue.

## 2026-04-22 - Verification contradictoire des findings d'audit

### Objet

Reverifier contradictoirement les findings de l'audit code-only partage juste avant, afin de determiner pour chacun:
- s'il est effectivement etabli par le code;
- s'il y a une nuance qui reduit ou change le diagnostic;
- ou si le finding initial doit etre retire / corrige.

### Methode

1. Rejouer chaque finding a partir des chemins de code reels, sans reutiliser l'argumentaire precedent comme hypothese.
2. Verifier les usages amont/aval et les tests existants pour voir si un garde-fou invalide ou limite le probleme.
3. Rendre un verdict par finding: confirme, partiellement confirme, ou retire, avec justification precise.

### Livrables

- verdict par finding avec references de code;
- corrections explicites si l'audit precedent contenait une erreur;
- distinction claire entre certitude, nuance et point non prouve.

## 2026-04-22 - Plan TDD corrections findings audit ML/stat

### Objet

Corriger en TDD les trois incoherences materielles confirmees par l'audit code-only:
- Phase 1 peut re-lier `y` a une feature numerique exclue par le prefilter au lieu de la vraie cible;
- le mode `trustworthy` / `nested` agrege les folds externes sur une grille sparse, ce qui biaise les stats finales quand un candidat n'est pas shortlist e dans certains folds;
- la chaine TF-IDF de Phase 4 est incoherente avec le schema appris, ce qui peut faire exiger a tort des colonnes derivees dans la soumission et empecher la reconstruction des colonnes texte.

### Decision d'implementation

Ordre retenu:
1. `TDD-F1` - verrouiller la resolution de la cible a partir de la colonne cible explicite;
2. `TDD-F2` - realigner le contrat TF-IDF train/submission en Phase 4;
3. `TDD-F3` - corriger l'agregation nested sur la grille complete des folds externes;
4. `TDD-F4` - regression integration et gates finaux.

Rationale:
- `TDD-F1` retire d'abord le risque le plus grave: corruption silencieuse de `y` en Phase 1;
- `TDD-F2` est isole sur le chemin submission et stabilise le contrat de schema avant tout durcissement statistique plus large;
- `TDD-F3` change le sens des stats `nested_outer`; il vaut mieux l'aborder une fois les contrats de base deja fiabilises;
- `TDD-F4` ferme le chantier avec une preuve d'integration et les checks obligatoires.

### Strategie TDD

Pour chaque increment:
1. ecrire le plus petit test rouge qui expose exactement l'incoherence;
2. faire la correction minimale qui le rend vert;
3. refactorer localement pour supprimer la duplication et figer le contrat;
4. executer les tests cibles avant de passer a l'increment suivant.

### Increments

#### TDD-F1 - Resolution explicite de la colonne cible

**But** :
- faire en sorte que la cible soit toujours resolue depuis `config.data_target_col`, jamais par deduction a partir des features restantes;
- supprimer le couplage implicite entre prefilter / subsampling et le choix de la colonne `y`.

**Fichiers principaux** :
- `aramis/src/pipeline/phase0.rs`
- `aramis/src/pipeline/phase1.rs`
- `aramis/src/pipeline/phase2.rs`
- `aramis/src/pipeline/phase3.rs`
- `aramis/src/pipeline/feature_matrix.rs`

**Tests rouges** :
- `phase1_prefilter_does_not_rebind_target_to_dropped_numeric_feature`
- `phase1_subsample_uses_explicit_target_column_even_when_prefilter_drops_earlier_numeric`
- `shared_target_header_resolution_matches_configured_target_across_pipeline_helpers`

**Implementation minimale** :
- introduire un helper partage du type `resolve_target_header_idx(config, phase0)` qui resout uniquement la cible configuree via le header sanitize;
- remplacer les helpers heuristiques `find_target_header_idx` dans `phase1`, `phase2`, `phase3` et `feature_matrix`;
- faire utiliser ce helper par les chemins sensibles de `phase1`:
  - subsampling stratifie,
  - construction de `y`,
  - construction des artefacts `target_mean` post-screening.

**Refactor local** :
- supprimer les duplications de logique de resolution de cible;
- centraliser l'erreur "target column not found" pour eviter des variantes divergentes.

**Preuve attendue** :
- le choix de `y` ne change plus quand `prefilter_kept` retire ou reordonne les features;
- les chemins `Phase1 + prefilter`, `Phase1 + subsampling` et les helpers aval utilisent tous le meme index cible.

#### TDD-F2 - Contrat TF-IDF coherent entre train et submission

**But** :
- faire reconstruire en Phase 4 exactement les colonnes TF-IDF apprises au train;
- ne plus demander a la soumission des colonnes derivees qui n'appartiennent pas au CSV brut.

**Fichiers principaux** :
- `aramis/src/app/run.rs`
- `aramis/src/pipeline/phase4.rs`
- `aramis/src/features/tfidf.rs` si un helper de schema devient utile

**Tests rouges** :
- `submission_validation_ignores_trained_tfidf_derived_columns_named_col_tfidf_token`
- `phase4_rebuilds_tfidf_from_source_text_columns_even_when_column_types_no_longer_mark_text`
- `phase4_submission_uses_trained_tfidf_width_not_configured_max_features`

**Implementation minimale** :
- introduire une source de verite explicite pour les colonnes texte TF-IDF appliquees, basee sur `phase0.tfidf_vocabs` plutot que sur `column_types`;
- faire ignorer par `validate_submission_features` les colonnes derivees TF-IDF via un ensemble explicite de noms derives, pas via `starts_with("tfidf_")`;
- en Phase 4, reconstruire les colonnes TF-IDF avec:
  - la colonne texte source,
  - le `vectorizer` appris,
  - la largeur reelle du train (`vectorizer.vocabulary.len()`), dans le meme ordre que le train;
- ne pas reintroduire les placeholders lies a `data_tfidf_max_features` si le train n'a pas materialise ces colonnes.

**Refactor local** :
- extraire un helper du type `trained_tfidf_feature_names(col_name, vectorizer)` ou `collect_tfidf_training_schema(phase0)`;
- faire converger le naming et le comptage des colonnes TF-IDF entre `execute_tfidf` et `run_phase4`.

**Preuve attendue** :
- une soumission avec colonne texte source mais sans colonnes `*_tfidf_*` passe la validation;
- le nombre, l'ordre et les noms des colonnes TF-IDF de soumission matchent ceux materialises au train.

#### TDD-F3 - Agregation nested sur la grille complete des folds externes

**But** :
- faire porter les stats `nested_outer` sur la grille complete des folds externes, y compris quand un candidat n'est pas shortlist e dans un fold local;
- rendre `outer_presence_rate`, `outer_positive_rate`, les IC et le test final coherents avec cette grille complete.

**Fichiers principaux** :
- `aramis/src/pipeline/nested_inference.rs`
- `aramis/src/pipeline/phase2.rs` si un type partage doit evoluer
- `aramis/src/app/run.rs` seulement si les artefacts de synthese ont besoin d'un raccord

**Tests rouges** :
- `nested_outer_grid_records_not_shortlisted_folds_for_full_phase1_candidates`
- `nested_outer_presence_and_positive_rates_use_total_outer_fold_count`
- `nested_outer_stats_and_ci_use_full_fold_delta_grid_with_zero_for_unobserved_folds`
- `nested_phase2_stats_report_observed_and_total_outer_coverage`

**Implementation minimale** :
- remplacer l'agregat sparse `deltas: Vec<f64>` par une grille explicite par fold externe, par exemple:
  - `NotShortlisted`
  - `EvaluatedRejected { delta_metric }`
  - `EvaluatedPassed { delta_metric }`
- initialiser cette grille pour l'univers des candidats `full_phase1.retained` avant de boucler sur les folds externes;
- marquer chaque fold non observe comme `NotShortlisted` plutot que l'omettre;
- calculer les stats finales sur une representation complete:
  - `outer_n_observed`
  - `outer_n_total`
  - `outer_presence_rate = observed / total`
  - `outer_positive_rate = positive / total`
  - vecteur de test / bootstrap de longueur `outer_n_total`, avec `delta = 0.0` pour `NotShortlisted` afin de penaliser conservativement l'absence de shortlist local;
- exposer `outer_n_observed` et `outer_n_total` dans `stats_audit.txt` et garder les decisions alignees sur ces stats completes.

**Refactor local** :
- separer la collecte d'observations fold-par-fold de l'agregation statistique finale;
- centraliser le mapping `status -> delta_for_stats`.

**Preuve attendue** :
- un candidat absent de certains folds ne peut plus apparaitre avec une couverture outer artificiellement favorable;
- les p-values, IC et taux de presence/positivite refletent la grille externe complete.

#### TDD-F4 - Regression d'integration et gates finaux

**But** :
- verifier que les trois corrections coexistent sans casser les contrats existants;
- cloturer le chantier avec les checks obligatoires du depot.

**Fichiers principaux** :
- tests dans `phase1.rs`, `phase4.rs`, `nested_inference.rs`
- potentiellement `aramis/src/app/run.rs` pour une regression trusted mode si necessaire

**Tests rouges / integration** :
- `trustworthy_mode_end_to_end_reports_full_outer_coverage`
- `phase1_prefilter_then_phase4_text_submission_runs_without_schema_mismatch`

**Implementation minimale** :
- pas de nouvelle logique fonctionnelle en dehors du raccord des increments precedents;
- ajouter uniquement les assertions d'integration utiles si les tests unitaires laissent un angle mort.

**Refactor local** :
- nettoyer les helpers de test dupliques si les increments precedents en ont cree de nouveaux.

**Preuve attendue** :
- un run `trustworthy_mode` produit des stats `outer` coherentes avec la grille complete;
- un pipeline avec texte + TF-IDF + Phase 4 soumission ne demande plus de colonnes derivees dans le CSV brut;
- Phase 1 reste stable sous prefilter et subsampling.

### Ordre d'execution detaille

`TDD-F1 -> TDD-F2 -> TDD-F3 -> TDD-F4`

### Validation

Par increment:
1. tests rouges cibles;
2. correction minimale;
3. re-run des tests cibles;
4. `cargo fmt --check`;
5. `rtk cargo clippy -- -D warnings 2>&1`;
6. `rtk cargo test --lib 2>&1`.

Apres integration complete:
1. `rtk cargo test 2>&1`;
2. `powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1`;
3. `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1`.

### Garde-fous

- ne pas corriger `TDD-F1` en laissant survivre une seconde heuristique de resolution de cible ailleurs dans le pipeline;
- ne pas corriger `TDD-F2` avec des regexp de noms fragiles sans source de verite explicite du schema derive;
- ne pas corriger `TDD-F3` en continuant a faire les tests statistiques sur une liste sparse de deltas seulement observes;
- conserver l'ordre deterministe des colonnes, des artefacts et des tie-breaks existants;
- ne pas introduire de refactor annexe hors de ces trois contrats.

## 2026-04-22 - Correction des erreurs clippy preexistantes

### Objet

Lever les 4 erreurs `clippy -D warnings` encore presentes apres les corrections TDD:
- 2 types trop complexes dans `stats/cv.rs`;
- 1 utilisation manuelle de `.is_multiple_of()` dans `stats/metrics.rs`;
- 1 initialisation tardive inutile dans `pipeline/phase0.rs`.

### Methode

1. Lire exactement les lignes signalees par `clippy` et identifier le correctif minimal.
2. Corriger localement sans changer le comportement fonctionnel.
3. Relancer `cargo fmt --check` puis `rtk cargo clippy -- -D warnings 2>&1` sur cible isolee.

### Livrables

- correctifs minimaux et localises;
- `clippy` propre sur le perimetre verifie, ou liste residuelle explicite si un nouveau point apparait.

## 2026-04-22 - Reparation des gates et isolation des tests lents

### Objet

Resoudre les deux blocages restants de validation globale:
- le gate `validate-config` pointe vers `tests\fixtures\ref_config.toml`, absent du depot;
- `cargo test` complet depasse une heure sans evidence claire sur le sous-ensemble bloquant.

### Methode

1. Inspecter `validate_config.ps1`, `gate_v1.ps1` et les configs presentes pour choisir soit un chemin existant fiable, soit une fixture minimale a ajouter.
2. Corriger le gate de la maniere la plus locale possible et prouver `validate-config`.
3. Inventorier la suite de tests puis executer des blocs par prefixe/module sur cible isolee pour identifier les groupes lents ou bloquants.
4. Documenter ce qui est verifie, ce qui reste trop long, et la cause la plus probable.

### Livrables

- gate `validate-config` corrige ou rendu explicitement autoportant;
- evidence d'execution du chemin `validate-config`;
- cartographie des blocs de tests rapides vs lents/bloquants.

## 2026-04-22 - Audit UX/Ergonomie exhaustif ARAMIS web + couverture backend/frontend

### Objet

Realiser un audit UX/ergonomie exhaustif, direct et strictement ancre dans le code de l'application web ARAMIS, en couvrant:
- la fiabilite et l'ergonomie du frontend;
- la coherence des parcours, de la navigation et de la hierarchie d'information;
- la robustesse percue, l'accessibilite et la credibilite produit;
- la couverture bidirectionnelle exhaustive entre les capacites backend reelles et ce que le frontend expose.

### Methode

1. Cartographier l'architecture reelle du repo pour les surfaces web, API, workers, types partages et flux de donnees.
2. Inspecter prioritairement les pages et composants UX critiques listes par le user, puis remonter vers hooks, clients, schemas, DTO, routes et services relies.
3. Etablir un mapping backend -> frontend et frontend -> backend pour les options, statuts, resultats, filtres, artefacts, actions et deep-dives.
4. Formaliser les constats par axe avec references de code precises, impact utilisateur, cause probable et recommandations actionnables.

### Livrables

- audit structure par 7 axes UX;
- matrice de couverture backend/frontend;
- matrice de priorite;
- top 5 actions immediates;
- roadmap de correction.

## 2026-04-23 - Sprint 1 UX quick wins ARAMIS web

### Objet

Executer un sprint 1 de corrections UX a faible risque et fort effet de levier sur quatre points:
- corriger les endpoints `run detail` dans toutes les pages deep-dive;
- supprimer les liens morts et transformer les non-liens visibles en etats explicitement inactifs;
- marquer `Monitoring`, certaines courbes deep-dive et l'animation de lancement comme `demo/simulated`;
- aligner les metriques UI avec les capacites reelles du backend et le sens `LOWER_IS_BETTER`.

### Decision d'implementation

Ordre retenu:
1. `UX-S1-A` - corriger le contrat de fetch des pages deep-dive;
2. `UX-S1-B` - retirer les fausses affordances de navigation;
3. `UX-S1-C` - signaler clairement les surfaces simulees ou decoratives;
4. `UX-S1-D` - aligner le catalogue de metriques et le tri par score.

Rationale:
- `UX-S1-A` retire d'abord un risque fonctionnel direct sur les pages analytiques;
- `UX-S1-B` corrige ensuite les culs-de-sac les plus visibles, qui abiment la confiance des la premiere navigation;
- `UX-S1-C` rend l'interface honnete sur ce qui est reel vs decoratif;
- `UX-S1-D` retire enfin des erreurs de semantique produit sur les scores et les metriques.

### Increments

#### UX-S1-A - Endpoints deep-dive cohérents

**But** :
- faire pointer toutes les pages deep-dive run vers la vraie route detail backend;
- supprimer le melange actuel entre `/runs/detail/:id` et `/runs/:id`.

**Fichiers principaux** :
- `apps/web/src/app/runs/[id]/accuracy/page.tsx`
- `apps/web/src/app/runs/[id]/analytics/page.tsx`
- `apps/web/src/app/runs/[id]/champion/page.tsx`
- `apps/web/src/app/runs/[id]/config/page.tsx`
- `apps/web/src/app/runs/[id]/features/page.tsx`
- `apps/web/src/app/runs/[id]/models/page.tsx`
- `apps/web/src/app/runs/[id]/performance/page.tsx`
- `apps/web/src/app/runs/[id]/preprocessing/page.tsx`
- sous-pages `features/[featureId]`, `features/engineering`, `features/matrix`, `models/[modelId]`, `preprocessing/pipeline`

**Travail concret** :
- remplacer partout `api.get(\`/runs/${runId}\`)` par `api.get(\`/runs/detail/${runId}\`)`;
- verifier que le mapping `mapRun()` recoit le meme shape partout;
- verifier que les ecrans detail dataset ne sont pas impactes.

**Preuve attendue** :
- aucune page deep-dive n'utilise plus `/runs/:id` pour le detail run;
- les fetch run/result restent symetriques dans toutes les pages analytiques.

**Type** : logique fonctionnelle  
**Effort** : S  
**Priorite** : P0

#### UX-S1-B - Navigation honnête et sans liens morts

**But** :
- supprimer les liens morts, culs-de-sac et faux items de navigation;
- rendre explicites les elements visibles mais indisponibles.

**Fichiers principaux** :
- `apps/web/src/components/Sidebar.tsx`
- `apps/web/src/app/page.tsx`
- `apps/web/src/app/login/page.tsx`
- `apps/web/src/app/datasets/page.tsx`

**Travail concret** :
- remplacer `href="#"` du footer sidebar par soit de vraies destinations, soit des elements non interactifs labels `Unavailable`;
- convertir les spans/labels marketing du header/footer landing en liens reels ou en texte inactif visuellement distinct;
- corriger le cas `/datasets`:
  - soit clic carte/ligne -> detail dataset;
  - soit garder la selection uniquement si une action bulk suit immediatement;
- corriger l'allowlist `sanitizeRedirect()` pour inclure `/settings` si la route reste protegee.

**Preuve attendue** :
- aucun `href="#"` ne subsiste dans les surfaces visibles;
- plus aucun texte de navigation majeur ne ressemble a un lien sans effet;
- la page dataset detail devient atteignable depuis `/datasets`.

**Type** : mix `zero-risk` + `logique fonctionnelle`  
**Effort** : S  
**Priorite** : P0

#### UX-S1-C - Signalisation explicite du simulé / décoratif

**But** :
- faire cesser toute ambiguite entre donnees reelles, proxies, estimations et visuels decoratifs.

**Fichiers principaux** :
- `apps/web/src/app/monitoring/page.tsx`
- `apps/web/src/app/runs/create/page.tsx`
- `apps/web/src/app/runs/[id]/accuracy/page.tsx`
- `apps/web/src/app/runs/[id]/analytics/page.tsx`
- `apps/web/src/app/runs/[id]/champion/page.tsx`
- `apps/web/src/app/runs/[id]/performance/page.tsx`
- `apps/web/src/app/runs/[id]/preprocessing/page.tsx`
- `apps/web/src/app/runs/[id]/features/[featureId]/page.tsx`

**Travail concret** :
- ajouter un badge persistant `Simulated demo data` sur `Monitoring`;
- remplacer le label `Live` par une formulation exacte si aucune source backend n'existe;
- ajouter des disclaimers locaux sur:
  - courbes ROC/PR decoratives,
  - confusion matrices estimees,
  - histogrammes/KDE decoratifs,
  - SHAP views non alimentees par du SHAP backend,
  - animation de lancement non branchee sur des phases reelles;
- si un bloc est trop trompeur meme avec disclaimer, le masquer pour le sprint 1.

**Preuve attendue** :
- tout bloc decoratif ou simule est marque explicitement `demo`, `estimated`, `decorative` ou `proxy`;
- aucune page ne presente de monitoring simule comme du temps reel authentique.

**Type** : zero-risk  
**Effort** : S  
**Priorite** : P0

#### UX-S1-D - Catalogue de metriques et score ordering coherents

**But** :
- faire correspondre les metriques proposees en UI a celles supportees par ARAMIS;
- corriger les tris et calculs UI qui supposent a tort que `higher is better`.

**Fichiers principaux** :
- `apps/web/src/components/run-form-utils.ts`
- `apps/web/src/lib/modelName.ts`
- `apps/web/src/app/runs/runs-list-utils.ts`
- `apps/web/src/app/runs/page.tsx`

**Travail concret** :
- retirer `mape` du frontend;
- ajouter `smape` et `rmsle` si elles restent supportees dans ARAMIS et si le wording est acceptable;
- aligner `LOWER_IS_BETTER` avec le moteur (`rmse`, `mae`, `smape`, `rmsle` si exposee);
- faire porter a `sortRuns()` la connaissance de la metrique au lieu de trier aveuglement par ordre decroissant;
- si `/runs` melange des metriques incomparables, soit desactiver le tri score global, soit l'annoter clairement.

**Preuve attendue** :
- aucune metrique invalide n'est selectable dans le wizard;
- le tri score de `/runs` n'inverse plus les runs regression a metrique minimisable;
- la semantique `lower/higher is better` est centralisee et reutilisable.

**Type** : logique fonctionnelle  
**Effort** : S  
**Priorite** : P0

### Validation

1. verifier les diffs de navigation et les routes ciblees;
2. executer les tests/frontend existants si disponibles sur les zones touchees;
3. verifier `cargo fmt --check` / `cargo test` uniquement si des flux backend lies sont modifies;
4. verifier manuellement les parcours:
   - landing -> login -> runs
   - runs -> run detail -> deep-dives
   - datasets -> dataset detail
   - create run wizard -> launch
   - monitoring

### Garde-fous

- ne pas ajouter de nouveaux ecrans ou flows dans ce sprint;
- ne pas laisser un badge `demo` ambigu: il doit etre visible sans scroll ni hover;
- ne pas corriger les deep-dives en reintroduisant des aliases backend ambigus;
- ne pas exposer `smape/rmsle` sans verifier aussi les labels, tooltips et le tri.

## 2026-04-23 - Sprint 2 UX ameliorations intermediaires ARAMIS web

### Objet

Executer un sprint 2 centre sur quatre ecarts de credibilite / couverture backend-frontend qui restent materiels apres le sprint 1:
- decider du sort de la step `Advanced Parameters` et supprimer toute option decorative restante;
- rendre atteignables et coherentes les navigations vers `/datasets/[id]`, `/config`, `/accuracy`, `/analytics`, `/champion`;
- unifier la politique d'upload CSV et la semantique `sample dataset`;
- corriger la derivation worker/UI de `phase2_confirmed_count` et `holdout_score`.

### Decision d'implementation

Ordre retenu:
1. `UX-S2-A` - arbitrer puis corriger la step avancee;
2. `UX-S2-B` - reparer la navigation orpheline vers les vues existantes;
3. `UX-S2-C` - unifier upload/sample dataset;
4. `UX-S2-D` - corriger les derivees de resultats worker/UI.

Rationale:
- `UX-S2-A` retire d'abord la dette la plus trompeuse sur le create-flow coeur produit;
- `UX-S2-B` rend ensuite visibles les ecrans deja branches sans toucher au modele de donnees;
- `UX-S2-C` ferme les incoherences de saisie avant de traiter les resultats;
- `UX-S2-D` corrige enfin les compteurs/scores affiches une fois le parcours creation-navigation stabilise.

### Recommandation de fond

Pour `Advanced Parameters`, la recommandation retenue est:
- **ne pas** essayer de mapper les controles actuels (`trainingEpochs`, `batchSize`, `earlyStopping`, `hardware`, `workerThreads`, `priority`) car ils n'ont pas d'equivalent backend defendable;
- **soit** supprimer la step et revenir a un wizard 3 etapes;
- **soit** conserver la step mais en la refondant completement autour des vrais parametres backend deja valides (`seed`, `n_folds`, `time_budget_minutes`, eventuellement `enable_target_encoding`, `enable_residual_stacking`, `enable_pseudo_labeling`, `max_models_per_family`) si et seulement si le worker les propage effectivement.

Recommendation sprint 2:
- prendre une decision rapide en debut de sprint;
- si le delai est serre, preferer la suppression temporaire;
- si on garde la step, la renommer en `Execution Parameters` et la rebuilder sur un contrat backend reel, pas sur les controles actuels.

### Increments

#### UX-S2-A - Sort de la step Advanced Parameters

**But** :
- eliminer la step decorative actuelle;
- remplacer le faux controle par un contrat frontend -> API -> worker reel, ou supprimer la surface.

**Constat code** :
- le wizard pousse aujourd'hui `advancedParams` dans `RunForm` sans aucune serialisation utile vers `POST /runs`;
- la route `POST /runs` ne normalise ni `trainingEpochs`, ni `batchSize`, ni `earlyStopping`, ni `hardware`, ni `workerThreads`, ni `priority`;
- le backend/worker disposent deja d'un autre ensemble de vraies options (`seed`, `n_folds`, `time_budget_minutes`, etc.).

**Fichiers principaux** :
- `apps/web/src/components/RunForm.tsx`
- `apps/web/src/components/run-form-utils.ts`
- `apps/web/src/components/wizard/AdvancedParametersStep.tsx`
- `apps/api/src/routes/runs.ts`
- `apps/api/src/domain/parameter-validation.ts`
- `apps/worker/src/services/config-generator.ts`

**Travail concret** :
- etape 1: decision binaire explicite `remove_step` ou `rebuild_step`;
- si `remove_step`:
  - retirer `advanced` de `STEP_ORDER`;
  - supprimer `AdvancedParametersStep`;
  - faire lancer depuis `models`;
  - retirer `advancedParams` du state UI si plus aucun consommateur.
- si `rebuild_step`:
  - redefinir `AdvancedParams` autour de vrais champs backend;
  - etendre la normalisation `POST /runs`;
  - etendre `validateRunParameters`;
  - verifier que `configSnapshot` alimente `config-generator` jusqu'au TOML final;
  - supprimer tous les controles actuels non mappables.

**Tests / preuves attendues** :
- test UI/API prouvant qu'un champ expose a l'utilisateur arrive dans `configSnapshot`;
- ou, si suppression, test de flux wizard prouvant qu'on peut lancer depuis l'etape `models`;
- aucune cle decorative ne reste dans le payload `POST /runs`.

**Type** : logique fonctionnelle  
**Effort** : M  
**Priorite** : P0

#### UX-S2-B - Navigation orpheline vers les vues existantes

**But** :
- rendre atteignables les ecrans `config`, `accuracy`, `analytics`, `champion` depuis le detail run;
- garder `/datasets/[id]` visible et stable depuis la liste datasets.

**Constat code** :
- `/datasets/[id]` est a nouveau atteignable depuis `/datasets`, mais les deep-dives `config`, `accuracy`, `analytics`, `champion` restent hors de la navigation principale;
- le detail run n'expose aujourd'hui que `models`, `performance`, `features`, `preprocessing`;
- `ResultsDashboard` ne sert pas encore de hub complet vers toutes les vues profondes existantes.

**Fichiers principaux** :
- `apps/web/src/app/datasets/page.tsx`
- `apps/web/src/app/runs/[id]/page.tsx`
- `apps/web/src/components/ResultsDashboard.tsx`
- eventuellement `apps/web/src/components/Sidebar.tsx` si un raccourci transverse devient utile

**Travail concret** :
- etendre le bloc `Deep Analysis` du detail run pour ajouter `Config`, `Accuracy`, `Analytics`, `Champion`;
- ajouter, si pertinent, un sous-nav secondaire ou des CTA internes dans `ResultsDashboard` vers ces ecrans;
- verifier la coherence des labels:
  - `Champion` pour le meilleur modele,
  - `Accuracy` reserve aux visualisations metriques,
  - `Analytics` reserve aux syntheses transverses.
- conserver `/datasets/[id]` atteignable et verifier qu'aucune regression ne reintroduit une selection vide.

**Tests / preuves attendues** :
- chaque page ciblee est accessible depuis au moins une surface naturelle de son parcours;
- aucun ecran deep-dive existant ne reste orphelin;
- pas de duplication trompeuse de destinations sous des labels differents.

**Type** : logique fonctionnelle  
**Effort** : S  
**Priorite** : P1

#### UX-S2-C - Politique upload CSV et semantique sample dataset unifiees

**But** :
- supprimer les incoherences entre upload dataset et upload wizard;
- rendre le comportement `sample dataset` exact et explicite.

**Constat code** :
- `RunForm` refuse au-dela de 50 MB alors que `/datasets/upload` accepte 500 MB;
- `RunForm` appelle `/datasets?is_sample=true`, mais le backend liste tous les datasets sans filtrer ce query param;
- `DatasetStep` promet encore une preconfiguration instantanee des parametres alors que `handleSampleDataset()` ne fait que charger le schema et passer a l'etape suivante.

**Fichiers principaux** :
- `apps/web/src/components/RunForm.tsx`
- `apps/web/src/components/wizard/DatasetStep.tsx`
- `apps/web/src/app/datasets/upload/page.tsx`
- `apps/api/src/routes/datasets.ts`
- eventuellement un nouveau helper partage cote web pour la policy upload

**Travail concret** :
- extraire une constante/helper partage `CSV_UPLOAD_LIMIT_BYTES`;
- choisir une politique unique:
  - meme limite sur les deux points d'entree,
  - ou limite plus basse assumee dans le wizard avec messaging explicite.
- traiter `sample dataset` par une vraie decision:
  - soit supporter `is_sample=true` cote API,
  - soit supprimer ce filtre et renommer l'UI en `Suggested datasets` / `Open demo dataset`;
- supprimer la promesse `instantly pre-configure training parameters` tant qu'aucun preset reel n'est applique;
- si on veut garder l'effet quick-start, brancher un vrai preset sur `taskType`, `metric`, `cvStrategy` et/ou familles de modeles.

**Tests / preuves attendues** :
- test front sur la limite de taille partagee;
- test API si `is_sample` devient supporte;
- plus aucun texte UI ne promet une preconfiguration inexistante.

**Type** : mix `zero-risk` + `logique fonctionnelle`  
**Effort** : M  
**Priorite** : P1

#### UX-S2-D - phase2_confirmed_count et holdout_score coherents

**But** :
- rendre corrects les compteurs Phase 2 et la semantique du score `holdout`;
- cesser de presenter des derivees worker trompeuses comme des verites experimentales.

**Constat code** :
- le moteur ARAMIS ecrit `PASSED_P2`, alors que le parser worker compte encore `CONFIRMED`;
- `holdout_score` cote worker est derive de `kaggle_score.txt` en lisant `public_score`, puis presente comme un holdout interne cote web.

**Fichiers principaux** :
- `apps/worker/src/services/output-parser.ts`
- `apps/worker/src/services/aramis-data-sources.test.ts`
- `apps/web/src/lib/api/client.ts`
- `apps/web/src/components/ResultsDashboard.tsx`
- `apps/web/src/lib/exportPdf.ts`
- `apps/web/src/app/runs/[id]/analytics/page.tsx`
- `apps/web/src/app/runs/[id]/champion/page.tsx`
- `apps/web/src/app/runs/[id]/performance/page.tsx`
- `apps/web/src/app/runs/[id]/preprocessing/page.tsx`
- `apps/web/src/app/runs/[id]/features/engineering/page.tsx`

**Travail concret** :
- faire accepter `PASSED_P2` comme statut canonique dans le parser worker;
- mettre a jour les tests worker qui attendent encore `CONFIRMED`;
- renommer semantiquement `holdout_score` au minimum dans les labels UI (`public score`, `external validation score`, ou equivalent);
- si le contrat API public ne peut pas changer cette semaine, garder le champ technique `holdout_score` mais corriger tous les labels user-facing et notes contextuelles;
- si le contrat peut evoluer sans grand cout, introduire un alias clair (`public_score`) et deprecier `holdout_score`.

**Tests / preuves attendues** :
- test parser `phase2_results.csv` vert avec `PASSED_P2`;
- les badges/UI n'affichent plus `confirmed` si le backend ne parle plus de confirmation finale;
- aucune vue ne decrit `public_score` comme un holdout interne.

**Type** : logique fonctionnelle  
**Effort** : S  
**Priorite** : P0

### Validation

Bloc web/API/worker:
1. `pnpm exec tsc --noEmit` dans `apps/web`
2. tests web cibles sur wizard / runs list / navigation si presents
3. tests API/worker cibles sur:
   - `routes/runs`
   - `parameter-validation`
   - `output-parser`
   - `aramis-data-sources`
4. walkthrough manuel minimal:
   - create run wizard complet
   - runs -> run detail -> config/accuracy/analytics/champion
   - datasets -> upload et open detail

Si le chantier touche des contrats backend globaux:
1. `pnpm test` ou suites ciblees cote `apps/api` / `apps/worker`
2. verifier les payloads `GET /runs/detail/:id` et `/runs/:id/results`

### Garde-fous

- ne pas conserver la step avancee actuelle sous un nouveau vernis visuel sans mapping backend reel;
- ne pas ajouter une seconde source de verite pour les limites d'upload;
- ne pas reintroduire des libelles `confirmed` ou `holdout` trompeurs si le backend n'a pas ces concepts au sens affiche;
- ne pas rendre une page visible si elle reste encore decorativement vide sans le marquage `demo/proxy` du sprint 1;
- ne pas etendre le scope a un refactor complet du wizard ou du dashboard si un correctif local suffit.
## TDD corrections Sprint 2 web/API/worker 2026-04-23

### Objectif
Corriger les quatre restes Sprint 2 avec une sequence TDD: compteur Phase 2 worker, wording web/PDF, garde taille upload API, et flag demo dataset robuste.

### Plan d'execution
1. Ecrire les tests rouges:
   - worker: `phase2_results.csv` avec `PASSED_P2` doit alimenter `phase2_confirmed_count`;
   - API: upload > `MAX_UPLOAD_MB` doit etre rejete avant `storage.put`;
   - web: `pickDemoDatasets` doit utiliser un vrai flag demo et non le nom `Test Dataset - ...`.
2. Corriger le code minimal:
   - parser worker: `PASSED_P2` canonique, compatibilite legacy `CONFIRMED` si artefact ancien;
   - wording user-facing: `confirmed` -> `passed Phase 2`, `Holdout` -> `Public score` / `External leaderboard score`;
   - API datasets: exposer `isDemo`, appliquer la limite taille upload avant `arrayBuffer()`;
   - DB/seed: ajouter `datasets.is_demo` et marquer les datasets demo seedes.
3. Verifier:
   - tests cibles worker/API/web;
   - type-check web/API/worker;
   - recherches anti-regression sur wording trompeur et statut Phase 2.

### Garde-fous
- Ne pas migrer les noms techniques `holdout_score` / `phase2_confirmed_count` cette fois-ci: garder la compatibilite API.
- Ne pas supprimer les vrais usages de holdout internes au CV/config si le contexte est explicitement une strategie de validation.
- Ne pas accepter une detection demo par nom comme source de verite finale.
## Verification Sprint 1 et Sprint 2 web/API/worker 2026-04-23

### Objectif
Confirmer l'etat reel des quick wins Sprint 1 et ameliorations Sprint 2 dans le code courant, sans modifier l'application.

### Plan de verification
1. Verifier les endpoints `GET /runs/detail/:id` utilises par toutes les pages deep-dive.
2. Verifier les liens morts, routes orphelines et etats explicitement inactifs.
3. Verifier les marquages `demo`, `simulated`, `proxy` ou `estimated` sur Monitoring, courbes et animation de lancement.
4. Verifier le catalogue de metriques UI et `LOWER_IS_BETTER`.
5. Recontroler Sprint 2: wizard, navigation, upload, demo datasets, `PASSED_P2`, public score.
6. Executer les tests/TS checks pertinents et les recherches anti-regression.
## Plan Sprint 3 refonte structurelle web/API/worker 2026-04-23

### Objectif

Refondre les fondations front/API sans changer le comportement metier: contrats partages reels, matrice UI/backend/ARAMIS explicite, deep-dives pilotes par DTO dedies, et auth stabilisee sur toute la pile.

### Constat code actuel

- `packages/shared` existe mais le frontend importe encore les types `Run`, `Results`, `Phase`, `Artifact` depuis `apps/web/src/lib/api/client.ts`.
- Les schemas `packages/shared/src/schemas/run.ts` ne couvrent pas encore les formes API reelles exposees par `/runs`, `/runs/detail/:id`, `/runs/:id/results`, `/runs/:id/phases`, `/datasets`, ni les DTO camelCase utilises par le web.
- Les deep-dives consomment presque tous le meme `Results` generique et reconstruisent localement des vues decoratives/proxy.
- Les options web/backend/ARAMIS ne sont pas publiees comme matrice contractuelle; le risque est de reintroduire des champs UI sans trajet backend reel.
- L'auth existe en plusieurs couches (`middleware.ts`, `AppShell`, `useAuth`, guards page par page, API middleware), avec `authenticated/anonymous/degraded` applique de facon repetee plutot que centralisee.

### Doctrine d'execution

- TDD obligatoire par increment: test rouge de contrat ou de mapping avant correction.
- Aucun changement visuel majeur avant stabilisation des contrats.
- Conserver les noms DB/API legacy si une migration large n'est pas necessaire, mais exposer des aliases/DTO propres cote shared.
- Une option UI n'est admise que si la matrice prouve le trajet `frontend -> API -> worker/config-generator -> ARAMIS config/behavior`.

### Increment S3-A - Contrats partages reels

But:
- faire de `packages/shared` la source de verite des schemas API et types consommes par le frontend, l'API et le worker.

Travail:
1. Auditer les payloads reels:
   - `GET /runs`;
   - `POST /runs`;
   - `GET /runs/detail/:id`;
   - `GET /runs/:id/results`;
   - `GET /runs/:id/phases`;
   - `GET /datasets`;
   - `GET /datasets/:id`;
   - `GET /datasets/:id/schema`;
   - `POST /auth/login`, `/auth/me`, `/auth/logout`.
2. Ajouter dans `packages/shared/src/schemas/`:
   - schemas snake_case API bruts;
   - types inferes;
   - schemas camelCase web si le frontend garde un mapping local;
   - schemas d'erreur standardises.
3. Remplacer les interfaces locales centrales du web par des imports shared:
   - `Run`, `Results`, `Phase`, `Artifact`, `TopFeature`, `Dataset`, auth responses.
4. Centraliser les mappers `snake_case -> camelCase` dans `packages/shared` ou dans un module web dedie mais teste contre les schemas shared.
5. Faire valider les reponses API par tests de route via schemas shared.

Tests attendus:
- tests shared purs pour chaque schema/mapping;
- tests API routes qui `parse()` les payloads de sortie;
- tests web qui importent les types shared sans duplication locale.

Validation:
- `pnpm --filter @aramis/shared exec vitest run`;
- `pnpm --filter @aramis/shared exec tsc --noEmit`;
- `pnpm --filter @aramis/api exec vitest run src/routes/*.test.ts`;
- `pnpm --filter @aramis/web exec tsc --noEmit`;
- recherche anti-regression: plus de `export interface Run/Results/Phase/Artifact` dans `apps/web/src/lib/api/client.ts`.

### Increment S3-B - Matrice UI / backend / capacites ARAMIS

But:
- publier un document contractuel et testable qui empeche les controles decoratifs ou non branches.

Livrable:
- `docs/ui_backend_aramis_matrix.md` ou `CONTRACT_CHECKS_WEB.md`.

Colonnes minimales:
- UI surface;
- champ frontend;
- DTO/API field;
- table/colonne DB ou `config_snapshot_json`;
- worker/config-generator field;
- TOML ARAMIS genere;
- capacite ARAMIS effective;
- statut: `active`, `read-only`, `demo/proxy`, `unsupported`, `deprecated`;
- test de preuve;
- proprietaire/fichier source.

Travail:
1. Extraire les champs actuels du wizard: dataset, target, task, metric, cv, model families, presets.
2. Extraire les champs API acceptes dans `parameter-validation.ts`, `runs.ts`, `config-generator.ts`.
3. Marquer explicitement les options backend non exposees UI (`seed`, `n_folds`, `enable_ensemble`, etc.) comme non exposees ou future.
4. Ajouter un test documentaire leger:
   - chaque champ `RunFormData` doit apparaitre dans la matrice;
   - chaque option exposee dans la matrice en `active` doit avoir un mapping backend.

Validation:
- test scriptable ou vitest qui parse la matrice;
- revue manuelle des lignes `unsupported/demo/proxy`.

### Increment S3-C - DTO dedies pour deep-dives

But:
- remplacer les pages deep-dive qui derivent leur contenu d'un `Results` generique par des DTO explicites, avec marquage clair des parties reelles/proxy/demo.

Priorite des DTO:
1. `RunOverviewDto` pour `/runs/[id]`;
2. `AccuracyDto` pour `/accuracy`;
3. `ModelComparisonDto` pour `/models`;
4. `ChampionDto` pour `/champion`;
5. `FeatureEngineeringDto` et `FeatureMatrixDto`;
6. `PreprocessingDto`;
7. `PerformanceDto`;
8. `AnalyticsDto`.

Travail:
1. Definir schemas DTO dans `packages/shared`.
2. Ajouter une couche API service `view-models` ou `results-dto-service` qui construit les DTO depuis `runs`, `results`, `artifacts`, `run_steps`.
3. Exposer des endpoints dedies:
   - option progressive: `/runs/:id/view/accuracy`, etc.;
   - ou endpoint groupé `/runs/:id/views` si plus simple.
4. Migrer une page pilote d'abord, recommandee: `/runs/[id]/accuracy`.
5. Pour chaque widget, ajouter un champ de provenance:
   - `source: "backend" | "derived" | "proxy" | "decorative" | "demo"`;
   - `explanation`.
6. Supprimer la logique de reconstruction complexe cote React au profit de composants presentational purs.

Tests attendus:
- tests API DTO avec fixtures minimales;
- tests web de rendu sur DTO;
- recherche anti-regression: les pages migrees ne consomment plus `Results` directement.

Critere de fin:
- au moins les pages critiques (`accuracy`, `champion`, `performance`) ne contiennent plus de calculs metier/proxy implicites non declares.

### Increment S3-D - Auth stable authenticated / anonymous / degraded

But:
- unifier le modele auth sur toute la pile et reduire les guards dupliques dans chaque page.

Contrat cible:
- `loading`: etat initial seulement;
- `authenticated`: `/auth/me` valide;
- `anonymous`: absence ou invalidite explicite de session (`401 NO_SESSION` / `INVALID_SESSION`);
- `degraded`: session locale/cookie presente mais verification impossible (`network`, `5xx`, timeout), avec droits UI limites mais non destructifs.

Travail:
1. Definir `AuthStateSchema` et `AuthMeResponseSchema` dans `packages/shared`.
2. Normaliser les erreurs API auth:
   - `NO_SESSION`, `INVALID_SESSION` -> anonymous;
   - `AUTH_ERROR`, `5xx`, network -> degraded cote web.
3. Centraliser le guard frontend:
   - remplacer les guards page par page par `RequireAuth` ou route group protected;
   - `AppShell` doit etre la source principale du redirect;
   - les pages ne doivent garder que le fetch conditionnel.
4. Clarifier les actions en degraded:
   - lecture cachee ou stale autorisee si donnees deja chargees;
   - actions mutantes bloquees;
   - bannieres uniformes.
5. Tester SSE/useRunMonitoring avec auth degradee:
   - reconnexion;
   - pas de logout automatique sur 5xx;
   - redirect uniquement sur anonymous.

Tests attendus:
- tests `useAuth` avec 200 / 401 / 500 / network;
- tests `AppShell` ou helper de decision de redirect;
- tests API middleware pour `NO_SESSION`, `INVALID_SESSION`, `AUTH_ERROR`;
- tests pages critiques supprimant les guards dupliques.

### Ordre recommande

1. S3-A contrats shared: conditionne tout le reste.
2. S3-B matrice UI/backend/ARAMIS: evite de recreer des options sans mapping pendant la refonte.
3. S3-D auth: transversal, a faire avant de multiplier les nouveaux endpoints DTO.
4. S3-C DTO deep-dives: migration progressive page par page, en commencant par `accuracy`.

### Gates Sprint 3

- `pnpm --filter @aramis/shared exec tsc --noEmit`
- `pnpm --filter @aramis/shared exec vitest run`
- `pnpm --filter @aramis/api exec tsc --noEmit`
- `pnpm --filter @aramis/api exec vitest run`
- `pnpm --filter @aramis/web exec tsc --noEmit`
- `pnpm --filter @aramis/web exec vitest run`
- `pnpm --filter @aramis/worker exec tsc --noEmit`
- `pnpm --filter @aramis/worker exec vitest run`
- recherches anti-regression:
  - interfaces API locales dupliquees dans web;
  - controles UI actifs sans ligne matrice;
  - pages deep-dive consommant `Results` generique apres migration;
  - guards auth page par page restants.

## Execution TDD Sprint 3 structure web/API/worker 2026-04-23

### Portee de cet increment

Implementer les fondations des 4 points Sprint 3 sans refonte big-bang:
1. contrats web/API partages réellement importes par le frontend;
2. matrice UI/backend/ARAMIS publiee et testee;
3. endpoint DTO dedie + migration pilote d'une deep-dive critique;
4. modele auth partage + decisions de guard testables.

### Sequence TDD

1. Tests rouges shared/web:
   - `@aramis/shared` expose `WebRun`, `WebResults`, `WebPhase`, `WebArtifact`, `mapRunContract`;
   - `apps/web/src/lib/api/client.ts` ne declare plus ses propres interfaces centrales.
2. Tests rouges matrice:
   - le document matrice existe;
   - chaque champ `RunFormData` actif a une ligne avec API/backend/ARAMIS status explicite.
3. Tests rouges DTO:
   - shared expose `AccuracyViewDtoSchema`;
   - API expose `GET /runs/:id/view/accuracy`;
   - la page `/accuracy` consomme ce DTO dedie au lieu de recalculer tout depuis `Results`.
4. Tests rouges auth:
   - helper de decision auth classe `401` en anonymous et `5xx/network` en degraded;
   - guard commun decide redirect/block/mutate-disabled sans logique dupliquee.
5. Implementation minimale.
6. Validations ciblees puis type-checks.

### Limites acceptees pour cet increment

- Les pages deep-dive non migrees peuvent encore consommer `Results`, mais la structure DTO dediee est creee et une page pilote est migree.
- Les champs techniques legacy (`holdout_score`, `phase2_confirmed_count`) restent compatibles.
- La suppression totale des guards page par page est repoussee apres stabilisation du helper auth partage; cet increment fournit le contrat et le point d'entree commun.

## Analyse realite problemes Sprint 3 structure web/API/worker 2026-04-23

### Objectif

Determiner si les 4 points Sprint 3 sont de vrais problemes d'implementation ARAMIS, avec preuves code et impact technique reel.

### Methode

1. Verifier l'usage effectif de `packages/shared` par le frontend, l'API et le worker.
2. Tracer les options UI actives depuis le wizard jusqu'au payload API, au worker et a la config ARAMIS.
3. Verifier si les pages deep-dive consomment des DTO dedies ou recalcultent/maquillent depuis des payloads generiques.
4. Verifier la coherence du modele auth entre shared, API, middleware, frontend, routes protegees et etats degraded.
5. Classer chaque point: vrai probleme, probleme partiel, accepted / do not correct, ou insufficient evidence.

## Plan de correction rigoureux Sprint 3 structure web/API/worker 2026-04-23

### Principe directeur

Ne pas faire une refonte big-bang. Corriger d'abord les chemins qui peuvent produire un comportement faux ou une execution ARAMIS invalide, puis migrer les vues.

Ordre strict:
1. contrats `packages/shared`;
2. matrice et neutralisation des options UI non effectives;
3. modele auth partage et guard commun;
4. DTO deep-dive progressifs.

### Increment 0 - Inventaire verrouille avant patch

But: figer les surfaces a migrer et eviter de deplacer un drift sans le voir.

Actions:
1. Lister toutes les definitions locales de contrats API dans `apps/web`, `apps/api`, `apps/worker`.
2. Lister toutes les options actives du wizard et prouver leur trajet:
   `UI -> POST /runs -> runs.config_snapshot_json -> worker generateConfig -> TOML -> ARAMIS behavior`.
3. Lister les pages deep-dive qui consomment `/runs/:id/results`.
4. Lister les guards auth page par page.

Sortie attendue:
- une table de migration courte dans `tasks/todo.md`;
- aucun code applicatif modifie avant les tests rouges.

### Increment 1 - Shared contracts vraiment consommes

But: `packages/shared` devient la source de verite des contrats web/API/worker, pas seulement une dependance declaree.

Actions TDD:
1. Ajouter des tests shared pour:
   - `CreateRunRequestSchema` avec `test_dataset_id` absent, `null`, UUID valide, UUID invalide;
   - `RunApiSchema` / `RunViewSchema` sur les formes actuellement emises par l'API;
   - `ResultsSchema`, `PhaseSchema`, `ArtifactSchema`;
   - mappers snake/camel si on conserve une couche web normalisee.
2. Corriger `packages/shared/src/schemas/run.ts`:
   - rendre `test_dataset_id` optionnel/nullable;
   - ajouter les schemas de reponse consommes par le web;
   - exposer des types stables sans `any`.
3. Remplacer le schema local API dans `apps/api/src/domain/parameter-validation.ts` par le schema shared, avec wrapper d'erreurs local uniquement.
4. Remplacer dans `apps/web/src/lib/api/client.ts` les interfaces locales `Run`, `Results`, `Phase`, `Artifact` par des imports shared.
5. Deplacer ou exposer `mapRun` depuis shared, ou le renommer explicitement `mapRunApiToWeb` si le web garde du camelCase.
6. Remplacer `RunFormData` par un type derive de `CreateRunRequest` + champs UI strictement locaux.
7. Faire importer le worker depuis shared pour le contrat `RunDetail` qu'il recupere via `/runs/detail/:id`.

Critere d'acceptation:
- aucune interface centrale `Run`, `Results`, `Phase`, `Artifact`, `CreateRunRequest` dupliquee dans web/API/worker;
- l'API et le frontend compilent contre les memes schemas;
- divergence `test_dataset_id` supprimee.

### Increment 2 - Matrice UI/backend/ARAMIS et options dangereuses

But: supprimer le risque de selection UI qui genere une config ARAMIS invalide ou non effective.

Actions TDD:
1. Creer `docs/ui_backend_aramis_matrix.md` avec colonnes obligatoires:
   - surface UI;
   - champ UI;
   - statut (`active`, `read_only`, `hidden`, `future`, `unsupported`);
   - champ API;
   - champ DB/config snapshot;
   - mapping worker TOML;
   - cle ARAMIS;
   - comportement effectif;
   - test de couverture.
2. Ajouter un test scriptable qui verifie que chaque champ actif de `RunFormData` est present dans la matrice.
3. Ajouter un test worker pour les modeles:
   - selection `xgboost` ou `lightgbm` ne doit jamais produire `enable_xgboost = true` / `enable_lightgbm = true` tant qu'ARAMIS les rejette;
   - les presets UI ne doivent produire que des profils supportes.
4. Ajouter un test worker/API pour `cvStrategy`:
   - soit le champ est retire/ignore explicitement avec statut `unsupported`;
   - soit l'API rejette les valeurs non mappees au lieu de promettre un comportement faux.

Correction recommandee:
1. Remplacer les toggles de familles par des profils ARAMIS supportes (`light`, `standard`, `advanced`) ou rendre les familles purement informatives.
2. Masquer/desactiver `xgboost`, `lightgbm`, `neural_network`, `svm` tant qu'il n'existe pas de mapping ARAMIS effectif.
3. Retirer le choix actif `cvStrategy` du wizard ou le convertir en lecture seule `automatic`, car le worker ne le mappe pas dans la TOML.
4. Conserver `metric`, `target_column`, `train_dataset_id`, `test_dataset_id`, `n_folds`, `seed`, `time_budget_minutes` uniquement si le trajet complet est prouve.

Critere d'acceptation:
- aucun controle actif ne reste sans ligne matrice `active` et mapping complet;
- aucun payload UI ne peut produire une TOML que `ARAMIS --validate-config` rejette pour une option exposee par l'UI;
- les options futures sont visibles seulement si elles sont clairement non interactives.

### Increment 3 - Auth partagee et guard commun

But: avoir une semantique unique `authenticated / anonymous / degraded` entre API, shared et web.

Actions TDD:
1. Dans `packages/shared/src/schemas/auth.ts`, ajouter:
   - `AuthStateSchema = authenticated | anonymous | degraded`;
   - `AuthMeResponseSchema`;
   - `AuthErrorCodeSchema` pour `NO_SESSION`, `INVALID_SESSION`, `AUTH_ERROR`;
   - type de decision guard: `allow`, `redirect_login`, `block_mutation`, `show_unavailable`.
2. Ajouter un helper pur web, par exemple `classifyAuthCheck(response/error, previousUser)`.
3. Tester:
   - `200 /auth/me` -> authenticated;
   - `401 NO_SESSION` et `401 INVALID_SESSION` -> anonymous;
   - `500 AUTH_ERROR`, network, timeout -> degraded;
   - degraded ne declenche pas de logout automatique;
   - degraded bloque les mutations.
4. Centraliser la redirection dans `AppShell` ou `RequireAuth`.
5. Supprimer les guards page par page, ou les reduire a des fetch conditionnels sans logique de redirect.
6. Standardiser les bannieres degraded et les etats d'actions des pages create/delete/cancel/upload.

Critere d'acceptation:
- une seule fonction decide la redirection;
- aucun `router.replace('/login...')` page par page sauf exceptions documentees;
- degraded n'est jamais traite comme anonymous;
- actions mutantes desactivees en degraded.

### Increment 4 - DTO deep-dive dedies, migration progressive

But: les vues factuelles recoivent un DTO fait pour la page, au lieu de recalculer des diagnostics metier depuis `Results`.

Actions TDD:
1. Ajouter dans shared des DTO avec source par bloc:
   - `AccuracyViewDto`;
   - `ChampionViewDto`;
   - `PerformanceViewDto`;
   - `FeatureViewDto`;
   - chaque bloc porte `source: backend | derived | proxy | decorative | unavailable`.
2. Creer d'abord `GET /runs/:id/view/accuracy`.
3. Migrer `/runs/[id]/accuracy` vers ce DTO.
4. Ensuite migrer `champion` et `performance`, car ce sont les pages avec confusion matrix / ROC / SHAP proxies.
5. Garder les SVG decoratifs seulement si le DTO les marque explicitement `decorative` ou `proxy`.
6. Interdire les estimations factuelles silencieuses:
   - pas de confusion matrix affichee comme backend si elle vient de `n_train + best_score`;
   - pas de SHAP affiche comme backend si la source est `top_features`.

Critere d'acceptation:
- au moins une page pilote ne consomme plus `Results` generique;
- les pages migrees ne recalculent plus de diagnostic metier lourd cote client;
- tout proxy/decoratif est encode dans le DTO, pas seulement dans du texte UI.

### Validations

Validation minimale par increment:
- `pnpm --filter @aramis/shared exec tsc --noEmit`
- `pnpm --filter @aramis/shared exec vitest run`
- `pnpm --filter @aramis/api exec tsc --noEmit`
- `pnpm --filter @aramis/api exec vitest run`
- `pnpm --filter @aramis/web exec tsc --noEmit`
- `pnpm --filter @aramis/web exec vitest run`
- `pnpm --filter @aramis/worker exec tsc --noEmit`
- `pnpm --filter @aramis/worker exec vitest run`

Validation supplementaire si `config-generator` change:
- generer au moins une TOML par profil UI supporte;
- verifier que les flags `[models]` rejetes par ARAMIS restent `false`;
- lancer une validation ARAMIS de config sur les TOML generees si le binaire est disponible.

Recherches anti-regression avant cloture:
- `rg -n "export interface (Run|Results|Phase|Artifact)|type RunStatus" apps/web/src`
- `rg -n "CreateRunRequestSchema = z.object" apps/api/src`
- `rg -n "router\\.(push|replace).*login" apps/web/src/app`
- `rg -n "api\\.get<Results>" apps/web/src/app/runs`
- `rg -n "enable_xgboost = true|enable_lightgbm = true" apps/worker/src`

### Definition de termine

Le chantier est clos seulement si:
1. les contrats partages sont consommes par web/API/worker;
2. la matrice existe et bloque les options sans mapping;
3. le modele auth degrade est teste et centralise;
4. au moins une deep-dive pilote consomme un DTO dedie;
5. les options ARAMIS invalides ne peuvent plus etre declenchees depuis l'UI;
6. tous les tests et recherches anti-regression ci-dessus sont verts.

# Execution TDD Sprint 3 complet 2026-04-23

Objectif: corriger les 4 points structurels verifies lors de l'analyse precedente sans introduire de promesse UI non supportee par ARAMIS.

Zone touchee:
- `packages/shared`
- `apps/web`
- `apps/api`
- `apps/worker`
- `docs/ui_backend_aramis_matrix.md`

Strategie:
1. Ecrire d'abord les tests rouges pour les contrats partages reels du wizard, la matrice, les DTO deep-dive et le guard auth centralise.
2. Corriger ensuite l'implementation par increments courts, en faisant converger web/API/worker vers les schemas shared.
3. Finir par les validations TypeScript/Vitest ciblees puis les recherches anti-regression Sprint 3.

Increments:

### Increment A - Contrats shared reels jusqu'au frontend

But: supprimer les divergences entre ce que l'UI permet de selectionner et ce que le contrat partage/API accepte reellement.

TDD:
1. Ecrire des tests rouges web pour verifier que le wizard n'expose plus de valeurs hors `AramisRunProfileSchema` et que `cvStrategy` est traite comme lecture seule `automatic`.
2. Ecrire des tests rouges shared/web pour imposer l'usage de `RunFormData` et des constantes shared au lieu d'interfaces locales divergentes.
3. Corriger le wizard pour ne consommer que les profils ARAMIS supportes et le contrat partage.

Critere:
- aucun profil UI interactif hors `aramis_light`, `aramis_standard`, `aramis_advanced`;
- `cvStrategy` n'est plus une promesse editable sans mapping backend effectif;
- le payload `POST /runs` issu du web est valide par `CreateRunRequestSchema`.

### Increment B - Matrice UI/backend/ARAMIS executable

But: rendre explicite et testable le trajet de chaque option UI jusqu'au comportement effectif ARAMIS.

TDD:
1. Faire echouer le test de matrice tant que `docs/ui_backend_aramis_matrix.md` n'existe pas ou est incomplete.
2. Ajouter un test de couverture des profils/presets UI supportes.
3. Publier la matrice avec statut, mapping API, mapping worker et capacite ARAMIS.

Critere:
- chaque champ actif du wizard a une ligne de matrice;
- les options non supportees sont `unsupported`, `hidden` ou `read_only`, jamais `active`;
- les presets UI restent compatibles avec la TOML effectivement emise.

### Increment C - Auth partagee et guard centralise

But: centraliser la decision `authenticated / anonymous / degraded` et supprimer les redirects page par page.

TDD:
1. Ecrire des tests rouges sur `AppShell` pour exiger l'usage du helper de decision auth partage.
2. Ecrire des tests rouges sur les pages mutantes/guardees pour interdire les redirects locaux vers `/login`.
3. Corriger `AppShell`, puis retirer ou neutraliser les redirects redondants dans les pages.

Critere:
- une seule couche decide la redirection vers login;
- `degraded` n'est jamais assimile a `anonymous`;
- les actions mutantes restent bloquees si `authState !== authenticated`.

### Increment D - DTO dedies pour deep-dives

But: faire consommer des DTO dedies par les pages deep-dive au lieu d'un `Results` generique.

TDD:
1. Ecrire des tests rouges shared/API pour `AccuracyViewDto`, `ChampionViewDto`, `PerformanceViewDto`.
2. Ecrire des tests rouges API pour `GET /runs/:id/view/{accuracy,champion,performance}`.
3. Ecrire des tests rouges web pour verifier que les pages deep-dive ne chargent plus `Results` directement.
4. Corriger les endpoints et migrer les pages ciblees.

Critere:
- `accuracy`, `champion` et `performance` consomment des DTO dedies;
- la source de chaque bloc factuel/decoratif/proxy est encodee dans le DTO;
- aucune page migree ne derive silencieusement une confusion matrix ou une pseudo-SHAP depuis `Results`.

### Validation de cloture

1. `pnpm --filter @aramis/shared exec tsc --noEmit`
2. `pnpm --filter @aramis/shared exec vitest run`
3. `pnpm --filter @aramis/api exec tsc --noEmit`
4. `pnpm --filter @aramis/api exec vitest run`
5. `pnpm --filter @aramis/web exec tsc --noEmit`
6. `pnpm --filter @aramis/web exec vitest run`
7. `pnpm --filter @aramis/worker exec tsc --noEmit`
8. `pnpm --filter @aramis/worker exec vitest run`
9. Recherches anti-regression:
   - `rg -n "router\\.(push|replace).*login" apps/web/src/app`
   - `rg -n "api\\.get<Results>" apps/web/src/app/runs`
   - `rg -n "enable_xgboost = true|enable_lightgbm = true" apps/worker/src`
