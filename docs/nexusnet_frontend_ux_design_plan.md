# NEXUSNET Stage 4 — Story-Based Operator UX Design Plan

**System:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System  
**Document:** Story-Based Frontend UX Design & Architectural Plan  
**File:** `nexusnet_frontend_ux_design_plan.md`  
**Date:** 2026-11-13  
**Status:** **PROPOSED PLAN — AWAITING USER APPROVAL (EXECUTION GATE ACTIVE)**  

---

> [!IMPORTANT]
> **Synthetic Simulation Governance Notice & Frontend Boundary Invariants**  
> NEXUSNET is a controlled synthetic simulation designed to evaluate predictive network telemetry intelligence, pattern-based issue categorization, and operator decision support for Network Operations Center (NOC) teams. It is not derived from live mobile network carrier or subscriber data. 
>
> **Mandatory UI Design Constraints:**  
> 1. **Pattern-Based Assessment, Not Physical Root Causes:** The UI must display *likely issue categories*, *possible explanations*, or *pattern-based assessments*. It must never present diagnoses of exact physical causes such as optical fiber cuts, DDoS floods, software memory bugs, or extreme weather events.
> 2. **Investigation Guidance, Not Automated Repair:** The UI must label actionable recommendations as *recommended investigation areas*. Recommendations represent general engineering troubleshooting workflows (e.g., optical loopback tests, RF antenna checks, thermal sensor audits, firmware reviews) and must never claim automated network remediation.
> 3. **Strict Prediction-Time Data Only:** All operator displays (predictions, risk levels, explanations, priority scores, and work queue rankings) must derive exclusively from prediction-time telemetry and frozen ML models. Ground-truth metadata must never be shown as live real-time outputs.
> 4. **Illustrative Demonstration Overlay:** The `Demonstration_Status` field must only be surfaced as an optional post-hoc audit/demonstration overlay, clearly marked as an illustrative benchmark feature.

---

## 1. Frontend Audit Summary

An exhaustive audit of the `frontend` directory and its source assets confirms:
- **Core Stack:** React 18.3.1, TypeScript 5.5.3, Vite 8.3.5, Tailwind CSS 3.4.10, React Router DOM 7.18.4, Leaflet 1.9.4, and Recharts 2.12.7.
- **Design System:** The Averon SaaS Design System (exported from Google Stitch), featuring luminous `#FAF9FF` atmospheric backgrounds, floating frosted-glass navigation capsules, generous squircle cards (`rounded-[28px]`), `Plus Jakarta Sans` typography paired with `Newsreader` serif italics, and `JetBrains Mono` for telemetry values.
- **Current State:** The active workspace directory (`DSA CP DATASET/frontend/`) contains project configurations, installed `node_modules/`, and a compiled `dist/` bundle. The uncompiled source code (`src/`) is verified in the identical sister extraction directory `ds-frontend-main/frontend/src/`.
- **Primary Functional Gaps:** The existing frontend is focused on single-asset manual telemetry entry (`AnalyzeTelemetry`) and hardcoded Mumbai map nodes. It lacks:
  1. A whole-fleet network overview for the 500 worldwide assets.
  2. An operating-mode switcher (`Surveillance`, `Balanced`, `Dispatch`).
  3. A prioritized operator work queue ranked strictly by `Priority_Score`.
  4. A dedicated asset detail and deep investigation page (the current route redirects to `/`).
  5. Stage 3 explainability integration (synthesized 7-part narratives, 5-point SOP checklists).
  6. Dynamic asset management with unobserved state handling ("No telemetry available yet").

---

## 2. Existing Frontend Strengths

1. **Aesthetic Excellence:** High-fidelity implementation of the Averon SaaS Design System, delivering an executive-grade NOC visual identity.
2. **Solid Cartography Baseline:** Mature Leaflet cartography implementation with CartoDB Positron tiles, custom HTML beacon markers, and vector overlays.
3. **Responsive Foundations:** Built with Tailwind CSS, supporting desktop and tablet viewports, mobile navigation drawers, and accessible layouts.
4. **Interactive AI Assistant:** The `NocChatbot` drawer is already integrated with session management, voice input hooks, and suggested query chips.
5. **Robust Component Tooling:** Full integration of Lucide React and Google Material Symbols Outlined.

---

## 3. Existing Frontend Limitations

