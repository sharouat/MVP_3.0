# Plan Sprint 1 quick wins UX confiance produit 2026-04-24

- [x] Relire `tasks/lessons.md`
- [x] Ajouter le plan detaille dans `PLANS.md`
- [x] S1-A: remplacer le signal `Live` Monitoring par `Simulated demo telemetry`
- [x] S1-A: retirer les formulations non qualifiees de monitoring production/live
- [x] S1-B: creer une constante produit/version unique cote web
- [x] S1-B: remplacer les versions hardcodees dans Sidebar, Login et Settings
- [x] S1-C: fusionner `Dashboard` et `Experiments` en une seule entree `/runs`
- [x] S1-C: verifier l'active state de `/runs` et `/runs/[id]`
- [x] S1-D: remplacer les emojis d'artefacts `ResultsDashboard` par Material Symbols
- [x] S1-E: retirer la promesse `encrypted at rest` non prouvee de l'upload dataset
- [x] Executer `pnpm --filter @aramis/web exec tsc --noEmit`
- [x] Executer les recherches anti-regression Sprint 1
- [x] Final review

# Plan Sprint 2 UX / verite backend-front 2026-04-24

- [x] Relire `tasks/lessons.md`
- [x] Mettre a jour `PLANS.md` avec le plan Sprint 2
- [x] S2-A: corriger la verite des scores / champions / leaderboards
- [x] S2-B: remonter `error_code` / `error_message` jusqu'au detail run
- [ ] S2-C: retirer les faux claims datasets et calculer les vraies metadonnees upload
- [ ] S2-D: neutraliser les proxies trompeurs preprocessing / features
- [x] Definir les validations ciblees par increment
- [x] Final review

# Plan de correction Sprint 1 UX quick wins 2026-04-24

- [x] Relire `tasks/lessons.md`
- [x] Mettre a jour `PLANS.md` avec le plan Sprint 1
- [x] QW1-A: verrouiller le contrat `download_url` API/web
- [x] QW1-B: brancher `datasetId` sur `/runs/create`
- [x] QW1-C: realigner la validation upload client/serveur
- [x] QW1-D: retirer ou marquer les claims non supportes sur landing/login/config
- [x] Definir les validations ciblees par lot
- [x] Final review

# Audit UX/Ergonomie exhaustif + couverture backend/frontend 2026-04-23

- [x] Relire `tasks/lessons.md`
- [x] Mettre a jour `PLANS.md` pour l'audit
- [x] Cartographier routes, pages, composants transverses et contrats frontend
- [x] Cartographier routes API, services backend, workers, DTO et types partages
- [x] Verifier navigation, transitions, fausses affordances et culs-de-sac
- [x] Verifier hierarchie d'information, first impression et credibilite produit
- [x] Verifier ergonomie interactive, design system et robustesse pro/accessibilite
- [x] Etablir la matrice de couverture backend ↔ frontend
- [x] Rediger l'audit final complet avec priorisation, matrice et roadmap
- [x] Final review

# Lancement local ARAMIS Web 2026-04-21

- [x] Mettre a jour `PLANS.md` pour le lancement local
- [ ] Verifier les prerequis `node`, `pnpm`, `psql`
- [ ] Verifier `.env.local` et la structure `apps/{api,web,worker}`
- [ ] Verifier / installer les dependances workspace
- [ ] Verifier PostgreSQL et la base `aramis`
- [ ] Lancer la pile de developpement
- [ ] Verifier `GET /health` et l'acces web
- [ ] Final review

# Audit coherence ML/stat code-only ARAMIS 2026-04-22

- [x] Mettre a jour `PLANS.md` pour l'audit
- [x] Cartographier les points d'entree et types centraux (`main`, `app/run`, `phase0..phase4`, nested)
- [x] Reconstituer les prerequis implicites et sorties aval des composants `data`, `features`, `pipeline`, `stats`, `models`
- [x] Verifier la coherence interne des composants
- [x] Verifier la compatibilite inter-composants entree/sortie
- [x] Verifier la coherence algorithmique des choix coexistants
- [x] Rediger uniquement les findings materiels avec references de code
- [x] Final review

# Verification contradictoire findings audit 2026-04-22

