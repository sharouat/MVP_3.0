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