1. **Disconnected Operator Experience:** Pages feel like separate tools (a manual form, a local map, a trends chart) rather than a continuous triage story.
2. **Single-Asset Bias:** The Command Center displays only the most recent manual input; it does not monitor the 500 fleet assets.
3. **Hardcoded Mock Nodes:** The GIS map is restricted to 4 hardcoded Mumbai sites rather than the 500 global NEXUSNET assets.
4. **Obsolete Model Taxonomy:** Code references SVM and DBSCAN rather than the verified Stage 2 `HistGradientBoostingClassifier` and Stage 3 intelligence outputs.
5. **No Dedicated Investigation Route:** Clicking an asset in the current frontend redirects back to the home page (`<Navigate to="/" replace />`).

---

## 4. Recommended Frontend Architecture

The upgraded frontend architecture transforms NEXUSNET into a unified, story-driven operational cockpit:

```mermaid
flowchart TD
    subgraph DataLayer ["Intelligence & State Layer"]
        DS["Stage 3 Intelligence Outputs<br>• nexusnet_operator_intelligence_output.csv (3,500 rows)<br>• nexusnet_operator_work_queue.csv (427 alerts)<br>• nexusnet_chatbot_knowledge_base.json"]
        API["FastAPI Backend / Client Cache<br>(http://localhost:8000)"]
        CTX["IntelligenceContext<br>• Active Operating Mode (Surveillance / Balanced / Dispatch)<br>• Active Work Queue & Filters<br>• Asset Watchlist & Task State"]
    end

    subgraph UserStory ["Story-Based Operator Navigation"]
        S1["Step 1: Network Overview<br>(/overview)<br>Fleet Health & Health Score"]
        S2["Step 2: Operating Mode Selection<br>(Surveillance / Balanced / Dispatch)"]
        S3["Step 3: Prioritized Work Queue<br>(/work-queue)<br>Ranked by Priority_Score"]
        S4["Step 4: Asset Detail & Investigation<br>(/assets/:id)<br>Telemetry, AI Evidence & SOP Checklist"]
        S5["Step 5: Operational Action<br>Create Task / Monitor / Resolve"]
        S6["Step 6: Geographic Spatial View<br>(/map)<br>500 Worldwide Assets & Regional Clusters"]
        S7["Step 7: Asset Management<br>(/assets)<br>Inventory Oversight & New Node Provisioning"]
    end

    DS --> API --> CTX
    CTX --> S1 --> S2 --> S3 --> S4 --> S5
    CTX --> S6
    CTX --> S7
```

---

## 5. Story-Based User Flows

### JOURNEY 1 — Morning Network Review (Fleet Health Assessment)
1. **Operator Opens Dashboard:** The NOC engineer logs in or opens `http://localhost:3000`.
2. **Immediate Fleet Overview:** The top hero section displays 4 high-level fleet metric cards:
   - **Total Fleet Assets:** `500`
   - **Nominal / Healthy Assets:** `432` (86.4%)
   - **Watchlist / Surveillance Assets:** `46` (9.2%)
   - **Critical Priority Assets:** `22` (4.4%)
   - **Active Degradation Incidents:** `18`
3. **Regional & Technology Breakdown:** Visual breakdown charts show asset distributions across 6 continents and technologies (5G NR vs. 4G LTE).
4. **Operating Mode Selection:** The operator selects an operating stance via the global mode pill dock:
   - **Surveillance Mode ($\tau \ge 0.35$):** 427 alerts flagged (Maximum sensitivity, pre-incident surveillance).
   - **Balanced Mode ($\tau \ge 0.50$):** 306 alerts flagged (Standard operational triage setting).
   - **Dispatch Mode ($\tau \ge 0.55$):** 286 alerts flagged (High specificity, field truck-rolls).
5. **Dashboard Updates in Real Time:** All counters, top-risk preview lists, and the geographic mini-map update instantly based on the selected mode.

### JOURNEY 2 — Investigate a High-Risk Asset (Queue-to-Action)
1. **Accessing the Work Queue:** The operator clicks "View Work Queue" or navigates to `/work-queue`.
2. **Prioritized Queue Inspection:** The queue displays flagged assets ranked strictly in descending order of `Priority_Score`:
   - Columns: Rank, Asset ID, Type, Location, Users, Predicted Probability ($P$), Risk Level, Likely Issue, Urgency, Priority Score, Action.
