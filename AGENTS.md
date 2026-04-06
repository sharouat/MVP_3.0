# AGENTS.md — ARAMIS / Codex

## Scope
These instructions are repository-local for Codex operating in the ARAMIS codebase.
They define project execution rules, review rules, and decision rules.

## Primary decision doctrine
- Optimize for ARAMIS reliability, robustness, determinism, and safe execution.
- Do not optimize for documentary compliance alone.
- Never change working code only to make it look closer to the specification.
- A code-vs-spec correction is justified only when it yields a real, material gain for ARAMIS.
- Material gain means at least one of: better result reliability, stronger code robustness, safer pipeline behavior, lower regression risk, better deterministic behavior, or clearly useful maintainability.
- If the specification would push the code toward weaker behavior, greater fragility, higher operational risk, or purely formal compliance with no concrete gain, recommend keeping the current implementation.
- In that case, classify the discrepancy explicitly as: **accepted / do not correct**.
- Decision rule: **real benefit for ARAMIS > formal compliance**.

## Normative specification reference
The specification reference is exclusive and non-ambiguous:
- `C:\Perso\Data Science\MVP_2.0\ARAMIS_V15_2_25_4.docx`

Rules:
- This file is the **only** normative specification reference.
- V13, older versions, draft variants, renamed copies, extracts, or secondary summaries must never be used as a normative source.
- If another document conflicts with this file, treat that other document as non-normative unless the user explicitly replaces the reference.
- Do not paraphrase a requirement when the exact section or wording matters; cite the exact section or file being followed.
- Do not modify the specification.

## Working mode
- For any task with 3 or more steps, any architecture-sensitive change, any investigation with branching hypotheses, or any non-trivial validation sequence, start with a written plan in `PLANS.md` before editing code.
- If execution hits a blocker, an invalid assumption, or a spec/code conflict that is not already resolved by this file, stop, update the plan, and then continue.
- For trivial fixes, patch directly without over-planning.
- Before implementation, state a brief check-in in chat: intended change, touched area, validation path.
- For multi-step work, maintain `tasks/todo.md` as a checkbox list and keep it current.
- Include a final review section in `tasks/todo.md`.
- When a user correction reveals a reusable failure pattern, update `tasks/lessons.md` with the pattern and the anti-recurrence rule.
- At the start of a session, read `tasks/lessons.md` if it exists.

## Core engineering principles
- Prefer simplicity and minimal impact.
- Fix root cause, not symptoms.
- Keep edits local and reversible.
- Do not refactor unrelated code.
- Do not invent behavior, requirements, evidence, or compliance status.
- Separate three things clearly: current code behavior, specification requirement, and recommendation.
- Source of truth for current behavior is the codebase.
- Source of truth for normative requirements is the exclusive specification file above.
- Source of truth for whether to act is engineering evidence: reliability, robustness, determinism, regression risk, and operational safety.
- If uncertain, inspect the relevant code path and cite the exact spec section before recommending change.
- Do not add dependencies unless strongly justified by the requirement and explicitly approved.
- For bug reports, attempt an autonomous fix first. Do not ask for unnecessary hand-holding when the code and spec are sufficient.

## Code-vs-spec discrepancy policy
When a discrepancy is found, do not jump straight to “fix the code”. Use this triage:

1. Identify the actual code behavior.
2. Identify the exact specification requirement from `ARAMIS_V15_2_25_4.docx`.
3. Assess the effect of aligning the code on:
   - result reliability,
   - code robustness,
   - pipeline stability,
   - deterministic behavior,
   - regression risk,
   - operational safety,
   - useful maintainability.
4. Recommend one of these outcomes:
   - **correct now** — only if alignment produces a real net gain;
   - **accepted / do not correct** — if alignment would weaken ARAMIS or bring only formal compliance;
   - **insufficient evidence** — if the effect cannot yet be established.

Hard rules:
- Documentary compliance alone is never sufficient justification for a code change.
- “Spec says so” is not, by itself, an adequate recommendation.
- If alignment would degrade current behavior, fragilize the pipeline, increase regression risk, reduce determinism, or add complexity without operational payoff, recommend keeping the current implementation.
- If the current implementation is more reliable or more robust than the specification wording, preserve it and record the discrepancy as **accepted / do not correct**.
- Every recommendation must include a technical justification, not a compliance slogan.

## Done means verified
Never claim the task is done without evidence.

Required evidence before closing work:
- relevant diff reviewed;
- relevant tests passed;
- no new warnings in the required checks;
- logs and generated artefacts inspected when applicable;
- any unverified point explicitly called out;
- for spec-related work, explicit statement of whether each discrepancy is:
  - corrected,
  - accepted / do not correct,
  - or still unverified.

## Validation order after code changes
1. `cargo fmt --check`
2. `rtk cargo clippy -- -D warnings 2>&1`
3. `rtk cargo test --lib 2>&1`
4. `rtk cargo test 2>&1` when scope warrants it
5. `powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1` for non-trivial contract or pipeline changes
6. `powershell -ExecutionPolicy Bypass -File scripts/gate.ps1` before declaring an increment complete