- [x] Mettre a jour `PLANS.md` pour la verification
- [x] Recontroler le finding Phase 1 / cible vs prefilter sur les chemins reels
- [x] Recontroler le finding nested outer aggregation sur les structures effectivement agregees
- [x] Recontroler le finding TF-IDF Phase 4 sur le schema amont/aval exact
- [x] Classer chaque finding: confirme, nuance, ou retire
- [x] Final review

# Plan TDD corrections findings audit ML/stat 2026-04-22

- [x] Mettre a jour `PLANS.md` pour le plan TDD
- [x] TDD-F1: ecrire les tests rouges de resolution explicite de la cible
- [x] TDD-F1: remplacer les heuristiques `find_target_header_idx` par un helper partage
- [x] TDD-F1: verifier `phase1` avec prefilter et subsampling
- [x] TDD-F2: ecrire les tests rouges du contrat TF-IDF train/submission
- [x] TDD-F2: realigner `validate_submission_features` et `run_phase4` sur le schema TF-IDF appris
- [x] TDD-F2: verifier largeur / ordre / noms des colonnes TF-IDF en submission
- [x] TDD-F3: ecrire les tests rouges d'agregation nested sur grille outer complete
- [x] TDD-F3: introduire les statuts de folds outer explicites et l'agregation complete
- [x] TDD-F3: exposer `outer_n_observed` et `outer_n_total` dans les artefacts
- [x] TDD-F4: ajouter les regressions d'integration utiles
- [x] Executer `cargo fmt --check`
- [x] Executer `rtk cargo clippy -- -D warnings 2>&1`
- [x] Executer `rtk cargo test --lib 2>&1`
- [x] Executer `rtk cargo test 2>&1`
- [x] Executer `powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1`
- [x] Executer `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1`
- [x] Final review

# Corrections clippy preexistantes 2026-04-22

- [x] Mettre a jour `PLANS.md` pour le chantier clippy
- [x] Corriger les 2 types trop complexes dans `stats/cv.rs`
- [x] Corriger l'usage manuel de `.is_multiple_of()` dans `stats/metrics.rs`
- [x] Corriger l'initialisation tardive inutile dans `pipeline/phase0.rs`
- [x] Executer `cargo fmt --check`
- [x] Executer `rtk cargo clippy -- -D warnings 2>&1`
- [x] Final review

# Reparation gates et isolation tests lents 2026-04-22

- [x] Mettre a jour `PLANS.md` pour le chantier
- [x] Corriger le chemin ou la fixture de reference pour `validate-config`
- [x] Verifier `validate-config` avec l'executable isole
- [x] Inventorier la suite de tests par prefixes/modules
- [x] Identifier les blocs de tests qui finissent vite
- [x] Identifier le ou les blocs qui depassent ou bloquent
- [x] Documenter la cause probable du depassement de `cargo test`
- [x] Final review

# Audit UX/Ergonomie exhaustif ARAMIS web 2026-04-22

- [x] Mettre a jour `PLANS.md` pour l'audit
- [ ] Cartographier routes, pages, composants transverses et contrats frontend
- [ ] Cartographier routes API, services backend, workers et types partages
- [ ] Verifier la fiabilite des liens, de la navigation et des transitions
- [ ] Verifier la hierarchie d'information, la credibilite produit et les donnees simulees
- [ ] Verifier l'ergonomie des composants interactifs et la robustesse percue
- [ ] Verifier la coherence visuelle, design system et accessibilite
- [ ] Etablir la matrice de couverture backend/frontend
- [ ] Rediger l'audit final avec priorisation et roadmap
- [ ] Final review

# Sprint 1 UX quick wins 2026-04-23

- [x] Mettre a jour `PLANS.md` pour le sprint 1
- [x] UX-S1-A: corriger les endpoints `run detail` dans toutes les pages deep-dive
- [x] UX-S1-A: verifier l'alignement des payloads `mapRun()` apres correction
- [x] UX-S1-B: retirer les liens morts et fausses affordances visibles
- [x] UX-S1-B: rendre `/datasets/[id]` atteignable ou retirer la multi-selection vide
- [x] UX-S1-B: aligner `sanitizeRedirect()` avec les routes protegees reelles
- [x] UX-S1-C: marquer `Monitoring` comme simule tant qu'aucun backend n'existe
- [x] UX-S1-C: marquer les courbes / matrices / vues decoratives comme `demo`, `estimated` ou `proxy`
- [x] UX-S1-C: rendre l'animation de lancement honnete sur son caractere non backend
- [x] UX-S1-D: retirer `mape` et aligner le catalogue de metriques UI
- [x] UX-S1-D: aligner `LOWER_IS_BETTER`
- [x] UX-S1-D: corriger le tri score de `/runs`
- [x] Executer les validations ciblees
- [x] Final review