3. **Selecting Top Priority Asset:** Operator clicks Rank 1 asset (`NEX-00373`, Macro Cell Tower, Priority Score: `0.9172`, Urgency: `Critical`).
4. **Asset Detail View Opens (`/assets/NEX-00373`):**
   - **Header:** Displays `NEX-00373` (Macro Cell Tower • 5G NR • Sydney, Australia • 9,161 Connected Users).
   - **Telemetry Cards:** Shows current 8 metrics with nominal baseline comparisons.
   - **6-Hour & 24-Hour Velocity:** Displays latency (+45.0 ms vs. last reading, +52.0 ms vs. same hour yesterday).
   - **AI Risk & Confidence:** Model predicts an **83.1% probability** of degradation at the next 6-hour interval. Confidence: **Very High**.
   - **Likely Issue Category:** `Backhaul_Degradation_Pattern`.
   - **Synthesized Explanation:** Displays the complete 7-part plain-language evidence narrative.
   - **Actionable SOP Checklist:** Displays the 5-point Backhaul Investigation SOP.
5. **Action Execution:** Operator clicks "Create Investigation Task", adds triage notes, and assigns the task to transport engineering.
6. **Return to Queue:** The queue reflects the updated ticket status (`Investigating`).

### JOURNEY 3 — Explore the Geographic Map (Spatial Spatial Analysis)
1. **Opening Cartography View:** Operator navigates to `/map`.
2. **Worldwide Asset Distribution:** The interactive Leaflet map displays all 500 assets across global regions.
3. **Semantic Marker Coloring:**
   - Green markers: Nominal operation ($P < 0.35$).
   - Yellow markers: Medium urgency / Watchlist ($0.35 \le P < 0.50$).
   - Orange markers: High urgency ($0.50 \le P < 0.70$).
   - Pulsing Red radar markers: Critical priority ($P \ge 0.70$ with acute breach).
4. **Filtering Controls:** Operator filters by Continent (e.g., `Asia`), Technology (`5G NR`), or Operating Mode (`Balanced`).
5. **Selecting an Asset Marker:** Clicking a marker opens a slide-out preview drawer showing:
   - Asset summary and location details.
   - Current KPI readout.
   - Predicted degradation probability and likely issue category.
   - Recommended action summary.
   - "Open Full Investigation" button linking directly to `/assets/:id`.

### JOURNEY 4 — Understand an AI Alert (Explainability & Trust)
1. **Operator Reviews Flagged Asset:** While viewing an alert, the operator clicks "Why was this flagged?".
2. **4-Part Structured Explanation Display:**
   - **What happened?** Latency jumped +45 ms; packet loss elevated to 3.8%.
   - **Why may it have happened?** Transport backhaul indicators breached SLA limits while radio transmission power remained nominal (`Backhaul_Degradation_Pattern`).
   - **What may happen next?** Model predicts an 83% likelihood of service degradation at the next observation cycle.
   - **What should the operator do?** Execute the Backhaul Investigation SOP (verify router queue health, run optical loopback tests).
3. **Chatbot Deep-Dive:** The operator clicks "Ask NOC Assistant" to query the knowledge base: *"Why is this not categorized as congestion?"* The chatbot explains that traffic load (62%) and resource utilization (58%) are well below the 80% congestion threshold.

### JOURNEY 5 — Add or Manage an Asset (Inventory & Provisioning)
1. **Accessing Asset Management:** Operator navigates to `/assets`.
2. **Adding a New Site:** Operator clicks "+ Provision New Asset".
3. **Form Entry & Validation:**
   - Asset ID / Name (e.g., `NEX-00501` / Singapore Central Node).
   - Asset Type: `Macro Cell Tower`, `Base Station`, `Small Cell`, or `Network Gateway`.
   - Technology: `5G NR` or `4G LTE`.
   - Location: Country, City, Region, Latitude, Longitude, Timezone.
   - Capacity: Max Connected Users and Criticality Weight.
4. **Safe Post-Creation State:** Upon saving:
   - Asset appears immediately in the asset table and on the GIS map.
   - Telemetry status explicitly displays: **"No telemetry available yet"**.
   - Model prediction explicitly displays: **"Prediction will appear after the next scheduled observation"**.
   - Zero fake or hallucinated predictions are shown.

---

## 6. Definition of Main Pages

### Page 1: Network Overview Dashboard (`/` or `/overview`)
- **Purpose:** Immediate situational awareness of total fleet health.
- **Key Sections:**
  - Fleet Health KPI Banner (Total: 500, Healthy, Watchlist, Critical, Active Incidents).
  - Operating Mode Status Pill (Displays active mode, sensitivity profile, and flagged count).
  - Geographic Mini-Map Preview (Global marker overview).
  - Breakdown Grids (Asset Type, Technology 4G/5G, Continents).
  - Top 5 Urgent Attention Assets Card.
  - Recent Operational Alerts Ticker.

