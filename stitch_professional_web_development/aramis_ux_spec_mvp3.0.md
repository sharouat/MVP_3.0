# ARAMIS MVP 3.0 — Implementation-Ready UX Specification
**Methodology:** User Flow–First | **Date:** 2026-04-15 | **Source:** MVP_3.0 - Doc UX (codebase)

---

## 1. Executive Summary

**Product purpose**
ARAMIS is an AutoML experimentation platform. It accepts a tabular CSV dataset, automatically infers the task type (classification or regression), screens up to 7 model families across a multi-phase pipeline, and surfaces a ranked leaderboard with the champion configuration plus exportable artifacts.

**Target users** `[ASSUMPTION: ML practitioners, data scientists, and non-technical business analysts at prospect organisations who need rapid model benchmarking without infrastructure setup. The demo-account shortcut and marketing copy ("Zero infrastructure. Instant results.") suggest the primary entry point is sales demos and prospect meetings.]`

**Key constraints**
- **Technical:** Next.js 15 / React web app; Hono API; PostgreSQL; SSE for real-time run updates; session-cookie auth; CSV-only uploads (≤ 50 MB); page-level polling on the runs list (10 s interval).
- **UX:** Single-user scope per session (no multi-tenancy UI); no run-editing after creation; no in-app model comparison across runs; responsive but feature-incomplete on mobile (Launch button inaccessible on small screens — see §3.3).
- **Structural:** MVP framing — the metadata description explicitly reads "Low-cost V1 web application for ML demos and prospect meetings."

---

## 2. Global UX Observations

### 2.1 Design Patterns Identified

