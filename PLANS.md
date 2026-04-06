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