### Page 2: Operator Work Queue (`/work-queue`)
- **Purpose:** Primary operational triage interface.
- **Key Sections:**
  - Mode Selection Bar: Surveillance ($\tau=0.35$), Balanced ($\tau=0.50$), Dispatch ($\tau=0.55$).
  - Search & Multi-Filter Bar: Search by ID, filter by Asset Type, Continent, Urgency, Likely Issue.
  - Ranked Interactive Work Queue Table:
    - Sortable by `Priority_Score` (default), Predicted Probability, Users, Urgency.
    - Expandable rows showing 2-line evidence summaries.
  - Quick Triage Action Buttons (Create Work Order, Add to Watchlist).

### Page 3: Asset Detail & Investigation Page (`/assets/:id`)
- **Purpose:** Single-asset deep diagnostic cockpit.
- **Key Sections:**
  - Asset Identity Header (ID, Type, Generation, City/Country, Coordinates, Users).
  - Live Telemetry Bento Grid (8 KPI cards with current values, 6h velocity $\Delta_1$, and 24h diurnal comparison $\Delta_{24\text{h}}$).
  - Historical Trend Charts (Recharts multi-metric timeline across scheduled observations).
  - AI Prediction & Confidence Panel (Probability radial gauge, statistical confidence tier).
  - 7-Part Synthesized Explanation Narrative Box.
  - Likely Issue Category & Symptom Match Card.
  - Action Directive & Standard 5-Point Investigation Checklist.
  - Operator Action Controls (Assign Ticket, Schedule Truck-Roll, Mark Monitored).

### Page 4: Geographic Network Map (`/map`)
- **Purpose:** Spatial topology and regional cluster analysis.
- **Key Sections:**
  - Fullscreen Leaflet Map with CartoDB Positron / OpenStreetMap tile layers.
  - Dynamic Marker Clustering and SVG radar beacons for critical nodes.
  - Global Filter Drawer (Filter by Region, Technology, Health Status, Operating Mode).
  - Slide-Out Asset Inspection Drawer (Quick telemetry readout and direct link to `/assets/:id`).

### Page 5: Asset Inventory & Management (`/assets`)
- **Purpose:** Fleet catalog oversight, metadata auditing, and asset provisioning.
- **Key Sections:**
  - Comprehensive Asset Table (Search, filter, paginate all 500 assets).
  - Provision New Asset Modal Form (Full geographic and capacity validation).
  - Unobserved Asset State Badges ("No telemetry available yet").
  - Export Asset Inventory (CSV download).

### Page 6: AI Explanation & NOC Chatbot Panel (Persistent Drawer)
- **Purpose:** On-demand domain knowledge and alert interpretation.
- **Key Sections:**
  - Interactive Conversational Drawer (Accessible from any screen via floating action button).
  - Pre-Scripted Guided Question Chips ("Why is this asset flagged?", "Explain Backhaul SOP").
  - Grounded Knowledge Base Integration (Strict adherence to `nexusnet_chatbot_knowledge_base.json`).
  - Voice Input Support (Web Speech API).

---

## 7. Recommended Component Structure