| Pattern | Used in |
|---|---|
| 3-step linear wizard with directional transitions | Create Run |
| Skeleton loading (line + block variants) | Runs list, Run detail |
| Optimistic list merge (polling doesn't discard user-loaded pages) | Runs list |
| Tablist + role=tabpanel for status filtering | Runs list |
| Confirm dialogs for destructive actions | Delete, Cancel run, Leave form |
| Toast notifications (Sonner) for async feedback | All mutations |
| SSE + HTTP fallback for real-time | Run detail monitoring |
| Sticky summary sidebar (wizard steps 2–3) | Create Run |
| Dark-themed premium results panel | Run detail (COMPLETED) |
| Confetti celebration on first COMPLETED SSE event | Run detail |
| `beforeunload` guard on dirty wizard form | Create Run |
| Page-visibility-aware polling (pauses when tab is hidden) | Runs list, Run detail |
| Auth degraded state (continues working with stale session) | All pages |

### 2.2 System Consistency Assessment

**Consistent:**
- `StatusBadge` unified across list and detail (6-state, single source of truth).
- `ErrorAlert` used for all error surfaces.
- `PageHeader` + back-link pattern across all authenticated pages.
- `ConfirmDialog` for all destructive operations.
- Auth redirect pattern (`/login?redirect=...`) respected everywhere.
- Accessible: skip-to-content link, `aria-live` on status badge, `role=progressbar`, `aria-current=step` on wizard, `aria-pressed` on toggle buttons.

**Inconsistent:**
- **API path inconsistency:** runs list fetches `/runs`, but run detail fetches `/runs/detail/${id}`. Non-standard and non-REST.
- **Theme mismatch:** `ResultsDashboard` uses a hard-coded dark background (`#0f1117`) while the rest of the UI is light-mode-only. Intentional ("premium"), but no design-system variable is used — it will not adapt if a light/dark toggle is ever introduced.
- **Model family display:** On run detail's Config grid, `modelFamilies` are rendered as raw internal keys (e.g., `logistic_regression`) rather than display names (e.g., `Logistic Regression`). The `MODEL_DISPLAY` map exists in `RunSummaryPanel` and `ModelsStep` but is not applied here.
- **Localisation bug:** `WarningsBanner` renders "Points d'attention" (French) in an otherwise fully English interface.
- **`Load more` scope restriction:** Visible only on `ALL` tab with no active search query. Users on filtered tabs cannot paginate beyond the first 50 results.
- **Phase descriptions on hover only:** `PhaseBreakdown` puts human-readable descriptions in `title` attributes — inaccessible to touch users and keyboard-only users.

### 2.3 Major Risks and Weaknesses

1. **Critical mobile gap (Launch button):** The `Launch` button exists only inside `RunSummaryPanel`, which collapses to a hidden state on `< lg` screens by default. On mobile, a user who reaches Step 3 (Models) has no visible way to launch the experiment unless they first expand the Summary panel. The `ModelsStep` component has no Launch CTA of its own.

2. **Demo credentials in JS bundle:** `handleDemoLogin` hardcodes `demo@aramis.ai / demo123` in client-side TypeScript. The comment says credentials are "NEVER in DOM attributes or visible text" — technically correct at runtime DOM level — but they are present in the parsed JS bundle. A network inspector or source-map exposure reveals them. For a demo-focused product this is acceptable risk, but should be flagged.

3. **No run-editing or cloning:** Once a run is created and launched, there is no way to duplicate it with modified parameters or correct a mistake. Users must recreate from scratch.

4. **No cross-run comparison:** The results dashboard is entirely single-run. There is no UI to overlay leaderboards or compare metrics across multiple runs.

5. **Missing 404 handling:** No explicit not-found page. Failed run loads show `ErrorAlert` inline, but non-existent route segments fall through Next.js defaults.

6. **Scalability of tab counts:** `tabCounts` for ALL uses `totalRuns` (server-reported total), but counts for RUNNING/COMPLETED/FAILED/CANCELLED are computed client-side from the currently-loaded page of runs. With > 50 runs these counts undercount the server truth.

---

## 3. User Flows

### 3.1 Flow Notation Key
```
[Screen]          — A distinct screen/surface
{State}           — A conditional state variant of a screen
(Action)          — User action
→                 — Navigation / transition
⟳                 — Polling loop / real-time update
⚠                 — Gap, ambiguity, or broken transition
✗                 — Error path
[ASSUMPTION]      — Inferred, not explicit in code
```

---

### 3.2 Flow 1 — Authentication

```
Entry: Any URL
│
├─ Middleware checks `session` cookie
│   ├─ Cookie absent → redirect to [S2: Login] + `?redirect=<original-path>`
│   └─ Cookie present → pass through
│
[E1: Landing Page] — shown ONLY to anonymous users at /
│   useAuth() → authState: 'loading'
│       └─ authState → 'anonymous' → render landing
│       └─ authState → 'authenticated' OR 'degraded' → spinner → redirect /runs
│
│   (User clicks "Sign in" or "Get started" or "Start for free" or "Sign in to demo")
│   → [S2: Login]
│
[S2: Login]
│   ├─ (User fills email + password → submit)
│   │   ├─ POST /auth/login success → router.push(sanitizedRedirect)
│   │   └─ ✗ failure → ErrorAlert inline, fields remain populated
│   │
│   └─ (User clicks "Use demo account →")
│       ├─ POST /auth/login with demo credentials
│       ├─ success → router.push('/runs')
│       └─ ✗ failure → ErrorAlert inline
│
│   ⚠ No "forgot password" link present.
│   ⚠ "Start for free" and "Sign in to demo" on landing both navigate to /login —
│     no distinction between registration and login flows (registration appears absent).
│   ⚠ Redirect sanitisation allows only /runs prefix — deep links to /runs/[id] work,
│     but /runs/create is also allowed via the prefix match.
│
[Session polling]
│   useAuth polls /auth/me every 30 s and on window focus.
│   authState transitions:
│     'authenticated' → 401 → 'anonymous' → redirect to login (pages handle this)
│     'authenticated' → 5xx/network → 'degraded' → ErrorBanner shown, app continues
│     'degraded' → 401 → 'anonymous' → redirect
│
[Logout]
│   (User clicks "Logout" in header on /runs)
│   → POST /auth/logout (errors ignored)
│   → local state cleared
│   → router.push('/login')
```

---

### 3.3 Flow 2 — Create Run (3-Step Wizard)

```
Entry: [S3: Runs Dashboard] → (click "+ New Run")
→ [S8: Create Run — Step 1: Dataset]
│   Layout: full-width (no sidebar)
│   WizardStepper: Step 1 active
│
│   BRANCH A — Upload new CSV
│   │   (Drag & drop OR click "Choose CSV file")
│   │   ├─ File not .csv → inline error "Please select a CSV file"
│   │   ├─ File > 50 MB → inline error with file size shown
│   │   └─ File valid → parseCsvPreview() → show:
│   │       - filename, column count, row count
│   │       - Quality signal badges (columns, rows, missing%, duplicate%)
│   │       - "Use this file →" button + "Change" button
│   │   │
│   │   (User clicks "Use this file →")
│   │   ├─ POST /datasets/upload (XHR with progress bar 0–100%)
│   │   │   ├─ ✗ Upload fails → "Upload failed — please try again"
│   │   │   └─ success → selectedTrainDataset set → markComplete('dataset')
│   │   └─ → Step 2 (Configure)
│   │
│   BRANCH B — Select existing dataset
│   │   (Datasets loaded on mount from GET /datasets)
│   │   ├─ Loading → spinner "Loading datasets…"
│   │   ├─ ✗ Fetch error → inline error message
│   │   └─ Loaded → dropdown "Select training dataset…"
│   │       │
│   │       (User selects train dataset)
│   │       → GET /datasets/{id}/schema?preview=true
│   │       ├─ Loading → "Loading columns…"
│   │       ├─ ✗ Schema error → "Could not load dataset columns"
│   │       └─ Loaded → column count badge + "Continue with {name} →" button
│   │       │
│   │       (User optionally selects test dataset from second dropdown — no validation)
│   │       │
│   │       (User clicks "Continue with {name} →")
│   │       ├─ No train dataset → "Please select a training dataset"
│   │       ├─ Schema still loading → "Please wait for column list to load"
│   │       ├─ Schema error or 0 columns → "Dataset columns could not be loaded"
│   │       └─ Valid → markComplete('dataset') → Step 2
│   │
│   BRANCH C — Sample dataset
│       (User clicks "⚡ {name}" sample CTA)
│       → GET /datasets/{id}/schema?preview=true
│       ├─ ✗ Schema error → inline error
│       └─ success → selectedTrainDataset + columns set → markComplete('dataset') → Step 2
│
│   ⚠ Quality signals (missing%, duplicates) only available for uploaded files —
│     not for existing datasets selected from dropdown (no preview rows returned).
│   ⚠ Test dataset selection has no validation — user can select the same dataset
│     as train. No schema is fetched for the test dataset.
│
│
→ [S11: Step 2: Configure]
│   Layout: 2/3 main + 1/3 RunSummaryPanel sidebar (sticky)
│   WizardStepper: Step 2 active, Step 1 checkmarked + clickable
│
│   Fields:
│   - Target column (required) — dropdown from activeColumns
│     → onChange: inferTaskType() from column values → auto-set taskType + metric + cvStrategy
│     → Auto-detected badge: "Column «X» contains categorical… Classification"
│   - Metric — pill tabs (filtered by taskType)
│     - Classification: accuracy, f1, roc_auc, precision, recall
│     - Regression: rmse, mae, r2, mape
│     "lower is better" hint shown for rmse, mae, mape
│   - CV strategy — 4 radio cards with descriptions + "recommended" tag
│     - stratified_kfold (default for classification)
│     - kfold (default for regression)
│     - time_series_split
│     - none (holdout only)
│
│   Navigation:
│   - "← Back" → Step 1 (backward transition)
│   - "Next: Select models →" → validateConfigure()
│     ├─ targetColumn empty → field error "Target column is required"
│     ├─ targetColumn not in columns → "Select a valid column from the dataset"
│     └─ valid → markComplete('configure') → Step 3
│
│   RunSummaryPanel sidebar (visible Steps 2 & 3):
│   - Dataset name, row count, column count
│   - Target column, task type, metric, model families, estimated duration
│   - On Step 2: shows "← Modify" back button (to Step 1); no Launch button
│   - On mobile (< lg): collapsed by default; toggle button to expand
│
│
→ [S13: Step 3: Models]
│   Layout: 2/3 main + 1/3 RunSummaryPanel sidebar
│   WizardStepper: Step 3 active, Steps 1+2 checkmarked + clickable
│
│   Presets (3 buttons, aria-pressed):
│   - Fast: LightGBM only, ~2 min
│   - Balanced: XGBoost + LightGBM + RandomForest, ~5 min
│   - Exploration: all 7 families, ~12 min
│   (Selecting preset → overrides modelFamilies; custom toggle → clears preset)
│
│   Custom toggles (7 model families, aria-pressed):
│   logistic_regression, random_forest, gradient_boosting, xgboost, lightgbm,
│   neural_network, svm
│
│   "← Back" → Step 2 (backward transition)
│
│   ⚠ CRITICAL: No "Launch" button in ModelsStep JSX itself.
│     Launch exists only in RunSummaryPanel (sidebar).
│     On mobile (< lg, sidebar collapsed): Launch is HIDDEN unless user expands summary.
│     This is a blocking UX defect for mobile users.
│
│   RunSummaryPanel (Step 3):
│   - Shows "🚀 Launch" button (disabled when no models selected or isLoading)
│   - Shows "← Modify" back button (to Step 2)
│   - Estimated duration updates based on model count × row-count factor
│
│   (User clicks "🚀 Launch")
│   ├─ No models selected → validation error in ModelsStep "Select at least one model…"
│   └─ Valid → markComplete('models') → handleLaunch() → handleSubmit()
│       → POST /runs with formData
│       ├─ ✗ API error → ErrorAlert in ModelsStep + isSubmitting=false (user can retry)
│       └─ success → toast "Run created — experiment queued"
│           → launchState = 'animating'
│
│
→ [Launch Animation Screen]
│   Full-screen overlay (no navigation)
│   Spinner + 4 sequential messages at 600 ms intervals:
│     "Reading data…" → "Configuring models…" → "Optimising search space…" → "Launching experiment…"
│   Messages animate: pending=gray, current=blue+bold, completed=green+"✓"
│   After 4th message → launchState = 'done' → router.push(/runs/{id})
│
│
→ [S15: Run Detail]
```

**Dirty-state / navigation guard:**
```
At any point during Steps 1–3 (if form is dirty):
│   isDirty = true when: file selected OR existing dataset chosen OR any step completed
│   │
│   (User clicks browser back / refresh)
│   → browser fires beforeunload → native "Leave site?" dialog
│   │
│   (User clicks "← Back" in PageHeader)
│   → guardedNavigate() → if dirty → [ConfirmDialog: "Leave without saving?"]
│       ├─ "Leave" → navigate to /runs, isDirty cleared
│       └─ "Keep editing" → stay on wizard
```

---

### 3.4 Flow 3 — Runs Dashboard

```
Entry: /runs (authenticated)

[S3-S7: Runs Dashboard]
│   Auth guard: anonymous → /login?redirect=/runs
│   Auth degraded → ErrorBanner (dismissible) + dashboard continues
│
│   Loading state: full skeleton (header, KPI bar, tabs, 5 row skeletons)
│   ✗ Fetch error: ErrorAlert with "Retry" → re-triggers fetchRuns()
│
│   [KPI bar — RunKPIs component]
│   Shows: total runs, active (RUNNING+QUEUED+CREATED), best score, completed count
│   [ASSUMPTION: exact KPI definitions inferred from component usage]
│
│   [Tab filters — aria tablist]
│   ALL (total from server) | Active (RUNNING+QUEUED+CREATED) | Completed | Failed | Cancelled
│   ⚠ Counts for non-ALL tabs are client-side (first-page only) — may undercount.
│
│   [Search field] — filters by: dataset name, target column, task type, run ID
│   [Sort] — Date ↓ / Updated ↓ / Score ↓
│
│   [Runs table — desktop ≥ sm]
│   Columns: Run ID (8-char monospace) | Dataset | Status | Best Score | Created | Actions
│   RUNNING row: blue-50 bg + left blue border + green pulse dot
│   QUEUED/CREATED row: blue-50 bg + left blue border + yellow dot
│   Actions: "View" link + "Delete" button (terminal states only)
│
│   [Runs cards — mobile < sm]
│   Stacked cards with same visual highlighting and same actions
│
│   [Empty state — no runs ever]
│   3-step onboarding guide (Upload CSV / Configure / Get best model) + "Create your first run" CTA
│
│   [Empty state — filter active, no matches]
│   Search icon + "No runs match this filter" + "Clear filters" button
│
│   [Load more button]
│   Visible only: activeTab === 'ALL' AND searchQuery === '' AND hasMore
│   ⚠ Filtered/searched views cannot paginate beyond 50 results.
│   → loadMoreRuns() appends next page (offset += 50)
│
│   Polling: GET /runs?limit=50 every 10 s (suspended when tab hidden, resumed on focus)
│   Merge strategy: new first-page data updates matching rows; extra pages are preserved.
│
│   (User clicks "+ New Run") → /runs/create
│   (User clicks "View") → /runs/{id}
│   (User clicks "Delete") → ConfirmDialog
│       ├─ "Delete" → DELETE /runs/{id} → optimistic removal from list + toast
│       └─ "Cancel" → dialog closed
│   (User clicks "Logout") → POST /auth/logout → /login
```

---

### 3.5 Flow 4 — Run Monitoring (Active Run)

```
Entry: /runs/{id} with status RUNNING, QUEUED, or CREATED

[S15: Run Detail — Active]
│   useRunMonitoring(runId):
│   ├─ GET /runs/detail/{runId} → initial snapshot
│   ├─ GET /runs/{runId}/phases → phase polling every 1.5 s
│   ├─ EventSource /updates/{runId} → SSE stream
│   └─ Tab visibility → refetchSnapshot on focus
│
│   SSE connection states (ConnectionStatus indicator):
│   ● green pulse "Real-time connected · Xs ago"
│   ● orange pulse "Reconnecting…"
│   ● gray "Snapshot only · Xs ago"
│
│   {QUEUED / CREATED}
│   Yellow info banner ("This run is queued and will start shortly")
│   PhaseBreakdown: phases if available
│   Config grid: always visible
│   Header actions: StatusBadge + "Cancel Run" button
│
│   {RUNNING}
│   ProgressBar: overall % + current phase label + ETA (live countdown) + confidence badge
│   RunTimeline: phase-by-phase progress bars with elapsed / estimated / remaining times
│   PhaseBreakdown: same data, more detail (running phase has live elapsed timer)
│   ETA countdown: decremented locally every 1 s between SSE pushes
│   Header actions: StatusBadge + ConnectionStatus + "Cancel Run"
│
│   [Cancel Run flow]
│   (User clicks "Cancel Run")
│   → ConfirmDialog "Cancel run #XXXXXXXX? Cannot be undone."
│       ├─ "Cancel Run" → PATCH /runs/{id}/cancel
│       │   ├─ success → dialog closes + toast "Run cancelled"
│       │   │   SSE or next poll updates status to CANCELLED
│       │   └─ ✗ error → toast error, dialog stays open [ASSUMPTION]
│       └─ "Keep" → dialog closed
│
│   SSE error → handleSseError() → GET /runs/detail/{runId} to re-sync
│   SSE COMPLETED event → refetchResults() + confetti (respects prefers-reduced-motion)
│   → transitions to {COMPLETED} state without page reload
```

---

### 3.6 Flow 5 — Results View (Completed Run)

```
Entry: /runs/{id} with status COMPLETED

[S15: Run Detail — Completed]
│
│   Header actions:
│   - ConnectionStatus (snapshot mode, SSE disabled for terminal runs)
│   - StatusBadge "Completed"
│   - "Share" button → copies /runs/{id} URL to clipboard + toast
│     "Link copied — valid for logged-in members"
│   - "Export PDF" button (disabled until results loaded)
│   - No "Cancel Run" button
│
│   [S30: ResultsDashboard — dark-themed]
│   Staggered reveal animation (8 sections, 150 ms apart):
│
│   Level 1 — Synthesis (5-second overview):
│   ├─ ScoreDonut SVG (animated fill) + Champion name + score + std dev + vs-baseline gain badge
│   └─ KPI cards (animated count-up):
│       Baseline | CV→LB gap (if holdout available) | Models evaluated | Duration | Train/Test rows
│
│   Warnings banner (if triggered):
│   - Score > 0.99 → "verify no target leakage"
│   - Score near 0 for error metric → "verify no data leakage"
│   - Cross-fold CV% > 15% → "model stability uncertain"
│   - Underperforms baseline → "consider reviewing feature engineering"
│   - Very short duration with large dataset → "unusually fast"
│
│   Level 2 — Analysis:
│   ├─ ModelRankingChart: SVG bar chart (gridlines, error bars ±std, baseline marker, colour-coded)
│   ├─ Pipeline Phases: proportional phase-duration bars
│   ├─ Feature Importance: top 15 features by ΔCV, bar chart with model attribution
│   └─ Outputs: artifact cards (model, report, export_csv, diagnostic) — hover reveals Download
│
│   Level 3 — Diagnostics (if failures/exclusions present):
│   ├─ Failed candidates breakdown by reason
│   └─ Excluded candidates breakdown by reason
│
│   Level 3 — Files: log/diagnostic artifacts as compact list rows
│
│   ⚠ "CV → LB gap" uses ML-competition jargon ("LB" = leaderboard) —
│     may confuse non-specialist users.
│   ⚠ ModelRankingChart SVG has fixed label column of 140 px — long model names may
│     truncate on narrow viewports.
│   ⚠ Export PDF button disabled when results are null but shows no tooltip explaining why.
│
│   [Export PDF flow]
│   (User clicks "Export PDF")
│   → toast "Generating PDF…"
│   → dynamic import of exportPdf.ts → client-side PDF generation
│   ├─ success → file download triggered + toast "PDF downloaded"
│   └─ ✗ error → toast "PDF export failed"
│
│   {FAILED}
│   Red error panel: "Execution failed. Check the worker logs for details."
│   PhaseBreakdown: shows which phase failed
│   Config grid: always shown
│   ⚠ No specific error message from the run — user must access worker logs externally.
│
│   {CANCELLED}
│   Gray info banner: "This run was cancelled."
│   PhaseBreakdown if any phases ran
│   Config grid: always shown
```

---

## 4. Screen Inventory

| ID | Screen | Route | Status |
|---|---|---|---|
| E1 | Landing page | `/` (anonymous) | Implemented |
| S2 | Login | `/login` | Implemented |
| S3–S7 | Runs dashboard | `/runs` | Implemented |
| S8–S10 | Create Run — Dataset step | `/runs/create` | Implemented |
| S11–S12 | Create Run — Configure step | `/runs/create` (wizard) | Implemented |
| S13–S14 | Create Run — Models step | `/runs/create` (wizard) | Implemented |
| S13 | Run Summary Panel (sidebar) | Wizard steps 2–3 | Implemented |
| — | Launch animation | `/runs/create` (overlay) | Implemented |
| S15–S19 | Run Detail | `/runs/[id]` | Implemented |
| S30 | Results Dashboard | Embedded in S15 (COMPLETED) | Implemented |
| — | 404 / Not Found | — | **Missing** |

---

## 5. Component Inventory

### 5.1 Global Components

| Component | Purpose | States |
|---|---|---|
| `StatusBadge` | Run lifecycle badge | CREATED / QUEUED / RUNNING / COMPLETED / FAILED / CANCELLED |
| `ConnectionStatus` | SSE health indicator | connected / reconnecting / snapshot-only |
| `ErrorAlert` | Inline error surface | dismissible / with-retry / static |
| `ConfirmDialog` | Destructive action gate | idle / loading / dangerous (red CTA) |
| `PageHeader` | Page title + back + actions | — |
| `LoadingSpinner` | Generic loading state | sm / md / lg |
| `SkeletonCard`, `SkeletonLine`, `SkeletonBlock` | Skeleton loading | — |
| `ErrorBoundary` | Top-level React error catch | — |

### 5.2 Domain Components

| Component | Purpose |
|---|---|
| `RunForm` | Wizard orchestrator (state + handlers) |
| `WizardStepper` | Step indicator nav (clickable when completed) |
| `DatasetStep` | Step 1: upload / select / sample |
| `ConfigureStep` | Step 2: target, metric, CV strategy |
| `ModelsStep` | Step 3: presets + custom model toggles |
| `StepTransition` | Direction-aware slide animation between steps |
| `RunSummaryPanel` | Sticky sidebar (steps 2–3); contains Launch CTA |
| `RunKPIs` | KPI bar on runs list |
| `ProgressBar` | Overall run progress + ETA |
| `PhaseBreakdown` | Phase-level progress detail |
| `RunTimeline` | Visual phase timeline (active runs) |
| `ResultsDashboard` | Dark-themed complete results view |

### 5.3 Interaction States Inventory

| Element | States Handled |
|---|---|
| CSV upload zone | idle / dragging / file-selected / uploading(%) / error |
| Dataset dropdown | loading / loaded / error / schema-loading / schema-error / schema-ready |
| Wizard stepper node | pending / current / completed (clickable) |
| Run row | normal / active (RUNNING, blue highlight) / queued (yellow dot) |
| Launch button | disabled(no-models) / enabled / loading(launching) |
| Cancel button | enabled / loading(cancelling) / hidden(terminal states) |
| Export PDF button | disabled(no-results) / enabled / loading(exporting) |
| Score display | animated count-up / final value / — (null) |

---

## 6. State and Edge Case Enumeration

### 6.1 Authentication Edge Cases
- **Degraded session:** `/auth/me` fails with non-401 → app continues with last-known user; error banner shown and dismissible. After dismissal, subsequent auth failures are silent.
- **Session expiry mid-flow:** 401 during any API call → `ApiError { status: 401 }` → individual page redirects to login (not handled uniformly — each page's useEffect guards this separately).
- **Tab restored after long absence:** `window focus` event triggers `checkAuth()` — may redirect to login if session expired.

### 6.2 Run Creation Edge Cases
- **Large file (> 50 MB):** Client-side size check; clear error with actual file size shown.
- **Non-CSV file:** Extension check; clear error.
- **CSV parse failure:** `parseCsvPreview` catch → "Failed to parse CSV file."
- **Upload failure (network):** "Upload failed — please try again." (file stays selected, user can retry.)
- **Schema fetch failure for existing dataset:** Inline error; "Continue" button gated until resolved.
- **Zero columns returned:** "Dataset columns could not be loaded — try a different dataset."
- **Target column auto-detection failure:** Falls back to manual selection with no inferred task type; taskType remains at default.
- **No models selected on launch:** Validation error shown in ModelsStep; launch blocked.
- **API error on run creation:** ErrorAlert shown in ModelsStep; form is not reset (user can retry or modify).
- **Browser refresh/navigate during dirty form:** `beforeunload` event fires native confirm dialog.

### 6.3 Run Monitoring Edge Cases
- **SSE connection fails:** `handleSseError` → HTTP snapshot re-fetch → UI remains on last known state; ConnectionStatus shows "Reconnecting…" then "Snapshot only."
- **Results fetch fails on COMPLETED:** `ErrorAlert` with retry button (`refetchResults`). Dashboard not shown until resolved.
- **Run transitions to terminal while user is on detail page:** SSE update triggers state change; COMPLETED fires confetti + results fetch; no page reload needed.
- **ETA not yet available:** `etaRemainingSeconds` is null → ETA section not rendered; only phase label shown.
- **ETA confidence is 'none':** ETA displayed but confidence badge hidden.
- **Tab hidden during active run:** Phase polling interval cleared; SSE remains open; visibility-change handler re-syncs on return.
- **Phases not yet started (empty):** `PhaseBreakdown` returns null; `RunTimeline` receives empty array; nothing rendered for phase sections.

### 6.4 Results Dashboard Edge Cases
- **No model scores:** ModelRankingChart returns null; section hidden.
- **No baseline score:** Baseline KPI card shows "—"; gain badge not rendered.
- **No holdout score:** CV→LB gap card not rendered.
- **No feature importance:** Feature section hidden.
- **No artifacts:** Primary artifacts section hidden; files section hidden.
- **No diagnostics:** Diagnostics section hidden.
- **prefers-reduced-motion:** Count-up animations, donut animation, stagger reveals, and confetti all skip or run instantly.
- **Champion score > 0.99:** Data-leakage warning generated.
- **PDF export with results null:** Button is disabled (but no tooltip explains why).

---

## 7. Gap Analysis

### 7.1 Missing Screens
| Gap | Impact | Recommendation |
|---|---|---|
| No 404 / Not Found page | Medium | Add `app/not-found.tsx` with back-to-runs link |
| No registration / sign-up flow | Low (MVP scope) | Acceptable — demo-only product |
| No user profile / settings screen | Low (MVP scope) | Acceptable for now |
| No run-edit / run-clone screen | High | Users recreate runs from scratch on config mistakes |

### 7.2 Broken or Incomplete Transitions
| Issue | Location | Fix |
|---|---|---|
| Mobile Launch button hidden | ModelsStep | Add `Launch` button directly in ModelsStep footer on `< lg` screens |
| `Load more` disabled under filters | Runs dashboard | Enable pagination for filtered views with server-side filtering params |
| Tab counts undercount on large datasets | Runs dashboard | Move filtered counts server-side or add "(approx.)" caveat |
| Phase descriptions keyboard-inaccessible | PhaseBreakdown | Replace `title` attr with `aria-describedby` tooltip or inline expandable row |

### 7.3 Inconsistent Patterns
| Issue | Recommendation |
|---|---|
| `/runs/detail/{id}` vs `/runs/{id}` API path | Standardise to REST convention `/runs/{id}` |
| `modelFamilies` raw keys in ConfigRow | Apply `MODEL_DISPLAY` map in run detail config grid |
| `Points d'attention` French text | Replace with "Warnings ({n})" |
| Dark `ResultsDashboard` bg hardcoded | Use CSS custom property or accept as intentional with documentation |
| Demo credentials in JS bundle | Move to server-side env var, inject via API endpoint |

### 7.4 Scalability Risks
| Risk | Context |
|---|---|
| Client-side filtering/sorting of 50-item page | Works for MVP; at 500+ runs per user, server-side filtering essential |
| `modelFamilies` hardcoded to 7 | Adding families requires UI code change |
| Phase codes hardcoded in two places (`PhaseBreakdown` and `ResultsDashboard`) | Centralise phase metadata in shared `phaseLabels.ts` (partially done) |
| `ResultsDashboard` top-15 feature importance hardcoded | Should be configurable or server-paginated |
| No run-level access control in UI | Any authenticated user can view/cancel/delete any run by ID |

---

## 8. Implementation Priorities

**P0 — Blocks shipping:**
1. Add Launch button to `ModelsStep` footer for mobile users.

**P1 — Should fix before broader rollout:**
2. Fix "Points d'attention" localisation bug.
3. Apply `MODEL_DISPLAY` names in Run Detail config grid.
4. Add tooltip/explain to disabled "Export PDF" button.
5. Move demo credentials out of client bundle.
6. Standardise API path `/runs/detail/{id}` → `/runs/{id}`.

**P2 — Quality of life:**
7. Enable `Load more` under filter/search tabs.
8. Server-side filtered tab counts.
9. Phase description accessibility (keyboard + touch).
10. Add `app/not-found.tsx`.
11. Run clone / duplicate from detail page.

**P3 — Scalability (post-MVP):**
12. Server-side filtering, sorting, and search.
13. Cross-run comparison view.
14. User role and run-level access control.
