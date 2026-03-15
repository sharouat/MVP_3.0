# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## [PROJET] ARAMIS — Pipeline Rust de Feature Engineering

ARAMIS est un pipeline CLI Rust de feature engineering pour le machine learning (régression/classification). Il lit un fichier de configuration TOML, exécute un pipeline en 5 phases (phase0–phase4), et produit des artefacts déterministes sans aucune sortie console.

### Règle générale — OBLIGATOIRE

Always before making any change search up on the web for the newest documentation and only implement if you 100% sure it will work.

### Gestion des fichiers — OBLIGATOIRE

- **Pas de Git.** N'exécuter aucune commande `git` (init, add, commit, push, stash, etc.).
- Écrire directement dans les fichiers du disque local. Aucun staging, aucun worktree intermédiaire.
- Pour sauvegarder un état avant une modification risquée, copier le fichier avec un suffixe `.bak` dans le même répertoire, puis le supprimer une fois la modification validée.
- Ne jamais créer de répertoire `.git/`.

### Build & Test

Tout le code Rust est dans `aramis/`. Exécuter les commandes depuis ce répertoire.

```bash
cd aramis

# Build
rtk cargo build 2>&1

# Tests unitaires (lib only)
rtk cargo test --lib 2>&1

# Tous les tests
rtk cargo test 2>&1

# Un test spécifique
rtk cargo test --lib <test_name> 2>&1

# Lint
rtk cargo clippy -- -D warnings 2>&1

# Format check
cargo fmt --check
```

### Gates de validation (PowerShell, Windows)

```bash
powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1   # Gate v1
powershell -ExecutionPolicy Bypass -File scripts/gate.ps1       # Full gate
powershell -ExecutionPolicy Bypass -File scripts/tnr.ps1        # TNR (manifeste SHA-256)
powershell -ExecutionPolicy Bypass -File scripts/validate_config.ps1  # Form B validation
```

### Règle de transition entre incréments — OBLIGATOIRE

Avant de déclarer un incrément terminé et de passer au suivant :

1. `rtk cargo build 2>&1` — zéro erreur, zéro warning.
2. `rtk cargo test --lib 2>&1` — tous les tests passent.
3. `grep -rn 'HashMap' src/ | grep -v '//.*HashMap'` → doit retourner vide.
4. `grep -rn 'println!\|eprintln!\|print!' src/` → doit retourner vide.

### Architecture

```
aramis/src/
├── main.rs              # CLI entry point — deux formes seulement:
│                        #   Form A: aramis --config <path>
│                        #   Form B: aramis --config <path> --validate-config
├── lib.rs               # Expose tous les modules publics
├── app/                 # Orchestration haut niveau
│   ├── run.rs           # Form A: charge config → exécute pipeline 5 phases
│   ├── validate_config.rs  # Form B: validation seule
│   └── facade.rs        # Façade publique
├── config/              # Parsing et validation de configuration
│   ├── toml_subset.rs   # Parseur TOML restreint (pas d'arrays inline, pas de tables inline)
│   └── schema.rs        # Schéma et validation des paramètres
├── contract/            # Invariants contractuels
│   ├── errors.rs        # FeError — arbre d'erreurs typé avec exit codes
│   ├── pii.rs           # PiiGuard — sanitisation des noms de colonnes, détection PII
│   ├── determinism.rs   # DetMap (BTreeMap), tri stable, f64_cmp_det (NaN = +Inf)
│   └── artefacts.rs     # ArtefactId — catalogue Annex B des 17 artefacts autorisés
├── io/                  # I/O contrôlé
│   ├── atomic_write.rs  # Écriture atomique (write tmp → rename, 3 retries)
│   ├── fs_policy.rs     # ArtefactProxy — seul point d'écriture fichier, vérifie PII + Annex B
│   ├── audit_log.rs     # Journal d'audit structuré (étapes, durées, SHA-256)
│   └── profiler.rs      # Profilage runtime
├── pipeline/            # Pipeline en 5 phases
│   ├── phase0.rs        # Chargement CSV, typage, split train/test
│   ├── phase1.rs        # Nettoyage, imputation, skew correction
│   ├── phase2.rs        # Feature engineering (one-hot, target encoding, TF-IDF)
│   ├── phase3.rs        # Entraînement modèles, grid search, cross-validation
│   ├── phase4.rs        # Prédiction, soumission, manifeste final
│   ├── exclusion.rs     # Collecte des colonnes exclues à chaque phase
│   ├── onehot.rs        # One-hot encoding
│   ├── target_encode.rs # Target encoding
│   ├── skew_correct.rs  # Correction de skewness
│   └── grid_search.rs   # Recherche hyperparamètres
├── data/                # Lecture et transformation de données
│   ├── csv_stream.rs    # Parseur CSV (détection séparateur)
│   ├── typing.rs        # Typage automatique des colonnes
│   └── split.rs         # Split train/test, déduplication
├── models/              # Modèles ML
│   ├── registry.rs      # Registre de modèles
│   ├── plugin.rs        # Interface plugin
│   ├── linear.rs, ridge.rs, logreg.rs, gbm.rs, tree.rs, random_forest.rs
│   └── sets.rs          # Ensembles de modèles
├── stats/               # Statistiques
│   ├── metrics.rs       # Métriques (RMSE, ROC-AUC, etc.)
│   ├── cv.rs            # Cross-validation
│   ├── rng.rs           # RNG déterministe
│   ├── wilcoxon.rs      # Test de Wilcoxon
│   └── prefilter.rs     # Pré-filtrage statistique
├── features/            # Catalogue de features
│   ├── catalog.rs       # Catalogue de features
│   └── tfidf.rs         # TF-IDF
├── parallel/            # Parallélisme contrôlé
│   ├── aggregate.rs     # Agrégation de résultats
│   └── work_queue.rs    # File de travail
└── tnr/                 # Tests de non-régression
    └── runner.rs         # Runner TNR
```