# Sprint 2 UX ameliorations intermediaires 2026-04-23

- [x] Mettre a jour `PLANS.md` pour le sprint 2
- [x] UX-S2-A: arbitrer `Advanced Parameters` (`remove_step` retenu)
- [x] UX-S2-A: supprimer les controles decoratifs ou les remapper a de vrais champs backend
- [x] UX-S2-A: verifier qu'aucune cle decorative ne part encore dans le payload `create-run`
- [x] UX-S2-B: rendre atteignables `/config`, `/accuracy`, `/analytics`, `/champion` depuis le detail run
- [x] UX-S2-B: verifier que `/datasets/[id]` reste atteignable sans reintroduire la multi-selection vide
- [x] UX-S2-C: unifier la limite d'upload CSV entre wizard et page datasets
- [x] UX-S2-C: corriger ou supprimer la semantique `sample dataset` / `pre-configure`
- [x] UX-S2-D: corriger le parser worker `phase2_confirmed_count` sur `PASSED_P2`
- [x] UX-S2-D: corriger le libelle et la semantique user-facing de `holdout_score`
- [x] Executer les validations ciblees
- [x] Final review

# Verification Sprint 2 UX 2026-04-23

- [x] Relire `tasks/lessons.md`
- [x] Verifier `Advanced Parameters`: step fonctionnelle absente du wizard
- [x] Verifier navigation `/datasets/[id]`, `/config`, `/accuracy`, `/analytics`, `/champion`
- [x] Verifier validation upload et semantique demo datasets
- [x] Verifier `phase2_confirmed_count` et `holdout_score`
- [x] Executer les tests cibles disponibles hors sandbox si necessaire
- [x] Final review

# TDD corrections Sprint 2 web/API/worker 2026-04-23

- [x] Mettre a jour `PLANS.md` pour le chantier TDD
- [x] TDD-S2-1: ecrire le test rouge worker `PASSED_P2`
- [x] TDD-S2-1: corriger le parser `phase2_results.csv`
- [x] TDD-S2-2: ecrire les tests rouges upload API et demo flag
- [x] TDD-S2-2: corriger limite upload API et `is_demo`
- [x] TDD-S2-3: corriger wording web/PDF `confirmed` / `holdout`
- [x] Executer les validations ciblees
- [x] Rechercher les regressions wording/contrat
- [x] Final review

# Verification Sprint 1 et Sprint 2 web/API/worker 2026-04-23

- [x] Mettre a jour `PLANS.md` pour la verification
- [x] Verifier endpoints deep-dive `/runs/detail/:id`
- [x] Verifier liens morts, routes orphelines et etats inactifs
- [x] Verifier marquages demo/simulated/proxy/estimated
- [x] Verifier metriques UI et `LOWER_IS_BETTER`
- [x] Verifier Sprint 2 complet
- [x] Executer validations et recherches anti-regression
- [x] Final review

# Plan Sprint 3 refonte structurelle web/API/worker 2026-04-23

- [x] Mettre a jour `PLANS.md` avec le plan Sprint 3
- [ ] S3-A: auditer payloads API reels et schemas shared existants
- [ ] S3-A: ajouter schemas/types/mappers partages et tests
- [ ] S3-A: migrer le web hors des interfaces API locales
- [ ] S3-B: publier la matrice UI / backend / capacites ARAMIS
- [ ] S3-B: ajouter un test de couverture de la matrice
- [ ] S3-D: definir le contrat auth partage et les tests d'etats
- [ ] S3-D: centraliser les guards frontend et stabiliser degraded
- [ ] S3-C: definir DTO deep-dive dedies
- [ ] S3-C: migrer une page pilote puis les pages critiques
- [ ] Executer les gates Sprint 3
- [ ] Final review

