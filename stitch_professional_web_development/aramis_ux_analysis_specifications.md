# ARAMIS UX Analysis & Specifications

## 1. Executive Summary
**Product Purpose:** Web-based ML experimentation platform enabling users to:
- Upload tabular datasets
- Configure automated model search
- Launch and monitor runs
- Analyze results and export outputs

**Target Users:**
- Data practitioners running experiments on tabular data
- [ASSUMPTION] Data scientists / analysts with limited MLOps infrastructure

**Key Constraints:**
- Authentication required for core flows
- Long-running asynchronous processes (runs)
- Real-time updates via SSE (Server-Sent Events)
- Multi-phase execution pipeline
- Wizard-based configuration flow
- Strong dependency on backend state consistency

## 2. Global UX Observations
**Design Patterns Identified:**
- Page-based navigation (Next.js routing)
- Wizard pattern for run creation
- Dashboard + list + detail triad
- Real-time monitoring (SSE)
- Status-driven UI (StatusBadge, filters, KPIs)
- Reusable system components: PageHeader, ErrorAlert, ConfirmDialog, Loading/Skeleton

**System Consistency Assessment:**
- **Strong:** Error handling, Status representation, Loading states.
- **Moderate Risk:** Multiple async states (auth, SSE, run, results) handled independently.

**Major Risks:**
- **State explosion:** Auth + Run + SSE + Results complexity.
- **Temporal coupling:** UI depends on backend timing.
- **Partial data states:** Results might exist before run completion.
- **Navigation fragility:** Redirect logic tightly coupled to auth.

## 3. User Flows
- **Flow 1 (Auth):** Landing -> Login -> Dashboard.
- **Flow 2 (Dashboard):** List viewing, filtering, navigation to detail or creation.
- **Flow 3 (Create Run):** 3-step wizard (Dataset -> Configure -> Models) with launch animation and dirty-state guards.
- **Flow 4 (Monitoring):** Live updates via SSE, phase/progress/ETA tracking.
- **Flow 5 (Results):** Leaderboard analysis, insights, PDF export, and sharing.

## 4. Screen Specifications Summary
- **S1 (Home):** Entry point, value prop, auth redirect.
- **S2 (Login):** Credentials input, error handling.
- **S3/S4 (Dashboard):** KPI bar, tabs, filtered lists.
- **S8-S11 (Wizard):** Orchestration, Dataset upload, Configuration, Model selection.
- **S12 (Launch Animation):** Feedback during API submission.
- **S15-S18 (Run Detail):** Monitoring, SSE health, Results, Timeline.
- **S19 (Export/Share):** PDF generation, permalinks.

## 5. UX Gaps & Open Questions
- **Gaps:** No explicit onboarding, missing permanent SSE failure fallback, offline mode.
- **Ambiguities:** "Degraded" auth state meaning, exact validation rules, result timing.
- **Open Questions:** Authoritative state model (linear?), large list handling (pagination?), SLA for ETA accuracy.