```text
src/
├── App.tsx                          (Main application container & provider tree)
├── main.tsx                         (Entrypoint mount)
├── index.css                        (Tailwind directives & Averon animations)
├── api/
│   ├── client.ts                    (NEXUSNET API client & endpoints)
│   └── hooks.ts                     (Data fetching & polling hooks)
├── components/
│   ├── common/
│   │   ├── AmbientGlow.tsx          (Radial background glow fields)
│   │   ├── GlobalSearch.tsx         (Quick asset lookup modal)
│   │   ├── ModeSelectorPill.tsx     (Surveillance / Balanced / Dispatch mode toggle)
│   │   ├── NocChatbot.tsx           (Slide-out AI conversational assistant)
│   │   ├── OfflineBanner.tsx        (Backend connection banner)
│   │   ├── RiskBadge.tsx            (Consistent color-coded risk badge)
│   │   └── UrgencyBadge.tsx         (Critical / High / Medium / Low urgency pill)
│   ├── layout/
│   │   ├── Header.tsx               (Sticky frosted navigation header with dock)
│   │   ├── Footer.tsx               (Minimal Averon footer)
│   │   └── PageContainer.tsx        (Standardized container with breadcrumb story navigation)
│   ├── overview/
│   │   ├── FleetHealthCards.tsx     (Total assets, healthy, watchlist, critical, incidents)
│   │   ├── OperatingModeSummary.tsx (Active mode alert count & sensitivity profile)
│   │   ├── BreakdownCharts.tsx      (Asset-type, technology, and regional distribution)
│   │   └── TopRiskyAssetsCard.tsx   (Top 5 urgent assets preview)
│   ├── workqueue/
│   │   ├── WorkQueueHeader.tsx      (Mode toggle, search, filter chips)
│   │   ├── WorkQueueTable.tsx       (Ranked interactive queue with priority scores)
│   │   └── QuickActionModal.tsx     (Mark monitored / create task dialog)
│   ├── asset/
│   │   ├── AssetHeader.tsx          (Asset ID, type, technology, location, status)
│   │   ├── CurrentKpiCards.tsx      (8 telemetry metrics with nominal bounds)
│   │   ├── KpiTrendCharts.tsx       (Time-series line charts with 24h diurnal comparison)
│   │   ├── PredictionCard.tsx       (Probability gauge, confidence level, risk level)
│   │   ├── ExplanationCard.tsx      (Synthesized 7-part explanation narrative)
│   │   ├── LikelyIssueCard.tsx      (Pattern-based category & symptoms)
│   │   ├── RecommendationCard.tsx   (Action directive & 5-point SOP checklist)
│   │   └── AssetActionButtons.tsx   (Create task, add to watchlist, mark resolved)
│   ├── map/
│   │   ├── GlobalNetworkMap.tsx     (Leaflet GIS map with 500 assets)
│   │   ├── MapFilters.tsx           (Filter by continent, type, risk, mode)
│   │   └── AssetDrawer.tsx          (Slide-out quick asset preview drawer)
│   └── management/
│       ├── AssetListTable.tsx       (Searchable asset registry)
│       └── AddAssetModal.tsx        (New asset creation form with validation)
├── context/
│   ├── IntelligenceContext.tsx      (Holds active operating mode, work queue, and filters)
│   └── ThemeContext.tsx             (Dark/light mode)
└── types/
    ├── telemetry.ts                 (Core telemetry metrics, deltas, and rollings)
    └── intelligence.ts              (Full Stage 3 operator output schemas)
```

---

## 8. API Endpoint Plan

| Endpoint | Method | Response Payload Summary |
| :--- | :---: | :--- |
| **`GET /api/network/overview`** | GET | Fleet KPI summary, asset counts by health status, technology/regional breakdown, active incident tally. |
| **`GET /api/work-queue?mode={mode}`** | GET | Filtered and ranked queue of flagged assets for the requested mode, sorted descending by `Priority_Score`. |
| **`GET /api/assets/{asset_id}`** | GET | Asset metadata, latest prediction-time telemetry, model probability, likely issue, explanation, checklist. |
| **`GET /api/assets/{asset_id}/history`** | GET | Complete 28-reading time-series telemetry history ($t=0$ to $27$) for multi-variable trend charts. |
| **`GET /api/map/assets?mode={mode}`** | GET | Geographic coordinates, status, risk level, and priority for all 500 assets worldwide. |
| **`POST /api/assets`** | POST | Creates a new network asset; marks status as "No telemetry available yet" until next observation. |
| **`PUT /api/assets/{asset_id}`** | PUT | Updates existing asset configuration or metadata. |
| **`POST /api/assets/{asset_id}/actions`** | POST | Records an operator action: creates an investigation work order, adds to monitoring watchlist, or marks resolved. |
| **`POST /api/chatbot/ask`** | POST | Submits a natural-language query to the chatbot, grounded in `nexusnet_chatbot_knowledge_base.json`. |

---

## 9. Data Display & Formatting Rules

