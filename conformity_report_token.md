## Resultat de l'analyse de conformite

### Score de conformite global : 28%
> Methode : (exigences OK Conformes) / (total exigences CDC) * 100

#### Scores par niveau de criticite
| Criticite | Conformes | Total | Taux |
|-----------|-----------|-------|------|
| CRITIQUE  | 30         | 123     | 24%  |
| MAJEURE  | 7         | 9     | 78%  |
| MINEURE  | 0         | 0     | 0%  |

---

### Tableau de couverture

| ID     | Criticite | Exigence | Statut | Commentaire |
|--------|-----------|----------|--------|-------------|
| CHK_DF_001 | CRITIQUE  | (Df contains zero Test Block rows) and | KO | Aucune occurrence dans src/. |
| CHK_DF_002 | CRITIQUE  | (row_count(Df) = n_exploration + n_validation), as defined in ?7.4.4. | KO | Aucune occurrence dans src/. |
| CHK_DF_003 | CRITIQUE  | Integration order determinism (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_DF_004 | CRITIQUE  | Freeze enforcement (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_FR_001 | CRITIQUE  | Required fields present (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_FR_002 | CRITIQUE  | Hash determinism (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_FR_003 | CRITIQUE  | Write-then-rename (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P0_001 | CRITIQUE  | Input CSV readable (ERROR): data.input_csv MUST ?tre accessible ; sinon DataValidation(FileNotFound) et exit_code=1. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P0_002 | CRITIQUE  | id_col pr?sent (ERROR): data.id_col MUST ?tre pr?sent dans l'en-t?te CSV. | KO | Aucune occurrence dans src/. |
| CHK_P0_003 | CRITIQUE  | Int?grit? de d?duplication (ERROR) : apr?s d?duplication ?4.5, aucune valeur dupliqu?e id_col ne DOIT subsister. | KO | Aucune occurrence dans src/. |
| CHK_P0_004 | CRITIQUE  | Split d?terministe (ERROR) : le split DOIT ?tre disjoint et calcul? exactement selon ?4.9 (aucune tol?rance suppl?mentaire non sp?cifi?e en ?4.9). | KO | Aucune occurrence dans src/. |
| CHK_P0_005 | CRITIQUE  | Seeds pr?sents (ERROR) : data.split.seed ET repro.seed DOIVENT ?tre pr?sents ; sinon exit_code=2. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P0_006 | CRITIQUE  | Chemins externes hors output_path (ERROR) : les chemins de fichiers externes DOIVENT satisfaire les contraintes de ?8.1/Annex B. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P0_007 | CRITIQUE  | log/ accessible en ?criture (ERROR) : output_path/log/ DOIT ?tre accessible ; sinon DiskWrite(LogDirInaccessible), exit_code=1. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P0_008 | CRITIQUE  | Exclusions de colonnes trac?es (ERROR si activ?) : si exclusion.enabled=true, la Phase 0 DOIT ?mettre des EXCLUSION_RECORD pour les colonnes exclues. | KO | Aucune occurrence dans src/. |
| CHK_P0_009 | CRITIQUE  | Sorties Phase 0 ?crites (ERROR) : la Phase 0 DOIT ?crire : splits_audit.txt, dataset_hash.txt, config_effective.toml, aramis_exclusions.txt (chemins selon Annex B). | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P1_001 | CRITIQUE  | Acc?s aux blocs (ERROR) : l'acc?s aux blocs Validation et Test DOIT ?tre INTERDIT. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P1_002 | CRITIQUE  | Faisabilit? CV (ERROR) : cv.kfold DOIT ?tre ? 2 et chaque fold DOIT avoir ? 1 ligne ; le traitement des s?ries temporelles DOIT suivre la r?gle time-series si applicable. | KO | Aucune occurrence dans src/. |
| CHK_P1_003 | CRITIQUE  | Couverture delta_cv (ERROR) : delta_cv(m) DOIT ?tre calcul? pour TOUS les m ? M(search_level, task_kind) selon ?9.2. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P1_004 | CRITIQUE  | S?lection de model* (ERROR) : model* DOIT ?tre s?lectionn? selon ?9.7 (argmax + ?_model tie-break). | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P1_005 | CRITIQUE  | Sch?ma phase1_candidates.txt (ERROR) : phase1_candidates.txt DOIT contenir uniquement delta_cv(model*) et NE DOIT PAS contenir model_name. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P1_006 | CRITIQUE  | Canal de propagation de model* (ERROR) : la propagation de model* DOIT suivre ?9.7 (source unique de v?rit?). | KO | Aucune occurrence dans src/. |
| CHK_P1_007 | CRITIQUE  | R?gle de r?tention (ERROR) : un candidat DOIT ?tre retenu si et seulement si delta_cv(model*) ? phase1.delta_min (Convention P3). | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P1_008 | CRITIQUE  | Interdictions (ERROR) : le calcul Wilcoxon DOIT ?tre INTERDIT et aucune p-value NE DOIT appara?tre dans phase1_candidates.txt. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P1_009 | CRITIQUE  | Trace d'exclusion (ERROR si activ?) : si exclusion.enabled=true, les candidats ?limin?s DOIVENT ?mettre EXCLUSION_RECORD(critere=PHAS | KO | Aucune occurrence dans src/. |
| CHK_P2_001 | CRITIQUE  | Acc?s au bloc Test INTERDIT (ERROR) : voir ?5.4.1 et les r?gles d'acc?s aux blocs de la Partie IV/Partie V. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P2_002 | CRITIQUE  | Aucune re-s?lection de model* (ERROR) : voir ?5.4 (et propagation de model* en ?9.7). | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P2_003 | CRITIQUE  | Stricte conformit? sch?ma phase2_results.csv (ERROR) : voir ?6.1 (12 colonnes, ordre fixe). | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P2_004 | CRITIQUE  | Stricte conformit? r?gle de d?cision (ERROR) : voir ?6.2 (r?gle de d?cision unique). | KO | Aucune occurrence dans src/. |
| CHK_P2_005 | CRITIQUE  | Contenu minimum stats_audit.txt (ERROR) : voir ?8.3. | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P2_PROBA_001 | CRITIQUE  | Disponibilit? et validit? des sorties de probabilit? (ERROR) : voir ?9.11 (contrat predict_proba) et ?5.4.3 (d?finitions d'erreur par ligne). | KO | Aucune occurrence dans src/. |
| CHK_P3_001 | CRITIQUE  | Model propagation (ERROR) | OK | Pr?sence explicite dans le code source/tests. |
| CHK_P3_002 | CRITIQUE  | No model re-selection (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P3_003 | CRITIQUE  | Score convention (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P3_010 | CRITIQUE  | sources_removed computed for each FINAL_REPLACE (ERROR) | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| CHK_P3_011 | CRITIQUE  | Conflict graph built (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P3_012 | CRITIQUE  | Conflict resolution enforces one retained per component (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P3_013 | CRITIQUE  | Exclusion records for non-retained replacements (ERROR if enabled / INFO if disabled) | KO | Aucune occurrence dans src/. |
| CHK_P4_001 | CRITIQUE  | Df schema consistency (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P4_002 | CRITIQUE  | No leakage from Test (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P4_010 | CRITIQUE  | Training uses Df only (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P4_011 | CRITIQUE  | Model selection scope (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P4_012 | CRITIQUE  | Reproducibility controls (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P4_020 | CRITIQUE  | Evaluation dataset disclosure (ERROR) | KO | Aucune occurrence dans src/. |
| CHK_P4_021 | CRITIQUE  | Test block evaluation (optional, strictly isolated) (ERROR on misuse) | KO | Aucune occurrence dans src/. |
| E1 | CRITIQUE  | if applicable) whose hash differs and report its filename as first_diff_artifact=<filename>. The TNR Runner MUST NOT attempt to store diff content or artefact copies in any output path (the closed artefact list of Annex B is strictly respected; no additional files). The difference is reported solely through tnr.output_log and aramis_audit.txt. | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| E2 | CRITIQUE  | | exclusion.output_csv | OUTSIDE output_path/ | Excl. Phase | If exclusion.enabled=true | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| E3 | CRITIQUE  | ) is written ONLY if tnr.output_log is a non-empty string in the TOML configuration. It MUST be written outside output_path/ (enforced at config validation time, exit=2 if violated). It MUST be written atomically using the Write-Then-Rename procedure (?8.2): write to <path>.tmp, then std::fs::rename. Three retry attempts (100/200/400 ms). Failure triggers FeError::DiskWrite(AtomicRenameFailed),-> | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| E4 | CRITIQUE  | , Annex B) MUST also be written through ArtefactProxy or through a dedicated ExternalArtefactProxy with equivalent atomic-write and PII-check enforcement. Source: Annex B, ?13.1. | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_CAND_ | CRITIQUE  | *, | KO | Aucune occurrence dans src/. |
| INV_CAND_001 | CRITIQUE  | | Candidate count c ? max_candidates (else fallback/stop) | WARN/ERR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_CAND_002 | CRITIQUE  | | The set of feature candidates entering Phase 2 is a strict subset of Phase 1 output candidates; no feature may enter Phase 2 that was not produced by Phase 1 (?11.6) | ERROR | 1 | OK | Pr?sence explicite dans le code source/tests. |
| INV_DF_001 | CRITIQUE  | verification MUST be executed at the end of Phase 3 immediately after Df is constructed and before any Phase 4 action. | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| INV_EXCL_ | CRITIQUE  | *, and any other INV_* flagged as statistical) is an assertion that MUST always hold if the pipeline is operating on coherent data with a correct implementation. A violation does not indicate a user error: it signals that ARAMIS is manipulating incoherent intermediate data. Continuing execution after such a violation would produce silently corrupt results. This section establishes the-> | KO | Aucune occurrence dans src/. |
| INV_EXCL_001 | CRITIQUE  | | Row count in exclusion.output_csv with decision=CONFIRMED equals the number of CONFIRMED decisions recorded in the Phase 2 decision log; a mismatch indicates data corruption in the output pipeline (?11.6) | ERROR | 1 | KO | Aucune occurrence dans src/. |
| INV_FEATURES_001 | CRITIQUE  | | At least p_min exploitable features after cleaning | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_INPUT_001 | CRITIQUE  | | INV | P0 | ERROR | 1 | ?11.3 | aramis_errors.txt | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_LEAK_001 | CRITIQUE  | | No selection statistic reads Validation/Test | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_METRIC_001 | CRITIQUE  | | Requested metric compatible with target type | ERROR | 2 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_NUMERIC_001 | CRITIQUE  | | No NaN/Inf in final model input matrices | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_ONEHOT_001 | CRITIQUE  | | One-hot: cardinality ? onehot_max_unique (else TF-IDF) | WARN | ? | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_OUTPUT_001 | CRITIQUE  | | Annex B artefacts written successfully + paths logged | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_PHASE1_001 | CRITIQUE  | | Phase 1 produces at least 1 candidate if expected | WARN | ? | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_PHASE2_001 | CRITIQUE  | | Phase 2: sample size sufficient for Wilcoxon | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_ROWS_001 | CRITIQUE  | | INV | P0 | ERROR | 1 | ?11.3 | aramis_errors.txt | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_SCHEMA_001 | CRITIQUE  | | Required columns present (id_col, target) | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_SCORE_ | CRITIQUE  | *, | KO | Aucune occurrence dans src/. |
| INV_SCORE_001 | CRITIQUE  | | All cross-validation scores produced during Phase 1 and Phase 2 are finite real numbers (no NaN, no +Inf, no -Inf); a non-finite score indicates a model training or metric computation failure (?11.6) | ERROR | 1 | OK | Pr?sence explicite dans le code source/tests. |
| INV_SPLIT_001 | CRITIQUE  | ), a verifiable condition, an explicit message, and the observed values useful for diagnosis. On failure: immediate halt (fail-fast) + appropriate exit code + log entry (format ?2.6). | OK | Pr?sence explicite dans le code source/tests. |
| INV_SPLIT_002 | CRITIQUE  | | Proportions and sizes conform to ?4.9 rules | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_STAT_ | CRITIQUE  | *, | KO | Aucune occurrence dans src/. |
| INV_STAT_001 | CRITIQUE  | ); (b) a human-readable description of the expected condition; (c) the observed value(s) that violated it (e.g., p_value=-0.003, observed at feature_idx=42); (d) the pipeline phase and step where the violation was detected; (e) a concrete diagnostic HINT field explaining the most likely root cause and the corrective action. Context values MUST use sanitized names only ? never original column-> | OK | Pr?sence explicite dans le code source/tests. |
| INV_STAT_002 | CRITIQUE  | | After BH correction, every adjusted p-value satisfies p_adj >= p_raw; a violation indicates a Benjamini-Hochberg implementation bug (?11.6) | ERROR | 1 | OK | Pr?sence explicite dans le code source/tests. |
| INV_TARGET_001 | CRITIQUE  | | Target without excessive missingness (configurable threshold) | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_TARGET_002 | CRITIQUE  | | Target not constant (k >= 2 distinct values) | ERROR | 1 | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| INV_TYPES_001 | CRITIQUE  | | Conversions (num/cat) without abnormal failure rate | WARN | ? | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| R-AD-01 | CRITIQUE  | A trait models::plugin::ModelPlugin MUST define exactly the members listed in ?9.11: model_name, task_kind_supported, default_hyperparams, search_space (optional), fit(), predict(), predict_proba() (classification only), score(), requirements. No pipeline module MUST call any model-specific method outside this interface. Source: ?9.11. | OK | Pr?sence explicite dans le code source/tests. |
| R-AD-02 | CRITIQUE  | Each concrete model (LinearRegression, RidgeRegression, DecisionTree, LogisticRegression) MUST be wrapped in an Adapter struct implementing ModelPlugin. The Adapter MUST translate ModelPlugin calls to the concrete model?s native API without exposing internal types. Source: ?9.11. | KO | Aucune occurrence dans src/. |
| R-AD-03 | CRITIQUE  | If a concrete model?s requirements are not met for a given dataset, the Adapter MUST return a ModelPlugin::skip() result (not a panic). The pipeline MUST log this as a SKIPPED model entry in aramis_audit.txt. Source: ?9.11. | OK | Pr?sence explicite dans le code source/tests. |
| R-AD-04 | CRITIQUE  | predict_proba() MUST be exposed only for classification tasks. For regression tasks, calling predict_proba() through the Adapter MUST return an immediate FeError::ContractViolation. Source: ?9.11. | OK | Pr?sence explicite dans le code source/tests. |
| R-AD-05 | CRITIQUE  | The Adapter MUST enforce the probability constraints of ?9.11: Binary predict_proba returns exactly one value in [0,1]; Multiclass returns a vector whose row-wise sum equals 1 ? 1e?6. Source: ?9.11. | OK | Pr?sence explicite dans le code source/tests. |
| R-AD-06 | CRITIQUE  | model_name returned by the Adapter MUST be the stable string identifier registered in ModelRegistry. It MUST NOT vary between runs. Source: ?9.11, ?9.3. | KO | Aucune occurrence dans src/. |
| R-AD-07 | CRITIQUE  | Adding a new model to ARAMIS MUST require only: (1) implement ModelPlugin, (2) write an Adapter, (3) register in ModelRegistry. No pipeline core code MUST change. Source: ?9.11. | KO | Aucune occurrence dans src/. |
| R-AF-01 | CRITIQUE  | A trait models::sets::ModelSetFactory MUST be the single entry point for constructing the model ensemble M for any phase. No phase module MUST hard-code a model list or grid. Source: ?9.2, ?9.7. | KO | Aucune occurrence dans src/. |
| R-AF-02 | CRITIQUE  | ModelSetFactory::build(search_level, task_kind) MUST return the exact ensemble M defined in ?9.2 (one model for light, two for standard, four for advanced) with the hyperparameter grids from Annex D. Any deviation is a contractual violation. Source: ?9.2, Annex D. | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| R-AF-03 | CRITIQUE  | For search_level=light, ModelSetFactory MUST return a single-element ensemble with no grid (grid search logged as GRID_SEARCH SKIPPED per ?9.12). Source: ?9.12. | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| R-AF-04 | CRITIQUE  | ModelSetFactory MUST use the ModelRegistry (models/registry.rs) as its source of model implementations. Adding a new model MUST require only registry registration, not factory code changes. Source: ?9.11. | KO | Aucune occurrence dans src/. |
| R-AF-05 | CRITIQUE  | ModelSetFactory MUST enforce task_kind gating: LogisticRegression MUST only be included in the ensemble when task_kind=Binary AND search_level=advanced. Any violation MUST raise FeError::ConfigInvalid. Source: ?9.2. | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| R-AF-06 | CRITIQUE  | The factory MUST be called once per pipeline run, at the start of Phase 1, and the resulting ensemble MUST be reused by Phases 1, 2, 3, and 4 without re-instantiation. Source: ?5.3, ?9.7. | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| R-AF-07 | CRITIQUE  | ModelSetFactory MUST NOT perform any computation on training data; it only constructs typed structs. Determinism of the factory output is guaranteed by the (search_level, task_kind) inputs being deterministic config values. Source: ?9.2. | KO | Aucune occurrence dans src/. |
| R-CM-01 | CRITIQUE  | The ARAMIS entry point (main.rs) MUST parse CLI arguments into exactly one of three variants: Command::FormA { config_path }, Command::FormB { config_path }, or Command::Invalid { reason }. Any other flag combination MUST produce Command::Invalid. Source: ?2.1. | KO | Aucune occurrence dans src/. |
| R-CM-02 | CRITIQUE  | Command::Invalid MUST be executed by raising FeError::ForbiddenParam and exiting with exit_code=64 before any TOML is read. No file MUST be created in this case. Source: ?2.1, ?2.5. | KO | Aucune occurrence dans src/. |
| R-CM-03 | CRITIQUE  | Command::FormA::execute() MUST invoke the PipelineRunner template method (?16.2) and return the pipeline exit code (0, 1, or 2 per ?2.5). Source: ?2.1, ?2.5. | KO | Aucune occurrence dans src/. |
| R-CM-04 | CRITIQUE  | Command::FormB::execute() MUST validate the TOML configuration file against the 39-key schema (Annex A) and write the result to <config>.validate.txt (artefact | KO | Aucune occurrence dans src/. |
| R-CM-05 | CRITIQUE  | Command::FormB::execute() MUST return exit_code=0 for valid TOML, exit_code=2 for invalid TOML. Source: ?2.2. | KO | Aucune occurrence dans src/. |
| R-CM-06 | CRITIQUE  | No Command variant MUST write to stdout or stderr. The Command execution result MUST be expressed solely through exit_code and files. Source: ?1.2 (Non-Interactivity). | KO | Aucune occurrence dans src/. |
| R-CM-07 | CRITIQUE  | The Command enum MUST be exhaustive and match-covered at the call site in main.rs so that adding a new invocation form in the future requires an explicit code change (compiler-enforced). Source: ?2.1. | KO | Aucune occurrence dans src/. |
| R-FA-01 | CRITIQUE  | A type app::facade::PipelineFacade MUST be the sole object passed to each phase hook by the PipelineRunner template method. Phases MUST obtain all subsystem access through PipelineFacade and MUST NOT hold direct references to subsystems. Source: ?9.5. | KO | Aucune occurrence dans src/. |
| R-FA-02 | CRITIQUE  | PipelineFacade MUST expose artefact writing only through ArtefactProxy (?16.3), ensuring Proxy enforcement applies automatically to all phase code. Source: ?8.2, Annex B. | KO | Aucune occurrence dans src/. |
| R-FA-03 | CRITIQUE  | PipelineFacade MUST expose dataset access through a typed DatasetView that enforces block-access restrictions: a Phase 1 DatasetView MUST NOT allow reads from the Validation or Test blocks. Source: ?5.3, ?5.10. | KO | Aucune occurrence dans src/. |
| R-FA-04 | CRITIQUE  | PipelineFacade MUST expose the ModelSetFactory (?16.4) and ModelRegistry so that phases can obtain the model ensemble without duplicating selection logic. Source: ?9.7. | KO | Aucune occurrence dans src/. |
| R-FA-05 | CRITIQUE  | PipelineFacade MUST expose contract::determinism helpers (stable sort, BTreeMap wrappers, float serialisation with {:.15e}) so that phases use a single, shared implementation of all determinism rules. Source: ?9.3. | KO | Aucune occurrence dans src/. |
| R-FA-06 | CRITIQUE  | PipelineFacade MUST expose the error-logging and audit-logging interfaces so that phases produce consistently formatted 7-field error records and STEP_NAME audit tokens. Source: ?2.6, ?10.5. | KO | Aucune occurrence dans src/. |
| R-FA-07 | CRITIQUE  | PipelineFacade MUST NOT expose raw file handles or std::fs primitives to phase code. Any filesystem operation outside ArtefactProxy is forbidden at the phase API level. Source: ?8.2, ?11.3. | KO | Aucune occurrence dans src/. |
| R-FA-08 | CRITIQUE  | PipelineFacade MUST be constructed once per run by PipelineRunner and MUST NOT be cloneable or passable across thread boundaries (to prevent uncontrolled parallelism at the phase level). Source: ?9.4. | KO | Aucune occurrence dans src/. |
| R-PX-01 | CRITIQUE  | A type io::fs_policy::ArtefactProxy MUST be the sole entry point through which pipeline code creates or writes files inside output_path/ and output_path/log/. No pipeline module MUST directly call std::fs::File::create or std::fs::write for artefacts. Source: ?8.2, Annex B. | OK | Pr?sence explicite dans le code source/tests. |
| R-PX-02 | CRITIQUE  | ArtefactProxy MUST maintain an internal registry initialised from contract::artefacts (Annex B, artefact IDs #1?#17). Any write request for a path not in this registry MUST be rejected with FeError::ForbiddenArtefact, exit=1, before any byte is written. Source: Annex B, ?11.3. | OK | Pr?sence explicite dans le code source/tests. |
| R-PX-03 | CRITIQUE  | Every call to ArtefactProxy::write(artefact_id, content) MUST internally execute the write-then-rename procedure: write to <path>.tmp, then std::fs::rename, with three retry attempts at 100/200/400 ms. Source: ?8.2. | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| R-PX-04 | CRITIQUE  | On retry exhaustion, ArtefactProxy MUST raise FeError::DiskWrite(AtomicRenameFailed) and the pipeline MUST halt with exit=1. No .tmp file MAY persist after any run. Source: ?8.2. | KO | Aucune occurrence dans src/. |
| R-PX-05 | CRITIQUE  | External artefacts ( | KO | Aucune occurrence dans src/. |
| R-PX-06 | CRITIQUE  | ArtefactProxy MUST apply the PII policy check (contract::pii) before writing any artefact: any content containing an original (pre-sanitization) column name MUST be rejected with FeError::PIIViolation. Source: ?13.1. | OK | Pr?sence explicite dans le code source/tests. |
| R-PX-07 | CRITIQUE  | ArtefactProxy MUST NOT buffer writes across multiple calls to the same artefact_id. Each call produces a complete atomic file replacement. Source: ?8.2. | OK | Pr?sence explicite dans le code source/tests. |
| R-PX-08 | CRITIQUE  | After a successful run, ArtefactProxy MUST record the SHA-256 of each written artefact in-memory so that run_manifest.txt can include hashes of all Annex B artefacts. This MUST NOT introduce new artefacts. Source: ?5.1 step 8, Annex B #17. | OK | Pr?sence explicite dans le code source/tests. |
| R-TM-01 | CRITIQUE  | The type app::run::PipelineRunner MUST implement a single run() method that executes the eight ordered steps of ?5.1 in the exact sequence defined there. No phase MAY be reordered or omitted by a caller. Source: ?5.1. | WARN | Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente. |
| R-TM-02 | CRITIQUE  | The abstract hook methods execute_phase0(), execute_prefilter(), execute_phase1(), execute_phase2(), execute_phase3(), execute_phase4(), execute_exclusion(), execute_tnr() MUST each be called by the template run() method in that order. Each hook MUST return a PhaseResult that either allows progression or triggers a fail-fast halt. Source: ?5.1, ?11.5. | KO | Aucune occurrence dans src/. |
| R-TM-03 | CRITIQUE  | The gating invariant MUST be enforced inside the template method: if any mandatory phase returns PhaseResult::Fatal, the template MUST call contract::errors::FeError and halt with the appropriate exit_code before invoking any subsequent hook. Source: ?11.5. | KO | Aucune occurrence dans src/. |
| R-TM-04 | CRITIQUE  | Optional phases (pre-filter, Phase 4, Exclusion, TNR Runner) MUST be represented as enabled/skipped hooks inside the same template method. A SKIPPED step MUST log one aramis_audit.txt entry per ?10.5 (STEP_NAME SKIPPED). Source: ?5.1, ?5.10, ?10.5. | KO | Aucune occurrence dans src/. |
| R-TM-05 | CRITIQUE  | The template run() method MUST NOT perform any computation directly. All computation MUST be delegated to the respective phase hook. The template is responsible only for ordering, gating, and resource setup/teardown (io::manifest start/end, audit_log start/end). Source: ?5.1. | KO | Aucune occurrence dans src/. |
| R-TM-06 | CRITIQUE  | The implementation of each phase hook MUST NOT modify the execution order of any other phase hook. Phase hooks MUST be independent of one another except through the in-memory state explicitly permitted by the specification (e.g., BTreeMap<CandidateId, ModelName> for model* propagation). Source: ?5.3, ?9.7. | KO | Aucune occurrence dans src/. |
| R-TM-07 | CRITIQUE  | The template method MUST enforce the Exploration-only restriction: no phase hook before phase2 MAY read the Validation or Test blocks. Source: ?5.3, ?5.10. | KO | Aucune occurrence dans src/. |
| TNR-ARB-14 | CRITIQUE  | ). | KO | Aucune occurrence dans src/. |
| TNR-ERR-02 | CRITIQUE  | verifies this format. | KO | Aucune occurrence dans src/. |
| TNR-WARN-09 | CRITIQUE  | . | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| W-01 | MAJEURE  | is emitted exactly once per run at the point of inference, regardless of whether it is triggered by the >20 unique values condition or by the continuity heuristic override. | OK | Pr?sence explicite dans le code source/tests. |
| W-02 | MAJEURE  | | Datetime column without timezone | Assumed UTC + WARN | OK | Pr?sence explicite dans le code source/tests. |
| W-03 | MAJEURE  | | N < 200 ? reduced split ratios applied | Exploration=70%, Val=15%, Test=15% | OK | Pr?sence explicite dans le code source/tests. |
| W-04 | MAJEURE  | | Categorical column > onehot_max_unique ? TF-IDF | WARN in aramis_audit.txt | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |
| W-06 | MAJEURE  | | Inf / -Inf detected in CSV | Converted to internal NaN + WARN | OK | Pr?sence explicite dans le code source/tests. |
| W-07 | MAJEURE  | is emitted in aramis_audit.txt, and an EXCLUSION_RECORD(critere=DATA_DUPLICATE_ID) is created if exclusion.enabled=true. If the BTreeSet exceeds 80% of available RAM, FeError::InsufficientMemory (exit=1) is raised. Deduplication occurs AFTER column sanitization, BEFORE partitioning. | OK | Pr?sence explicite dans le code source/tests. |
| W-08 | MAJEURE  | ). All datetime values with explicit timezone information are converted to UTC before storage as f64. Datetime values without timezone are assumed UTC (WARN | OK | Pr?sence explicite dans le code source/tests. |
| W-09 | MAJEURE  | ). The pipeline continues execution after a WARN. See ?5.7 for the complete table. | OK | Pr?sence explicite dans le code source/tests. |
| W-10 | MAJEURE  | | pipeline.search_level=light AND n_exploration < 100 | WARN in aramis_audit.txt ? emitted exactly once at Phase 1 start | WARN | Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee. |

---

### Ecarts prioritaires (CDC -> Code)
*Classes par criticite decroissante - uniquement les statuts WARN et KO*

** CRITIQUE - Impact direct sur les previsions du fichier de soumission**
- [CHK_DF_001] (Df contains zero Test Block rows) and - Aucune occurrence dans src/.
- [CHK_DF_002] (row_count(Df) = n_exploration + n_validation), as defined in ?7.4.4. - Aucune occurrence dans src/.
- [CHK_DF_003] Integration order determinism (ERROR) - Aucune occurrence dans src/.
- [CHK_DF_004] Freeze enforcement (ERROR) - Aucune occurrence dans src/.
- [CHK_FR_001] Required fields present (ERROR) - Aucune occurrence dans src/.
- [CHK_FR_002] Hash determinism (ERROR) - Aucune occurrence dans src/.
- [CHK_FR_003] Write-then-rename (ERROR) - Aucune occurrence dans src/.
- [CHK_P0_002] id_col pr?sent (ERROR): data.id_col MUST ?tre pr?sent dans l'en-t?te CSV. - Aucune occurrence dans src/.
- [CHK_P0_003] Int?grit? de d?duplication (ERROR) : apr?s d?duplication ?4.5, aucune valeur dupliqu?e id_col ne DOIT subsister. - Aucune occurrence dans src/.
- [CHK_P0_004] Split d?terministe (ERROR) : le split DOIT ?tre disjoint et calcul? exactement selon ?4.9 (aucune tol?rance suppl?mentaire non sp?cifi?e en ?4.9). - Aucune occurrence dans src/.
- [CHK_P0_008] Exclusions de colonnes trac?es (ERROR si activ?) : si exclusion.enabled=true, la Phase 0 DOIT ?mettre des EXCLUSION_RECORD pour les colonnes exclues. - Aucune occurrence dans src/.
- [CHK_P1_002] Faisabilit? CV (ERROR) : cv.kfold DOIT ?tre ? 2 et chaque fold DOIT avoir ? 1 ligne ; le traitement des s?ries temporelles DOIT suivre la r?gle time-series si applicable. - Aucune occurrence dans src/.
- [CHK_P1_006] Canal de propagation de model* (ERROR) : la propagation de model* DOIT suivre ?9.7 (source unique de v?rit?). - Aucune occurrence dans src/.
- [CHK_P1_009] Trace d'exclusion (ERROR si activ?) : si exclusion.enabled=true, les candidats ?limin?s DOIVENT ?mettre EXCLUSION_RECORD(critere=PHAS - Aucune occurrence dans src/.
- [CHK_P2_004] Stricte conformit? r?gle de d?cision (ERROR) : voir ?6.2 (r?gle de d?cision unique). - Aucune occurrence dans src/.
- [CHK_P2_PROBA_001] Disponibilit? et validit? des sorties de probabilit? (ERROR) : voir ?9.11 (contrat predict_proba) et ?5.4.3 (d?finitions d'erreur par ligne). - Aucune occurrence dans src/.
- [CHK_P3_002] No model re-selection (ERROR) - Aucune occurrence dans src/.
- [CHK_P3_003] Score convention (ERROR) - Aucune occurrence dans src/.
- [CHK_P3_010] sources_removed computed for each FINAL_REPLACE (ERROR) - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [CHK_P3_011] Conflict graph built (ERROR) - Aucune occurrence dans src/.
- [CHK_P3_012] Conflict resolution enforces one retained per component (ERROR) - Aucune occurrence dans src/.
- [CHK_P3_013] Exclusion records for non-retained replacements (ERROR if enabled / INFO if disabled) - Aucune occurrence dans src/.
- [CHK_P4_001] Df schema consistency (ERROR) - Aucune occurrence dans src/.
- [CHK_P4_002] No leakage from Test (ERROR) - Aucune occurrence dans src/.
- [CHK_P4_010] Training uses Df only (ERROR) - Aucune occurrence dans src/.
- [CHK_P4_011] Model selection scope (ERROR) - Aucune occurrence dans src/.
- [CHK_P4_012] Reproducibility controls (ERROR) - Aucune occurrence dans src/.
- [CHK_P4_020] Evaluation dataset disclosure (ERROR) - Aucune occurrence dans src/.
- [CHK_P4_021] Test block evaluation (optional, strictly isolated) (ERROR on misuse) - Aucune occurrence dans src/.
- [E1] if applicable) whose hash differs and report its filename as first_diff_artifact=<filename>. The TNR Runner MUST NOT attempt to store diff content or artefact copies in any output path (the closed artefact list of Annex B is strictly respected; no additional files). The difference is reported solely through tnr.output_log and aramis_audit.txt. - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [E2] | exclusion.output_csv | OUTSIDE output_path/ | Excl. Phase | If exclusion.enabled=true - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [E3] ) is written ONLY if tnr.output_log is a non-empty string in the TOML configuration. It MUST be written outside output_path/ (enforced at config validation time, exit=2 if violated). It MUST be written atomically using the Write-Then-Rename procedure (?8.2): write to <path>.tmp, then std::fs::rename. Three retry attempts (100/200/400 ms). Failure triggers FeError::DiskWrite(AtomicRenameFailed),-> - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [E4] , Annex B) MUST also be written through ArtefactProxy or through a dedicated ExternalArtefactProxy with equivalent atomic-write and PII-check enforcement. Source: Annex B, ?13.1. - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_CAND_] *, - Aucune occurrence dans src/.
- [INV_CAND_001] | Candidate count c ? max_candidates (else fallback/stop) | WARN/ERR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_DF_001] verification MUST be executed at the end of Phase 3 immediately after Df is constructed and before any Phase 4 action. - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [INV_EXCL_] *, and any other INV_* flagged as statistical) is an assertion that MUST always hold if the pipeline is operating on coherent data with a correct implementation. A violation does not indicate a user error: it signals that ARAMIS is manipulating incoherent intermediate data. Continuing execution after such a violation would produce silently corrupt results. This section establishes the-> - Aucune occurrence dans src/.
- [INV_EXCL_001] | Row count in exclusion.output_csv with decision=CONFIRMED equals the number of CONFIRMED decisions recorded in the Phase 2 decision log; a mismatch indicates data corruption in the output pipeline (?11.6) | ERROR | 1 - Aucune occurrence dans src/.
- [INV_FEATURES_001] | At least p_min exploitable features after cleaning | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_INPUT_001] | INV | P0 | ERROR | 1 | ?11.3 | aramis_errors.txt - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_LEAK_001] | No selection statistic reads Validation/Test | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_METRIC_001] | Requested metric compatible with target type | ERROR | 2 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_NUMERIC_001] | No NaN/Inf in final model input matrices | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_ONEHOT_001] | One-hot: cardinality ? onehot_max_unique (else TF-IDF) | WARN | ? - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_OUTPUT_001] | Annex B artefacts written successfully + paths logged | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_PHASE1_001] | Phase 1 produces at least 1 candidate if expected | WARN | ? - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_PHASE2_001] | Phase 2: sample size sufficient for Wilcoxon | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_ROWS_001] | INV | P0 | ERROR | 1 | ?11.3 | aramis_errors.txt - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_SCHEMA_001] | Required columns present (id_col, target) | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_SCORE_] *, - Aucune occurrence dans src/.
- [INV_SPLIT_002] | Proportions and sizes conform to ?4.9 rules | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_STAT_] *, - Aucune occurrence dans src/.
- [INV_TARGET_001] | Target without excessive missingness (configurable threshold) | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_TARGET_002] | Target not constant (k >= 2 distinct values) | ERROR | 1 - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [INV_TYPES_001] | Conversions (num/cat) without abnormal failure rate | WARN | ? - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [R-AD-02] Each concrete model (LinearRegression, RidgeRegression, DecisionTree, LogisticRegression) MUST be wrapped in an Adapter struct implementing ModelPlugin. The Adapter MUST translate ModelPlugin calls to the concrete model?s native API without exposing internal types. Source: ?9.11. - Aucune occurrence dans src/.
- [R-AD-06] model_name returned by the Adapter MUST be the stable string identifier registered in ModelRegistry. It MUST NOT vary between runs. Source: ?9.11, ?9.3. - Aucune occurrence dans src/.
- [R-AD-07] Adding a new model to ARAMIS MUST require only: (1) implement ModelPlugin, (2) write an Adapter, (3) register in ModelRegistry. No pipeline core code MUST change. Source: ?9.11. - Aucune occurrence dans src/.
- [R-AF-01] A trait models::sets::ModelSetFactory MUST be the single entry point for constructing the model ensemble M for any phase. No phase module MUST hard-code a model list or grid. Source: ?9.2, ?9.7. - Aucune occurrence dans src/.
- [R-AF-02] ModelSetFactory::build(search_level, task_kind) MUST return the exact ensemble M defined in ?9.2 (one model for light, two for standard, four for advanced) with the hyperparameter grids from Annex D. Any deviation is a contractual violation. Source: ?9.2, Annex D. - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [R-AF-03] For search_level=light, ModelSetFactory MUST return a single-element ensemble with no grid (grid search logged as GRID_SEARCH SKIPPED per ?9.12). Source: ?9.12. - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [R-AF-04] ModelSetFactory MUST use the ModelRegistry (models/registry.rs) as its source of model implementations. Adding a new model MUST require only registry registration, not factory code changes. Source: ?9.11. - Aucune occurrence dans src/.
- [R-AF-05] ModelSetFactory MUST enforce task_kind gating: LogisticRegression MUST only be included in the ensemble when task_kind=Binary AND search_level=advanced. Any violation MUST raise FeError::ConfigInvalid. Source: ?9.2. - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [R-AF-06] The factory MUST be called once per pipeline run, at the start of Phase 1, and the resulting ensemble MUST be reused by Phases 1, 2, 3, and 4 without re-instantiation. Source: ?5.3, ?9.7. - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [R-AF-07] ModelSetFactory MUST NOT perform any computation on training data; it only constructs typed structs. Determinism of the factory output is guaranteed by the (search_level, task_kind) inputs being deterministic config values. Source: ?9.2. - Aucune occurrence dans src/.
- [R-CM-01] The ARAMIS entry point (main.rs) MUST parse CLI arguments into exactly one of three variants: Command::FormA { config_path }, Command::FormB { config_path }, or Command::Invalid { reason }. Any other flag combination MUST produce Command::Invalid. Source: ?2.1. - Aucune occurrence dans src/.
- [R-CM-02] Command::Invalid MUST be executed by raising FeError::ForbiddenParam and exiting with exit_code=64 before any TOML is read. No file MUST be created in this case. Source: ?2.1, ?2.5. - Aucune occurrence dans src/.
- [R-CM-03] Command::FormA::execute() MUST invoke the PipelineRunner template method (?16.2) and return the pipeline exit code (0, 1, or 2 per ?2.5). Source: ?2.1, ?2.5. - Aucune occurrence dans src/.
- [R-CM-04] Command::FormB::execute() MUST validate the TOML configuration file against the 39-key schema (Annex A) and write the result to <config>.validate.txt (artefact - Aucune occurrence dans src/.
- [R-CM-05] Command::FormB::execute() MUST return exit_code=0 for valid TOML, exit_code=2 for invalid TOML. Source: ?2.2. - Aucune occurrence dans src/.
- [R-CM-06] No Command variant MUST write to stdout or stderr. The Command execution result MUST be expressed solely through exit_code and files. Source: ?1.2 (Non-Interactivity). - Aucune occurrence dans src/.
- [R-CM-07] The Command enum MUST be exhaustive and match-covered at the call site in main.rs so that adding a new invocation form in the future requires an explicit code change (compiler-enforced). Source: ?2.1. - Aucune occurrence dans src/.
- [R-FA-01] A type app::facade::PipelineFacade MUST be the sole object passed to each phase hook by the PipelineRunner template method. Phases MUST obtain all subsystem access through PipelineFacade and MUST NOT hold direct references to subsystems. Source: ?9.5. - Aucune occurrence dans src/.
- [R-FA-02] PipelineFacade MUST expose artefact writing only through ArtefactProxy (?16.3), ensuring Proxy enforcement applies automatically to all phase code. Source: ?8.2, Annex B. - Aucune occurrence dans src/.
- [R-FA-03] PipelineFacade MUST expose dataset access through a typed DatasetView that enforces block-access restrictions: a Phase 1 DatasetView MUST NOT allow reads from the Validation or Test blocks. Source: ?5.3, ?5.10. - Aucune occurrence dans src/.
- [R-FA-04] PipelineFacade MUST expose the ModelSetFactory (?16.4) and ModelRegistry so that phases can obtain the model ensemble without duplicating selection logic. Source: ?9.7. - Aucune occurrence dans src/.
- [R-FA-05] PipelineFacade MUST expose contract::determinism helpers (stable sort, BTreeMap wrappers, float serialisation with {:.15e}) so that phases use a single, shared implementation of all determinism rules. Source: ?9.3. - Aucune occurrence dans src/.
- [R-FA-06] PipelineFacade MUST expose the error-logging and audit-logging interfaces so that phases produce consistently formatted 7-field error records and STEP_NAME audit tokens. Source: ?2.6, ?10.5. - Aucune occurrence dans src/.
- [R-FA-07] PipelineFacade MUST NOT expose raw file handles or std::fs primitives to phase code. Any filesystem operation outside ArtefactProxy is forbidden at the phase API level. Source: ?8.2, ?11.3. - Aucune occurrence dans src/.
- [R-FA-08] PipelineFacade MUST be constructed once per run by PipelineRunner and MUST NOT be cloneable or passable across thread boundaries (to prevent uncontrolled parallelism at the phase level). Source: ?9.4. - Aucune occurrence dans src/.
- [R-PX-03] Every call to ArtefactProxy::write(artefact_id, content) MUST internally execute the write-then-rename procedure: write to <path>.tmp, then std::fs::rename, with three retry attempts at 100/200/400 ms. Source: ?8.2. - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [R-PX-04] On retry exhaustion, ArtefactProxy MUST raise FeError::DiskWrite(AtomicRenameFailed) and the pipeline MUST halt with exit=1. No .tmp file MAY persist after any run. Source: ?8.2. - Aucune occurrence dans src/.
- [R-PX-05] External artefacts ( - Aucune occurrence dans src/.
- [R-TM-01] The type app::run::PipelineRunner MUST implement a single run() method that executes the eight ordered steps of ?5.1 in the exact sequence defined there. No phase MAY be reordered or omitted by a caller. Source: ?5.1. - Impl?mentation pr?sente mais couverture contractuelle incompl?te ou divergente.
- [R-TM-02] The abstract hook methods execute_phase0(), execute_prefilter(), execute_phase1(), execute_phase2(), execute_phase3(), execute_phase4(), execute_exclusion(), execute_tnr() MUST each be called by the template run() method in that order. Each hook MUST return a PhaseResult that either allows progression or triggers a fail-fast halt. Source: ?5.1, ?11.5. - Aucune occurrence dans src/.
- [R-TM-03] The gating invariant MUST be enforced inside the template method: if any mandatory phase returns PhaseResult::Fatal, the template MUST call contract::errors::FeError and halt with the appropriate exit_code before invoking any subsequent hook. Source: ?11.5. - Aucune occurrence dans src/.
- [R-TM-04] Optional phases (pre-filter, Phase 4, Exclusion, TNR Runner) MUST be represented as enabled/skipped hooks inside the same template method. A SKIPPED step MUST log one aramis_audit.txt entry per ?10.5 (STEP_NAME SKIPPED). Source: ?5.1, ?5.10, ?10.5. - Aucune occurrence dans src/.
- [R-TM-05] The template run() method MUST NOT perform any computation directly. All computation MUST be delegated to the respective phase hook. The template is responsible only for ordering, gating, and resource setup/teardown (io::manifest start/end, audit_log start/end). Source: ?5.1. - Aucune occurrence dans src/.
- [R-TM-06] The implementation of each phase hook MUST NOT modify the execution order of any other phase hook. Phase hooks MUST be independent of one another except through the in-memory state explicitly permitted by the specification (e.g., BTreeMap<CandidateId, ModelName> for model* propagation). Source: ?5.3, ?9.7. - Aucune occurrence dans src/.
- [R-TM-07] The template method MUST enforce the Exploration-only restriction: no phase hook before phase2 MAY read the Validation or Test blocks. Source: ?5.3, ?5.10. - Aucune occurrence dans src/.
- [TNR-ARB-14] ). - Aucune occurrence dans src/.
- [TNR-ERR-02] verifies this format. - Aucune occurrence dans src/.
- [TNR-WARN-09] . - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.

** MAJEURE - Degradation de la robustesse ou qualite du modele**
- [W-04] | Categorical column > onehot_max_unique ? TF-IDF | WARN in aramis_audit.txt - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.
- [W-10] | pipeline.search_level=light AND n_exploration < 100 | WARN in aramis_audit.txt ? emitted exactly once at Phase 1 start - Presence d'indice dans le code (occurrence de l'ID), conformite fonctionnelle non verifiee.

** MINEURE - Qualite de code, documentation, optimisation**

---

### Synthese executive
Le taux de conformite global est de 28%, avec 93 exigences CRITIQUES et 2 MAJEURES non conformes (WARN/KO). Les ecarts critiques concernent en majorite l'integrite des donnees, la conformite des artefacts et les controles contractuels, ce qui peut affecter directement la validite des previsions et la conformite du fichier de soumission. Les ecarts majeurs touchent principalement des regles de robustesse (WARN) et des exigences de pipeline qui, si non respectees, degradent la fiabilite sans forcement invalider immediatement les sorties. Les actions prioritaires sont de couvrir d'abord les exigences CRITIQUES absentes ou partielles, puis de securiser les regles MAJEURES liees aux avertissements et a la stabilite du pipeline.