# Execution TDD Sprint 3 structure web/API/worker 2026-04-23

- [x] Mettre a jour `PLANS.md` avec l'increment TDD borne
- [ ] TDD-S3-A: tests rouges contrats partages consommes par le web
- [ ] TDD-S3-A: implementer schemas/types/mappers shared et migrer `api/client`
- [ ] TDD-S3-B: tests rouges matrice UI/backend/ARAMIS
- [ ] TDD-S3-B: publier la matrice contractuelle
- [ ] TDD-S3-C: tests rouges DTO accuracy
- [ ] TDD-S3-C: implementer endpoint DTO et migrer `/accuracy`
- [ ] TDD-S3-D: tests rouges auth state/guard
- [ ] TDD-S3-D: implementer contrat auth partage et helper web
- [ ] Executer validations ciblees
- [ ] Recherches anti-regression Sprint 3
- [ ] Final review

# Analyse realite problemes Sprint 3 structure web/API/worker 2026-04-23

- [x] Relire `tasks/lessons.md`
- [x] Mettre a jour `PLANS.md` pour l'analyse
- [x] Verifier consommation reelle de `packages/shared`
- [x] Verifier matrice UI / options backend / capacites ARAMIS
- [x] Verifier deep-dives et DTO dedies
- [x] Verifier modele auth authenticated / anonymous / degraded
- [x] Classer chaque point avec impact technique reel
- [x] Final review

# Plan de correction rigoureux Sprint 3 structure web/API/worker 2026-04-23

- [x] Mettre a jour `PLANS.md` avec le plan de correction detaille
- [ ] Increment 0: inventaire verrouille des contrats, options, deep-dives, guards
- [ ] Increment 1: tests rouges et migration `packages/shared`
- [ ] Increment 2: matrice UI/backend/ARAMIS et neutralisation options non effectives
- [ ] Increment 3: auth state partage, helper de decision, guard commun
- [ ] Increment 4: DTO deep-dive dedies et page pilote
- [ ] Executer validations par increment
- [ ] Executer recherches anti-regression Sprint 3
- [ ] Final review

# TTD corrections coherence Kaggle 2026-04-09

- [x] Mettre a jour `PLANS.md` pour le chantier TTD
- [ ] TTD-K1: ecrire les tests rouges TF-IDF coherence inter-phases
- [ ] TTD-K1: ecrire le test rouge TF-IDF + subsampling Phase 1
- [ ] TTD-K2: extraire un constructeur partage de matrices baseline
- [ ] TTD-K2: rebrancher `phase1`, `phase2`, `phase3`, `phase4` sur ce helper
- [ ] TTD-K3: introduire l'imputation mediane fit/apply partagee
- [ ] TTD-K3: ajouter les tests cibles d'imputation
- [ ] Executer les checks / tests cibles
- [ ] Final review

# Audit coherence code-only ARAMIS 2026-04-09

- [x] Mettre a jour `PLANS.md` pour l'audit
- [x] Cartographier les dependances inter-modules et flux de donnees
- [x] Verifier la coherence interne des composants ML/statistiques
- [x] Verifier la coherence entre sorties/entrees des composants dependants
- [x] Verifier la coherence algorithmique des choix coexistants
- [x] Rediger uniquement les findings materiels avec references de code
- [x] Final review

# Target encoding candidat P1 fold-aware

- [x] Ajouter le plan operationnel dans `PLANS.md`
- [x] TE-A1: extraire les helpers purs de target encoding
- [x] TE-A2: ajouter un snapshot controle des colonnes categorielle brutes
- [x] TE-A3: ajouter `Transformation::TargetMean` et les parseurs associes
- [x] TE-A4: generer les candidats `target_mean(col)` en P1
- [x] TE-A5: implementer l'evaluation P1 fold-aware
- [x] TE-A6: stocker l'artefact P1 utile a P2
- [x] TE-A7: brancher la reconstruction explicite en P2
- [x] TE-A8: construire `Df` en cross-fit dans P3 et stocker les maps finals
- [x] TE-A9: appliquer les maps finals en P4 sur le CSV de soumission
- [ ] Ajouter les tests minimaux obligatoires
- [ ] Executer les gates de validation
- [ ] Final review

# Corrections revue critique 2026-03-25

