\# CONTRACT\_CHECKS.md — ARAMIS Checklist (FATAL/WARN/OK) → Preuves \& Tests



\## Comment exécuter les gates (Windows)

\- Gate v1 (sans TNR, tant que ref\_config n’est pas validé) :

&nbsp; - `powershell -ExecutionPolicy Bypass -File scripts/gate\_v1.ps1`

\- Gate complète (avec TNR) :

&nbsp; - `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1`



\## Conventions

\- \*\*Preuve statique\*\* = `rg` + inspection code (dans `scripts/contract\_audit.ps1`)

\- \*\*Test unit\*\* = `cargo test` (tests dans `src/\*\*` ou `tests/\*\*`)

\- \*\*Test e2e\*\* = `tests/contract\_e2e.rs` (lance `aramis.exe` et inspecte output)

\- \*\*TNR\*\* = `scripts/tnr.ps1` + `tests/tnr\_golden/scenario\_ref/`

\- “DONE” quand une preuve + un test (ou preuve e2e) existent et passent.



---



\## FATAL (doivent être verts sans exception)



\### FATAL-01 Aucun HashMap dans le code de production (§9.3, §17.2)

\- Preuve statique: `scripts/contract\_audit.ps1` (rg HashMap)

\- Test: N/A (statique)

\- Statut: TODO/DONE : TODO



\### FATAL-02 Aucun println!/eprintln!/print! dans tout le code (§1.2, §17.5)

\- Preuve statique: `scripts/contract\_audit.ps1` (rg println/eprintln/print)

\- Test: N/A (statique)

\- Statut: TODO



\### FATAL-03 PII : aucun nom original dans aucun artefact ou log (§13.1)

\- Preuve: Test e2e qui génère un run et vérifie que les artefacts/logs ne contiennent pas de tokens PII connus

\- Test: `tests/pii\_redaction.rs` (fixtures)

\- Statut: TODO



\### FATAL-04 Toute écriture artefact passe par ArtefactProxy (§16.3 R-PX-01)

\- Preuve statique: rg fs writes hors allowlist (heuristique)

\- Preuve e2e: run → aucun fichier hors Annex B

\- Test: `tests/contract\_output\_tree.rs`

\- Statut: TODO



\### FATAL-05 Aucun fichier .tmp résiduel après run success ou error (§8.2)

\- Preuve e2e: après run (success + fail volontaire), output\_path ne contient aucun `\*.tmp`

\- Test: `tests/tmp\_cleanup.rs`

\- Statut: TODO



\### FATAL-06 17 artefacts Annex B présents après run complet (Annex B)

\- Preuve e2e: compare set exact attendu vs trouvé

\- Test: `tests/contract\_output\_tree.rs`

\- Statut: TODO



\### FATAL-07 Aucun fichier hors liste Annex B dans output\_path/ (TNR-ARB-14)

\- Preuve e2e: set exact

\- Test: `tests/contract\_output\_tree.rs`

\- Statut: TODO



\### FATAL-08 Phase 1 : Wilcoxon absent, pas de p-value (CHK\_P1\_008)

\- Preuve statique: rg "wilcoxon|p\_value" dans phase1

\- Test: unit (schéma de sortie P1 n’a pas de p-values)

\- Statut: TODO



\### FATAL-09 Phase 2 : BH seul (pas de Bonferroni) (§5.4.4, §6.1)

\- Preuve statique: `scripts/contract\_audit.ps1` (rg Bonferroni)

\- Test: unit BH + invariant

\- Statut: TODO



\### FATAL-10 model\* non re-sélectionné en Phase 2 ou Phase 3 (CHK\_P2\_002, §9.7)

\- Preuve: unit test sur pipeline state (model\* figé après P1)

\- Statut: TODO



\### FATAL-11 Df = Exploration+Validation, zéro ligne Test block (INV\_DF\_001)

\- Preuve e2e: inspect artefact dataset partition (ou counts) → test rows = 0

\- Statut: TODO



\### FATAL-12 Test block accédé UNIQUEMENT en Phase 3 (INV\_LEAK\_001)

\- Preuve: unit (gating) + grep sur accès test\_block

\- Statut: TODO



\### FATAL-13 p\_adj >= p\_raw pour tout row après BH (INV\_STAT\_002)

