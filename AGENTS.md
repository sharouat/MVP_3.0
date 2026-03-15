\# AGENTS.md — Règles de travail pour agent IA (Codex CLI) sur ARAMIS



\## Objectif

Tu es un agent d’ingénierie Rust + QA contractuel. Ton rôle est de rendre le projet ARAMIS conforme à la spécification et à la procédure d’implémentation, en produisant des preuves reproductibles (scripts + tests) et en respectant strictement les contraintes CLI et de non-interactivité.



\## Contraintes non négociables (contractuelles)

1\) \*\*Non-interactif strict\*\*

&nbsp;  - AUCUN octet sur stdout/stderr en exécution normale.

&nbsp;  - AUCUN read depuis stdin.

&nbsp;  - Tous les résultats sont écrits dans des fichiers.



2\) \*\*CLI : deux formes seulement\*\*

&nbsp;  - Forme A : `aramis --config <path>`

&nbsp;  - Forme B : `aramis --config <path> --validate-config`

&nbsp;  - Toute autre invocation doit être rejetée (exit code contractuel).



3\) \*\*TOML subset strict\*\*

&nbsp;  - Tables + key/value simples autorisés.

&nbsp;  - Inline arrays `k=\[...]` et inline tables `k={...}` interdits.

&nbsp;  - Les erreurs de config doivent sortir avec le code contractuel (souvent `exit=2`).



4\) \*\*Priorité de livraison\*\*

&nbsp;  - D’abord : les \*\*FATAL\*\* (zéro exception).

&nbsp;  - Ensuite : les \*\*WARN\*\* (écarts documentés uniquement).

&nbsp;  - Enfin : les \*\*OK\*\* (qualité Rust).



\## Stratégie de travail (ordre obligatoire)

1\) \*\*Ne jamais “inventer”\*\* : toujours s’appuyer sur le code (src/config/schema.rs, src/config/toml\_subset.rs, etc.) et les règles du contrat.

2\) Créer/maintenir une \*\*CI locale\*\* Windows :

&nbsp;  - `scripts/contract\_audit.ps1` (audit statique par `rg`)

&nbsp;  - `scripts/validate\_config.ps1` (forme B, vérifie stdout/stderr vides)

&nbsp;  - `scripts/tnr.ps1` (forme A + comparaison byte-for-byte)

&nbsp;  - `scripts/gate\_v1.ps1` puis `scripts/gate.ps1` (gates)

3\) Pour chaque point FATAL : fournir

&nbsp;  - une \*\*preuve statique\*\* (rg / inspection)

&nbsp;  - et au moins \*\*un test\*\* (unit ou e2e) OU une preuve e2e (artefacts exacts, exit codes, absence stdout/stderr)

4\) Toujours exécuter localement après modification :

&nbsp;  - `cargo fmt --check`

&nbsp;  - `cargo clippy -- -D warnings`

&nbsp;  - `cargo test`

&nbsp;  - `powershell -ExecutionPolicy Bypass -File scripts/gate\_v1.ps1`



\## Règles d’édition

\- Éviter les grosses refontes. Préférer des patchs minimaux et testés.

\- Ne pas ajouter de dépendances sans raison forte.

\- Ne pas modifier la spec. Ne pas “simplifier” le contrat.

\- Pas de nouveaux logs console. Pas de println/eprintln.

\- Respecter Windows paths (PowerShell, `Join-Path`, `-LiteralPath`).



\## Livrables attendus

\- `CONTRACT\_CHECKS.md` : mapping 32 checks → (script/test) → preuve attendue.

\- Scripts PowerShell + tests Rust (unit + integration) garantissant les gates.

\- Un scénario TNR de référence et son golden : `tests/tnr\_golden/scenario\_ref/`.



\## Définition du succès

\- `gate` doit réussir localement.

\- 20 FATAL : verts.

\- 8 WARN : documentés (si exception).

\- 4 OK : passent (`cargo test`, `cargo clippy -D warnings`, manifest ok, delta convention ok).