- [x] Mettre a jour `PLANS.md` pour le chantier
- [x] Unifier le `PiiGuard` partage entre pipeline et proxies d'ecriture
- [x] Aligner la sanitisation Phase 4 sur la logique normative Phase 0
- [x] Rejeter les colonnes booleennes brutes manquantes en soumission
- [x] Resoudre la colonne ID de soumission par header
- [x] Ajouter ou ajuster les tests cibles
- [x] Executer `cargo fmt --check`
- [x] Executer `rtk cargo test --lib 2>&1`
- [x] Final review

# Analyse ARAMIS_Avant_Apres

- [x] Initialiser le plan de travail dans `PLANS.md`
- [x] Extraire toutes les corrections du document `ARAMIS_Avant_Apres.docx`
- [x] Mapper chaque correction au code ARAMIS et a la specification v15
- [x] Evaluer le benefice technique reel et la priorite de correction
- [x] Rediger le plan de correction detaille
- [x] Final review

# Implementation des corrections retenues

- [x] Mettre a jour `PLANS.md` pour le chantier d'implementation
- [x] EX-016: aligner les flags FFI avec le support reel des modeles
- [x] EX-021: ajouter le leakage sniffing apres Phase 0
- [x] EX-020: ajouter le vrai NDR sur cible permutee apres Phase 1
- [x] EX-023: ajouter le holdout consistency check en Phase 4
- [x] Executer `cargo fmt --check`
- [x] Executer `rtk cargo clippy -- -D warnings 2>&1`
- [x] Executer `rtk cargo test --lib 2>&1`
- [x] Executer `rtk cargo test 2>&1`
- [x] Executer `powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1`
- [x] Executer `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1`
- [x] Final review

# Audit web full-stack 2026-04-08

- [x] Mettre a jour `PLANS.md` pour l'audit
- [x] Cartographier routes, pages, composants interactifs et endpoints
- [x] Reconstituer les parcours utilisateur critiques et dependances d'etat
- [x] Verifier les contrats frontend/backend et la resynchronisation UI
- [x] Formaliser les findings avec references de code
- [x] Final review

# Corrections audit web full-stack 2026-04-08

- [x] Mettre a jour `PLANS.md` pour le chantier
- [x] WEB-A1: corriger les fuites d'etat entre upload et dataset existant
- [x] WEB-A2: rendre le parsing CSV UI robuste
- [x] WEB-A3: verrouiller les confirmations destructives
- [x] WEB-A4: rendre le hook SSE resilient et resynchronisable
- [x] WEB-A5: conserver `best_score = 0` entre API et UI
- [x] Executer les checks / tests cibles
- [x] Final review

# TDD corrections audit web restant 2026-04-08

- [x] Mettre a jour `PLANS.md` pour le chantier TDD
- [x] TDD-A1: ecrire les tests rouges AUTH-ALIGN
- [x] TDD-A1: proteger `GET /runs` et `GET /datasets`
- [x] TDD-A1: aligner la page `/runs` avec `useAuth`
- [x] TDD-A2: ecrire les tests rouges DATASET-SCHEMA
- [x] TDD-A2: exposer le schema dataset et valider `target_column`
- [x] TDD-A2: remplacer le champ libre de cible par un select controle
- [x] TDD-A3: ecrire les tests rouges RUNS-LIST
- [x] TDD-A3: corriger reprise apres erreur et tri score
- [x] TDD-A4: ecrire les tests rouges SSE-CLEANUP
- [x] TDD-A4: nettoyer correctement les connexions SSE
- [ ] Executer les checks / tests cibles
- [ ] Final review

# Corrections UX/navigation web restant 2026-04-08

- [x] Mettre a jour `PLANS.md` pour le chantier
- [x] UXW-A1: conserver `redirect` vers la destination initiale
- [x] UXW-A2: distinguer auth invalide et auth degradee
- [x] UXW-A3: aligner `/runs/create` sur le garde d'auth partage
- [x] UXW-A4: resynchroniser selection dataset et schema charge
- [x] UXW-A5: valider `test_dataset_id` avant creation du run
- [ ] Executer les checks / tests cibles
- [ ] Final review

# TDD corrections detail/auth web restant 2026-04-08