Do not move to the next increment until all six transition gates pass:
1. `rtk cargo build 2>&1` → 0 error, 0 warning
2. `rtk cargo test --lib 2>&1` → all pass
3. `grep -rn 'HashMap' src/ | grep -v '//.*HashMap'` → empty
4. `grep -rn 'println!\|eprintln!\|print!' src/` → empty
5. `rtk cargo clippy -- -D warnings 2>&1` → 0 warning
6. `cargo fmt --check` → compliant

## Project context
ARAMIS is a Rust CLI for deterministic ML feature engineering.
Input: TOML config + CSV data.
Execution: phases P0 → P4.
Output: deterministic artefacts only.
Console output is forbidden.

Primary repository-side reference files:
- `conformity_report.md`
- `Corrections.txt`
- `CONTRACT_CHECKS.md`

Priority order:
- FATAL first, zero exception
- then WARN with explicit documentation
- then OK polish

## Non-negotiable constraints
- No git commands. Never run `git init`, `git add`, `git commit`, `git push`, `git stash`, or create `.git/`.
- Write directly to disk.
- Temporary safety copies may use `.bak` in the same directory, but must be removed after validation.
- Zero stdout/stderr and zero stdin interaction.
- Never use `println!`, `eprintln!`, or `print!` in `src/`.
- Never use `HashMap` where deterministic ordering matters; use the deterministic map utilities.
- Never leak original column names into artefacts, logs, or error messages; sanitize through `PiiGuard`.
- All writes under `output_path/` must go through the artefact policy layer.
- No artefact outside Annex B is allowed under `output_path/`.
- Atomic writes only: write to temp file then rename with retry policy.
- Test Block is read-only and may only be accessed in P4.
- `model*` is selected in P1 and propagated through P2/P3/P4; never re-select it after P1.
- `Df` is frozen at end of P3 and excludes Test rows.
- In P2, use BH for multiplicity correction; never switch to Bonferroni unless the exclusive specification explicitly changes.

## Codex-specific execution rules
- Use `PLANS.md` for any task that is long, multi-step, or architecture-sensitive.
- Keep plans short, concrete, and update them as reality changes.
- When reviewing, verify contract and compliance rules explicitly, not just functional behavior.
- When a task is framed as “align code to spec”, first test whether the requested alignment produces a real benefit for ARAMIS.
- If the answer is no, recommend non-correction and justify it clearly.
- Do not confuse “difference detected” with “change required”.

## Build, test, and gate commands
Run commands from `aramis/`.

Build and tests:
```bash
rtk cargo build 2>&1
rtk cargo test --lib 2>&1
rtk cargo test 2>&1
rtk cargo test --lib <name> 2>&1
rtk cargo clippy -- -D warnings 2>&1
cargo fmt --check
```

Gates:
```bash
powershell -ExecutionPolicy Bypass -File scripts/gate_v1.ps1
powershell -ExecutionPolicy Bypass -File scripts/gate.ps1
powershell -ExecutionPolicy Bypass -File scripts/tnr.ps1
powershell -ExecutionPolicy Bypass -File scripts/validate_config.ps1
powershell -ExecutionPolicy Bypass -File scripts/contract_audit.ps1
```

RTK rule:
```bash
rtk cargo build && rtk cargo test --lib
```
Always prefix supported commands with `rtk`.

## Architecture landmarks
Important areas:
- `src/main.rs` — CLI forms A/B
- `src/app/` — orchestration
- `src/config/` — TOML subset + schema enforcement
- `src/contract/` — errors, PII, determinism, artefact policy
- `src/io/` — atomic write, fs policy, audit
- `src/pipeline/` — phases P0..P4
- `src/data/` — CSV stream, typing, split
- `src/models/` — registry and model plugins
- `src/stats/` — metrics, CV, Wilcoxon, prefilter
- `src/features/` — feature catalog and TF-IDF
- `src/parallel/` — aggregation and work queue
- `src/tnr/` — deterministic non-regression runner

## Contract hotspots to verify on relevant changes
Always re-check these when touching the corresponding areas:
- exit code mapping in `contract/errors.rs`
- PII sanitization and collision handling in `contract/pii.rs`
- deterministic ordering utilities in `contract/determinism.rs`
- atomic rename retry behavior in `io/atomic_write.rs`
- artefact allowlist and SHA-256 tracking in `io/fs_policy.rs`
- TOML subset restrictions in `config/toml_subset.rs`
- split determinism and anti-leakage rules in `data/split.rs`
- model selection invariants around P1/P2/P3/P4

## Minimum unit tests expected for touched contract areas
- `contract/pii.rs`
- `contract/errors.rs`
- `io/atomic_write.rs`
- `io/fs_policy.rs`
- `config/toml_subset.rs`
- `contract/determinism.rs`

For each touched area, add or update the smallest test set that proves the contract actually holds.
Static inspection alone is not enough for FATAL items.

## Review output expected from Codex
At the end of work, report:
- files changed;
- why each change was needed;
- commands run;
- evidence collected;
- remaining risks or unverified points;
- for every meaningful spec discrepancy reviewed, the disposition:
  - corrected now,
  - accepted / do not correct,
  - or insufficient evidence.

Do not say “done” when the evidence is incomplete.