| Data Field | Raw / Underlying Value | Required UI Display Representation |
| :--- | :--- | :--- |
| **Asset ID** | `NEX-00214` | Monospace badge: `NEX-00214` |
| **Asset Type** | `Macro Cell Tower` | Title Case: `Macro Cell Tower` |
| **Technology** | `5G NR` | Pill Badge: `5G NR` (Purple) or `4G LTE` (Blue) |
| **Location** | `Bengaluru, India` | City, Country: `Bengaluru, India` |
| **Predicted Probability** | `0.7241` | Rounded Percentage: `72%` |
| **Risk Level** | `High` | Color Badge: `High` (Orange) |
| **Confidence Level** | `High Confidence` | Muted Label: `High confidence (Statistical estimate)` |
| **Likely Issue Category** | `Congestion_Like_Pattern` | Human-Readable: `Congestion-Like Pattern` |
| **Recommended Action** | *Directive string* | Clean Prose: `"Check traffic distribution, resource utilization, and capacity margin."` |
| **Recommended Urgency** | `Critical` / `High` / `Medium` / `Low` | Urgency Pill: `Critical` (Red), `High` (Orange), `Medium` (Yellow), `Low` (Green) |
| **Priority Score** | `0.8245` | Decimal metric: `0.82` (Bold with visual score bar) |
| **Current Incident** | `1` vs. `0` | Status Pill: `Incident Active` (Red) or `No Active Incident` (Green) |
| **Unobserved Telemetry** | `null` / Newly added | Muted Italic: `No telemetry available yet` |
| **Unobserved Prediction** | `null` / Newly added | Informational Box: `Prediction will appear after the next scheduled observation` |

---

## 10. Empty, Loading, and Error State Specifications

| State Type | Trigger Condition | Visual UI Representation & Guidance |
| :--- | :--- | :--- |
| **Loading State** | Initial page mount / API fetch | Subtle pulse skeleton screens mirroring target card/table dimensions with message: *"Loading network intelligence data..."* |
| **Empty Filter State** | Search query or filter yields 0 matches | Squircle container with search icon, message: *"No assets match the selected filters."*, and a single-click *"Reset Filters"* button. |
| **Error State** | Backend API unreachable (500 / Network Error) | Rose-accented container with warning icon, message: *"Unable to load network data. Ensure the backend is active at http://localhost:8000."*, and a *"Retry Connection"* button. |
| **No-Telemetry State** | Newly provisioned asset inspected | Gray-bordered informational panel: *"This asset has been provisioned but does not have telemetry data yet. Ingestion will begin at the next scheduled cycle."* |
| **No-Prediction State** | Asset with $<3$ observation warmup | Muted amber banner: *"Baseline history is compiling. Model prediction will be available after the next scheduled 6-hour observation."* |
| **No-Map-Data State** | Geofilters isolate an empty map region | Centered map notification banner: *"No assets match the selected map filters. Try broadening the regional or technology scope."* |

---

## 11. Design System Recommendations (Averon DNA)

1. **Substrate & Ambience:** Preserve `#FAF9FF` base substrate with 3 soft atmospheric radial glow fields (`AmbientGlow.tsx`).
2. **Navigation Dock:** Maintain the centered floating pill dock with active dark indicator capsules (`bg-slate-900 text-white shadow-sm`).
3. **Card Curvature & Elevation:** Standardize all content containers on squircle geometry (`rounded-[28px]` or `rounded-[32px]`), hairline borders (`border-slate-200/70`), and soft ambient shadows (`shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)]`).
4. **Typography Pairing:**
   - Primary Sans: `Plus Jakarta Sans` for body copy, table cells, metric labels, and buttons.
   - Editorial Serif: `Newsreader` (italic) for page titles, summary subtitles, and hero headings.
   - Monospace: `JetBrains Mono` for asset identifiers, timestamps, and numeric telemetry values.

---

## 12. Color Semantics and Iconography Recommendations

### Semantic Color Matrix
- **Emerald (`#059669` / `emerald-600`):** Nominal baseline, healthy assets, resolved status, low risk.
- **Amber (`#D97706` / `amber-500`):** Watchlist status, surveillance attention, medium urgency.
- **Orange (`#EA580C` / `orange-600`):** High risk, elevated probability, high urgency.
- **Rose (`#E11D48` / `rose-600`):** Critical priority, acute telemetry breach, immediate field dispatch.
- **Indigo (`#4F46E5` / `indigo-600`):** Primary branding, active navigation, informational badges.
- **Slate (`#64748B` / `slate-500`):** Inactive elements, unobserved states, baseline boundaries.

### Iconography Taxonomy
- Lucide React & Google Material Symbols Outlined:
  - `hub` / `cell_tower`: Macro Cell Tower & Base Station infrastructure.
  - `router`: Network Gateway & transport routing nodes.
  - `warning` / `error`: High and Critical urgency badges.
  - `check_circle`: Nominal operation / task resolution.
  - `biotech` / `psychology`: AI model predictions and explainability.
  - `tune` / `filter_list`: Operating mode switcher and queue filter controls.

---

## 13. Responsive Design Recommendations