\- Test unit: `tests/bh\_invariant.rs`

\- Statut: TODO



\### FATAL-14 Scores CV tous finis (pas NaN, pas Inf) (INV\_SCORE\_001)

\- Test unit: `tests/cv\_finite.rs`

\- Statut: TODO



\### FATAL-15 Phase 2 candidats = sous-ensemble strict Phase 1 (INV\_CAND\_002)

\- Test e2e: comparer ids P1/P2

\- Statut: TODO



\### FATAL-16 SHA-256 partitionnement : LE64(seed), first 8 bytes LE (§4.9)

\- Test unit: vecteurs déterministes `tests/split\_vectors.rs`

\- Statut: TODO



\### FATAL-17 light mode : Ridge(alpha=1e-6), PAS LinearRegression (Annex D.4)

\- Preuve statique: `scripts/contract\_audit.ps1` (patterns)

\- Test unit: `tests/light\_mode\_ridge.rs`

\- Statut: TODO



\### FATAL-18 TOML : arrays inline, tables inline → exit=2 (§9.8)

\- Test: `tests/toml\_subset\_reject\_inline.rs`

\- Statut: TODO



\### FATAL-19 FEAT\_LOG\_LEVEL en TOML → ConfigInvalid exit=2 (§13.2)

\- Test: `tests/toml\_forbidden\_key.rs`

\- Statut: TODO



\### FATAL-20 TNR : ordre scénarios ASCII strict (BTreeMap keys) (Annex F §F.1)

\- Test: unit sur ordering + e2e sur runner

\- Statut: TODO



\### FATAL-21 TNR : delete tmp dirs après chaque scénario (§F.8.1)

\- Test e2e: run TNR → vérifier suppression tmp dirs

\- Statut: TODO



---



\## WARN (écarts doivent être documentés)



\### WARN-01 phase1\_candidates.txt : pas de model\_name (CHK\_P1\_005)

\- Test: e2e schema check

\- Statut: TODO



\### WARN-02 model\* propagé BTreeMap mémoire seulement (CHK\_P1\_006, §9.7)

\- Preuve: code inspection (pas de write disque)

\- Statut: TODO



\### WARN-03 W-01 émis exactement UNE FOIS par run (§4.7)

\- Test e2e: run et compter occurrences dans warnings artefact (pas stdout)

\- Statut: TODO



\### WARN-04 W-03 émis exactement UNE FOIS si N<200 (§4.9)

\- Test e2e: dataset petit

\- Statut: TODO



\### WARN-05 Déduplication : 2 passes, pas de pandas/full load (§4.5)

\- Preuve: code inspection + test perf/memory si possible

\- Statut: TODO



\### WARN-06 Séparateur CSV : priorité comma > semicolon > tab > pipe (§4.1.1)

\- Test unit: 4 fixtures

\- Statut: TODO



\### WARN-07 Partition réduite N<200 : seuils \[0,70)\[70,85)\[85,100) (§4.9)

\- Test unit: vecteurs N<200

\- Statut: TODO



---



\## OK (qualité logicielle)



\### OK-01 cargo test --lib réussit sans warning de compilation

\- Gate: `cargo test`

\- Statut: TODO



\### OK-02 cargo clippy -- -D warnings réussit

\- Gate: `cargo clippy -- -D warnings`

\- Statut: TODO



\### OK-03 run\_manifest.txt contient SHA-256 tous artefacts Annex B (§5.1 step 8)

\- Test e2e: parse manifest et vérifier présence de tous les artefacts

\- Statut: TODO



\### OK-04 delta convention P3 : delta>0 = amélioration toujours (Part III)

\- Test unit: `tests/delta\_convention.rs`

\- Statut: TODO



---



\## Fichiers “infrastructure” attendus

\- `scripts/contract\_audit.ps1`

\- `scripts/validate\_config.ps1`

\- `scripts/gate\_v1.ps1`

\- `scripts/gate.ps1` (quand TNR prêt)

\- `scripts/tnr.ps1` (quand Forme A exécutable)

\- `tests/fixtures/ref\_config.toml`

\- `tests/fixtures/min\_train.csv`

\- `tests/tnr\_golden/scenario\_ref/` (quand premier run validé)