- [x] Mettre a jour `PLANS.md` pour le chantier TDD
- [ ] TDD-B1: ecrire les tests rouges DETAIL-AUTH
- [ ] TDD-B1: proteger `detail`, `results`, `phases`, `updates`
- [ ] TDD-B1: aligner la page detail sur le garde d'auth partage
- [ ] TDD-B2: rendre l'etat auth degrade non bloquant
- [ ] TDD-B3: ajouter un fallback visible si `fetchResults` echoue
- [ ] TDD-B4: separer `datasetsLoadError` de `uploadError`
- [ ] TDD-B5: masquer les actions protegees si auth non confirmee
- [ ] Executer les checks / tests cibles
- [ ] Final review

# Correction exhaustive des incoherences web/API restantes 2026-04-09

- [x] Mettre a jour `PLANS.md` pour le chantier
- [x] FIX-C1: aligner la protection des endpoints detail/download/queue avec un token worker
- [x] FIX-C2: stabiliser `useAuth` et les etats degrade/logout
- [x] FIX-C3: corriger les ecrans detail (auth, results, phases, actions)
- [x] FIX-C4: corriger les mises a jour stale et la reprise de `/runs`
- [x] FIX-C5: separer les erreurs de creation de run par flux
- [x] FIX-C6: rendre les retours/navigation deterministes
- [ ] Executer les checks / tests cibles
- [ ] Final review

# Audit statistique critique ARAMIS 2026-04-15

- [x] Mettre a jour `PLANS.md` pour l'audit
- [x] Cartographier le pipeline statistique reel (`phase0` -> `phase4`)
- [x] Verifier split/CV/permutations/corrections multiples et hypotheses d'independance
- [x] Evaluer les risques de leakage, de biais de selection et de surapprentissage automatises
- [x] Evaluer la reproductibilite et la sensibilite aux graines / petites perturbations
- [x] Definir les stress tests minimaux obligatoires
- [x] Rediger les findings classes par criticite avec preuves de code
- [x] Final review

# Plan de correction robustesse statistique ARAMIS 2026-04-15

- [x] Mettre a jour `PLANS.md` pour le plan de correction
- [x] RS-A1: corriger TF-IDF / subsampling en Phase 1
- [x] RS-A5: interdire la significativite P2 pour `f1` et `roc_auc`
- [x] RS-A6: introduire un mode `trustworthy` et ses garde-fous obligatoires
- [x] RS-A2: clarifier / restaurer une vraie couche de confirmation finale non re-utilisee
- [ ] RS-A3: remplacer le NDR par un controle nul multi-permutations obligatoire
- [ ] RS-A7: implementer la calibration permutationnelle du prefilter ou supprimer le faux contrat
- [ ] RS-A4: ajouter la selection de stabilite multi-graines / resamples
- [ ] RS-A8: exposer l'instabilite et les intervalles d'effet dans les artefacts
- [ ] Executer les validations ciblees et gates
- [ ] Final review

# Plan TDD detaille robustesse statistique ARAMIS 2026-04-15

- [x] Mettre a jour `PLANS.md` pour le plan TDD detaille
- [x] TDD-R1: tests rouges TF-IDF / subsampling P1
- [x] TDD-R1: correction minimale + refactor local
- [x] TDD-R2: tests rouges metrics P2 non supportees
- [x] TDD-R2: garde explicite + refactor local
- [x] TDD-R3: tests rouges trustworthy mode
- [x] TDD-R3: validation contractuelle + audit trust level
- [x] TDD-R4: tests rouges renommage statut P2
- [x] TDD-R4: propagation du nouveau contrat de statut
- [ ] TDD-R5: tests rouges couche de confirmation finale non re-utilisee
- [ ] TDD-R5: implementation du bloc de confirmation
- [ ] TDD-R6: tests rouges null control multi-permutations
- [ ] TDD-R6: implementation du null control empirique
- [ ] TDD-R7: tests rouges calibration permutationnelle du prefilter
- [ ] TDD-R7: implementation ou suppression du faux contrat
- [ ] TDD-R8: tests rouges selection de stabilite
- [ ] TDD-R8: implementation agregats graines / resamples
- [ ] TDD-R9: tests rouges artefacts d'instabilite
- [ ] TDD-R9: emission des nouveaux artefacts
- [ ] Executer les validations par bloc
- [ ] Final review