- **Desktop ($>1280$px):** 3-column bento grids for telemetry cards, full interactive Leaflet map with persistent side panel, multi-column work queue table.
- **Laptop / Tablet ($768$px to $1279$px):** 2-column stacked bento layouts, map side panel transforms into an expandable bottom drawer, table enables horizontal scroll with sticky Asset ID column.
- **Mobile ($<768$px):** Single-column stacked layouts, sticky top header collapses into a slide-out hamburger navigation drawer, work queue switches from tabular format to stacked priority cards.

---

## 14. Accessibility Recommendations (WCAG 2.1 AA Compliance)

1. **Color Contrast:** All text elements adhere to a minimum contrast ratio of 4.5:1 against the `#FAF9FF` canvas.
2. **Non-Color Indicators:** Color badges are always paired with visible text labels or icons (e.g., Red badge includes `"Critical"` text and an alert icon).
3. **Keyboard Navigability:** Full keyboard navigation support (Tab, Enter, Escape) across the floating pill dock, work queue rows, search modal, and modal forms.
4. **Screen Reader Attributes:** Accessible `aria-label`, `aria-expanded`, and `role` attributes on all interactive controls, mode toggles, and modals.

---

## 15. Implementation Phases

```mermaid
flowchart LR
    P1["Phase 1<br>Design Tokens & Setup"] --> P2["Phase 2<br>Overview Dashboard"]
    P2 --> P3["Phase 3<br>Operator Work Queue"]
    P3 --> P4["Phase 4<br>Asset Detail & SOPs"]
    P4 --> P5["Phase 5<br>Global GIS Map"]
    P5 --> P6["Phase 6<br>Asset Management"]
    P6 --> P7["Phase 7<br>Chatbot Integration"]
```

- **Phase 1 — Frontend Setup & Design System Tokens:**
  - Copy and verify `src/` directory in the active workspace.
  - Verify Tailwind tokens, typography imports, and base layout wrappers.
  - Create standardized UI atoms (`RiskBadge`, `UrgencyBadge`, `ModeSelectorPill`).
- **Phase 2 — Network Overview Dashboard (`/overview`):**
  - Implement fleet health cards, operating mode summary, breakdown charts, and top risky assets.
- **Phase 3 — Operator Work Queue (`/work-queue`):**
  - Implement mode toggle, search/filters, ranked work queue table, and quick action modal.
- **Phase 4 — Asset Detail Page (`/assets/:id`):**
  - Implement asset header, live KPI cards, time-series charts, AI prediction card, 7-part explanation box, and 5-point SOP checklist.
- **Phase 5 — Geographic Network Map (`/map`):**
  - Upgrade Leaflet engine to render all 500 worldwide assets with mode-filtered radar markers and quick-preview drawer.
- **Phase 6 — Asset Management (`/assets`):**
  - Implement searchable asset inventory table, new asset provisioning modal, and safe unobserved state handling.
- **Phase 7 — Explanation Chatbot (`NocChatbot`):**
  - Ground the interactive assistant in `nexusnet_chatbot_knowledge_base.json` and Stage 3 guidelines.

---

## 16. Files That Will Need to Be Created

| Proposed File Path | Purpose & Contents |
| :--- | :--- |
| `src/context/IntelligenceContext.tsx` | Global state management for operating modes, work queue data, active filters, and task updates. |
| `src/types/intelligence.ts` | Complete TypeScript interfaces for Stage 3 operator intelligence schemas (39 columns). |
| `src/components/common/ModeSelectorPill.tsx` | Reusable 3-way toggle button for Surveillance, Balanced, and Dispatch modes. |
| `src/components/common/RiskBadge.tsx` | Standardized color-coded risk level badge. |
| `src/components/common/UrgencyBadge.tsx` | Standardized urgency indicator pill (Critical, High, Medium, Low). |
| `src/pages/WorkQueue.tsx` | Dedicated prioritized operator work queue page. |
| `src/pages/AssetDetail.tsx` | Dedicated asset investigation and deep diagnostic cockpit page. |
| `src/pages/AssetManagement.tsx` | Asset inventory oversight and new node provisioning page. |
| `src/components/asset/InvestigationChecklist.tsx` | Interactive 5-point SOP checklist component with completion checkboxes. |
| `src/components/asset/ExplanationNarrative.tsx` | Formatted 7-part plain-language evidence explanation box. |

---

## 17. Files That May Need to Be Modified