### Contraintes contractuelles clés

- **Non-interactif strict** : aucun octet sur stdout/stderr, aucun read stdin. Résultats écrits dans fichiers.
- **Pas de HashMap** : utiliser `DetMap` (BTreeMap) pour le déterminisme.
- **Pas de println!/eprintln!/print!** : jamais, nulle part dans `src/`.
- **PII** : les noms de colonnes originaux ne doivent jamais apparaître dans les artefacts. Passer par `PiiGuard::sanitize`.
- **Artefacts** : toute écriture fichier passe par `ArtefactProxy`, qui vérifie l'`ArtefactId` (Annex B) et l'absence de PII.
- **Écriture atomique** : write → tmp → rename, avec 3 tentatives.
- **TOML subset** : arrays inline `[...]` et tables inline `{...}` interdits. Exit code 2 pour erreurs config.
- **Exit codes** : DataValidation=1, ConfigInvalid=2, ForbiddenParam=64.

### Tests unitaires contractuels — contenu minimum exigé

Pour chaque module listé, les tests SUIVANTS doivent exister et passer :

#### contract/pii.rs
- `'Âge Client'` → sanitize → `'age_client'`
- `'123col'` → sanitize → `'col_123col'`
- `'col a'` et `'col_a'` dans le même PiiGuard → `ColumnNameConflict`
- `check_content` avec un nom original présent → `PIIViolation`
- `check_content` avec un nom sanitisé uniquement → `Ok`

#### contract/errors.rs
- `FeError::DataValidation(FileNotFound).exit_code()` → `1`
- `FeError::ConfigInvalid(MissingRequired).exit_code()` → `2`
- `FeError::ForbiddenParam.exit_code()` → `64`
- `format!("{}", FeError::...)` ne doit jamais contenir de nom original

#### io/atomic_write.rs
- Écriture réussie → fichier présent sur disque, aucun `.tmp` résiduel
- Simuler échec rename → `DiskWrite(AtomicRenameFailed)` après 3 tentatives

#### io/fs_policy.rs (ArtefactProxy)
- Écriture avec `ArtefactId` non listé en Annex B → `ForbiddenArtefact`
- Écriture avec contenu contenant un nom original → `PIIViolation`
- Écriture valide → fichier présent, SHA-256 enregistré en mémoire

#### config/toml_subset.rs
- TOML valide minimal (3 sections, 5 clés) → parse sans erreur
- `key = [1, 2, 3]` → `ConfigInvalid(ForbiddenKey)`
- `[[arrays_of_tables]]` → `ConfigInvalid(ForbiddenKey)`
- Clé dupliquée dans même section → `ConfigInvalid(DuplicateKey)`
- `FEAT_LOG_LEVEL = "DEBUG"` dans le TOML → `ConfigInvalid(ForbiddenKey)`

#### contract/determinism.rs
- `DetMap` itère toujours dans l'ordre ASCII, indépendamment de l'ordre d'insertion
- `stable_sort_by_key` sur vec mélangé → ordre identique à sort stable de référence
- `f64_cmp_det(f64::NAN, 1.0)` → NaN traité comme +Inf (plus grand)

---

## [OUTILLAGE] RTK — Token-Optimized Commands

> Ces instructions sont transversales et indépendantes du projet.
> Ne pas modifier sauf mise à jour de RTK lui-même.
> Version embarquée : rtk-instructions v2

### Règle d'or

**Toujours préfixer les commandes avec `rtk`**. Si RTK a un filtre dédié, il l'applique.
Sinon, il laisse passer la commande inchangée. RTK est donc toujours sûr à utiliser.

**Important** : même dans les chaînes `&&`, utiliser `rtk` :
```bash
# ❌ Incorrect
git add . && git commit -m "msg" && git push

# ✅ Correct
rtk git add . && rtk git commit -m "msg" && rtk git push
```

### Commandes RTK par workflow

#### Build & Compilation (économie : 80–90 %)
```bash
rtk cargo build         # Sortie cargo build filtrée
rtk cargo check         # Sortie cargo check filtrée
rtk cargo clippy        # Warnings groupés par fichier (80 %)
rtk tsc                 # Erreurs TypeScript groupées par fichier/code (83 %)
rtk lint                # Violations ESLint/Biome groupées (84 %)
rtk prettier --check    # Fichiers à reformater uniquement (70 %)
rtk next build          # Build Next.js avec métriques de routes (87 %)
```

#### Tests (économie : 90–99 %)
```bash
rtk cargo test          # Échecs uniquement (90 %)
rtk vitest run          # Échecs uniquement (99,5 %)
rtk playwright test     # Échecs uniquement (94 %)
rtk test <cmd>          # Wrapper générique — échecs uniquement
```

#### Fichiers & Recherche (économie : 60–75 %)
```bash
rtk ls <path>           # Format arbre, compact (65 %)
rtk read <file>         # Lecture de code avec filtrage (60 %)
rtk grep <pattern>      # Résultats groupés par fichier (75 %)
rtk find <pattern>      # Résultats groupés par répertoire (70 %)
```

#### Analyse & Debug (économie : 70–90 %)
```bash
rtk err <cmd>           # Filtrer les erreurs uniquement depuis n'importe quelle commande
rtk summary <cmd>       # Résumé intelligent de la sortie d'une commande
```

#### Méta-commandes
```bash
rtk gain                # Voir les statistiques d'économies de tokens
rtk gain --history      # Historique des commandes avec économies
rtk discover            # Analyser les sessions Claude Code pour détecter les usages RTK manqués
rtk proxy <cmd>         # Exécuter une commande sans filtrage (debug)
```