# Execution repo-compatible robustesse statistique ARAMIS 2026-04-16

- [x] Mettre a jour `PLANS.md` pour le plan d'execution repo-compatible
- [ ] STAT-N1-A: definir le contrat cible `nested_inference` et les nouveaux champs de config
- [ ] STAT-N1-B: ecrire les tests rouges outer/inner sans fuite de selection
- [ ] STAT-N1-C: introduire l'orchestrateur nested et rebrancher `run.rs`
- [ ] STAT-N1-D: migrer grid search, troncature et target encoding dans l'inner loop
- [ ] STAT-N1-E: faire emettre une confirmation finale exclusivement hors-echantillon
- [x] STAT-N2-A: rendre le NDR obligatoire dans la config et les gardes runtime
- [ ] STAT-N2-B: ecrire les tests rouges multi-permutations
- [x] STAT-N2-C: implementer la distribution nulle empirique et ses seuils
- [ ] STAT-N2-D: exposer les stats nulles dans `stats_audit.txt` et `final_report.txt`
- [x] STAT-N3-A: relever `repro_n_cv_seeds` par defaut et ajuster les validations
- [ ] STAT-N3-B: ecrire les tests rouges d'agregats de stabilite
- [ ] STAT-N3-C: implementer `selection_frequency` / `outer_presence_rate` / dispersion
- [ ] STAT-N3-D: exposer la stabilite dans les artefacts standard ou dedies
- [ ] STAT-N4-A: lister et centraliser les messages user-facing des rapports
- [x] STAT-N4-B: ecrire les tests rouges de vocabulaire causal interdit
- [x] STAT-N4-C: implementer le garde lexical et les reformulations non causales
- [ ] Executer les validations ciblees et gates
- [ ] Final review

# Audit coherence ML/stat code-only ARAMIS 2026-04-17

- [x] Mettre a jour `PLANS.md` pour l'audit
- [x] Cartographier les dependances entre `app`, `pipeline`, `stats`, `models`, `data`, `contract`, `io`
- [x] Reconstituer les prerequis implicites et sorties alimentees en aval
- [x] Verifier la coherence interne des composants ML/statistiques
- [x] Verifier la compatibilite inter-composants entree/sortie
- [x] Verifier la coherence algorithmique des choix coexistants
- [x] Rediger uniquement les findings materiels avec references de code
- [x] Final review

# Plan TDD corrections coherence ML/stat ARAMIS 2026-04-17

- [x] Mettre a jour `PLANS.md` pour le plan TDD
- [x] TDD-CM1: ecrire les tests rouges target encoding P1 fold-aware
- [x] TDD-CM1: retirer le target encoding global avant P1 et rebrancher P1
- [x] TDD-CM2: ecrire les tests rouges TF-IDF nested
- [x] TDD-CM2: aligner `refit_local_tfidf` sur `data_tfidf_max_features`
- [x] TDD-CM3: ecrire les tests rouges d'imputation fit/apply
- [x] TDD-CM3: rebrancher P1/P2/P3/P4 sur le contrat `feature_matrix`
- [x] TDD-CM4: ecrire les tests rouges d'agregation outer exhaustive
- [x] TDD-CM4: corriger l'agregation nested et les artefacts associes
- [ ] Executer les validations cibles
- [ ] Final review

# Execution TDD Sprint 3 complet 2026-04-23

- [x] Mettre a jour `PLANS.md` pour le chantier
- [x] TDD-A: ecrire les tests rouges contrats shared/wizard
- [x] TDD-A: migrer le wizard et le client web vers `packages/shared`
- [x] TDD-B: ecrire les tests rouges matrice UI/backend/ARAMIS
- [x] TDD-B: publier la matrice et verrouiller les presets/options supportes
- [x] TDD-C: ecrire les tests rouges guard auth centralise
- [x] TDD-C: centraliser les redirects auth et retirer les guards redondants
- [x] TDD-D: ecrire les tests rouges DTO deep-dive
- [x] TDD-D: exposer les endpoints DTO et migrer `accuracy`, `champion`, `performance`
- [x] Executer les validations TypeScript/Vitest ciblees
- [ ] Executer les recherches anti-regression Sprint 3
- [ ] Final review