| Existing File Path | Planned Modifications |
| :--- | :--- |
| `src/App.tsx` | Update router routes: add `/work-queue`, replace redirect on `/assets/:id` with `AssetDetail`, add `/assets` management route. |
| `src/components/layout/Header.tsx` | Update navigation dock links to match the story flow: `Overview`, `Work Queue`, `Network Map`, `Asset Registry`, `Diagnostics`. |
| `src/pages/CommandCenter.tsx` | Upgrade from single manual input display to full fleet overview dashboard with 500-asset health summary cards. |
| `src/pages/NetworkMap.tsx` | Replace 4 hardcoded Mumbai nodes with dynamic 500-asset worldwide GIS data and operating mode filters. |
| `src/types/telecom.ts` | Update domain types to align with NEXUSNET asset types and Stage 3 schemas. |
| `src/api/client.ts` | Add API fetch helpers for `/api/work-queue`, `/api/network/overview`, and `/api/assets/:id`. |

---

## 18. Files That Must NOT Be Modified

> [!CAUTION]
> **Protected Project Artifacts (Zero Modification Boundary):**  
> To prevent data loss, breaking changes, or leakage, the following files must **never** be modified or overwritten during frontend development:
> 1. `nexusnet_worldwide_network_assets_14000.csv` (Original production telemetry)
> 2. `nexusnet_generation_metadata.csv` (Original ground-truth metadata)
> 3. `nexusnet_operator_intelligence_output.csv` (Stage 3 intelligence output)
> 4. `nexusnet_operator_work_queue.csv` (Stage 3 prioritized work queue)
> 5. `nexusnet_chatbot_knowledge_base.json` (Grounded knowledge base)
> 6. `models/improved_hist_gradient_boosting_model.joblib` (Frozen trained ML model)
> 7. `models/baseline_metadata.json` (Model pipeline configuration)
> 8. `validate_intelligence_layer.py` (Stage 3 verification test suite)
> 9. `build_stage3_intelligence_layer.py` (Stage 3 intelligence generator)
> 10. `X_train.csv`, `X_validation.csv`, `X_test.csv`, `y_train.csv`, `y_validation.csv`, `y_test.csv` (Supervised partition matrices)

---

## 19. Potential Risks and Mitigation Strategies

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| **Source Directory Misalignment:** `src/` currently missing in active `DSA CP DATASET/frontend/` folder. | **High** | Copy verified `src/` tree from sister directory `ds-frontend-main/frontend/src/` as Step 1 of Phase 1 implementation upon approval. |
| **Large Data Rendering Latency:** Rendering 3,500 test rows or 500 map nodes could impact UI responsiveness. | **Medium** | Implement client-side pagination, virtualized table rendering, and Leaflet marker clustering (`leaflet.markercluster`). |
| **Backend API Dependency:** Frontend requires a running backend at `http://localhost:8000`. | **Medium** | Build a dual-mode API client: if the backend is offline, gracefully fall back to local bundled JSON data derived from Stage 3 CSVs. |
| **Governance Boundary Breaches:** Accidental display of ground-truth causes or automated repair claims. | **High** | Enforce strict TypeScript schema validation prohibiting `Incident_Cause` and `Incident_Severity` from reaching user-facing view components. |

---

## 20. Questions Requiring User Approval Before Implementation

Before modifying any file, creating components, or installing packages, the following 3 decisions require user approval:

1. **Source Code Restoration:**  
   *Do you approve copying the uncompiled source code tree (`src/`) from `C:\Users\Arham\Downloads\ds-frontend-main\frontend\src` into `c:\Users\Arham\Downloads\DSA CP DATASET\frontend\src` so that we have the full TypeScript/React source code in the workspace?*

2. **Dual-Mode Data Architecture (Backend API vs. Direct Client Data Fallback):**  
   *Should the frontend include a built-in offline demonstration data loader (reading directly from Stage 3 JSON/CSV artifacts) in case the FastAPI backend process at `http://localhost:8000` is not running, ensuring the dashboard works immediately upon `npm run dev`?*

3. **Approval to Proceed with Phase 1:**  
   *Do you approve this story-based operator UX design plan, allowing us to proceed to Phase 1 (design tokens, layout wrappers, and core data structures)?*

---

## Plan Sign-Off
- **Reports Generated:** `frontend_audit_report.md` and `nexusnet_frontend_ux_design_plan.md` are complete and saved.
- **Execution Gate Active:** No frontend files have been modified, deleted, created, or installed. Awaiting user review and authorization.
