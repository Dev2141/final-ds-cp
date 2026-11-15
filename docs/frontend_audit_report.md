# NEXUSNET Stage 4 — Frontend Comprehensive Audit Report

**System:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System  
**Document:** Frontend Architecture, Codebase Audit & Gap Analysis  
**File:** `frontend_audit_report.md`  
**Audit Timestamp:** 2026-11-13  
**Status:** **AUDIT COMPLETE — AWAITING DESIGN APPROVAL (EXECUTION GATE ACTIVE)**  

---

> [!IMPORTANT]
> **Synthetic Simulation Governance Notice & Frontend Boundary Invariants**  
> NEXUSNET is an experimental synthetic simulation framework engineered to evaluate predictive network telemetry analytics, pattern-based issue categorization, and decision support for Network Operations Center (NOC) teams. It is not derived from live mobile network carrier or subscriber data. 
>
> **Mandatory UI Governance Constraints:**  
> 1. **Pattern-Based Assessment, Not Physical Root Causes:** The UI must display *likely issue categories*, *possible explanations*, or *pattern-based assessments*. It must never present diagnoses of exact physical causes such as optical fiber cuts, DDoS floods, software memory bugs, or extreme weather events.
> 2. **Investigation Guidance, Not Automated Repair:** The UI must label actionable recommendations as *recommended investigation areas*. Recommendations represent general engineering troubleshooting workflows (e.g., optical loopback tests, RF antenna checks, thermal sensor audits, firmware reviews) and must never claim automated network remediation.
> 3. **Strict Prediction-Time Data:** All operator displays (predictions, risk levels, explanations, priority scores, and work queue rankings) must derive exclusively from prediction-time telemetry and frozen ML models. Ground-truth metadata must never be shown as live real-time outputs.
> 4. **Illustrative Demonstration Overlay:** The `Demonstration_Status` field must only be surfaced as a post-hoc audit/demonstration overlay, clearly marked as an illustrative benchmark feature.

---

## 1. Frontend Framework and Version

| Technology / Library | Detected Version | Purpose & Architecture Context |
| :--- | :--- | :--- |
| **Core Framework** | **React 18.3.1** (`react`, `react-dom`) | Modern component-based view rendering with Hooks and Concurrent Mode support |
| **Language** | **TypeScript 5.5.3** | Strict type safety (`strict: true`, ES2020 target, bundler module resolution) |
| **Build Tool / Bundler** | **Vite 8.3.5** (`@vitejs/plugin-react` 4.3.1) | Ultra-fast Hot Module Replacement (HMR) and optimized Rollup-based production builds |
| **Routing** | **React Router DOM 7.18.4** | Client-side routing with `BrowserRouter`, `Routes`, `Route`, `Navigate`, and `useLocation` |
| **CSS Framework** | **Tailwind CSS 3.4.10** | Utility-first styling with custom theme extensions, PostCSS 8.4.45, and Autoprefixer 10.4.20 |
| **Style Utilities** | **`clsx` 2.1.1 & `tailwind-merge` 2.5.2** | Dynamic conditional class merging and conflict resolution |
| **Iconography** | **`lucide-react` 0.441.0** & **Google Material Symbols Outlined** | NOC telemetry icons, hardware glyphs, status badges, and navigational controls |
| **Cartography & Maps** | **Leaflet 1.9.4 & `react-leaflet` 4.2.1** | Geographic network visualization; cluster markers via `leaflet.markercluster` 1.5.3 |
| **Charts & Visualizations** | **Recharts 2.12.7** | Responsive SVG charts (BarChart, LineChart, AreaChart, ScatterChart, Tooltips) |

---

## 2. Complete Folder Structure

### 2.1 Active Workspace Folder (`c:\Users\Arham\Downloads\DSA CP DATASET\frontend`)
```text
DSA CP DATASET/
└── frontend/
    ├── .env                         (Configured: VITE_API_BASE_URL=http://localhost:8000)
    ├── .env.example                 (Configured: VITE_API_BASE_URL=http://localhost:8000)
    ├── .gitignore                   (Standard node_modules/dist ignore)
    ├── index.html                   (HTML5 entrypoint with Google Fonts and Leaflet CSS)
    ├── package.json                 (React 18, Vite 8, Tailwind 3.4, Leaflet, Recharts)
    ├── package-lock.json            (Complete locked dependency tree)
    ├── postcss.config.js            (Tailwind & Autoprefixer plugin configuration)
    ├── README.md                    (Averon SaaS Design System documentation)
    ├── tailwind.config.js           (Custom brand palette, Plus Jakarta Sans, Newsreader serif)
    ├── tsconfig.json                (TypeScript configuration with bundler resolution)
    ├── vite.config.ts               (Vite dev server: port 3000, proxies for /api, /assets, /ws)
    ├── dist/                        (Pre-built production bundle)
    │   ├── index.html               (Compiled distribution HTML)
    │   └── assets/
    │       ├── index-AvWsjXXQ.js    (Compiled JavaScript bundle - 815 KB)
    │       └── index-BngJ5o8e.css   (Compiled CSS stylesheet - 46 KB)
    └── node_modules/                (Fully installed local dependencies)
```

### 2.2 Forensic Inspection Finding: Uncompiled Source Code Location
> [!WARNING]
> **Source Directory Status:**  
> The active workspace directory `c:\Users\Arham\Downloads\DSA CP DATASET\frontend` contains the configuration files, installed `node_modules/`, and the compiled `dist/` bundle, but **does not currently contain the uncompiled `src/` directory**.  
> The uncompiled source code (`src/`) was located in the identical sister extraction directory:  
> `C:\Users\Arham\Downloads\ds-frontend-main\frontend\src` (and archived in `ds-frontend-main (3).zip`).  
> The compiled assets in `dist/assets/index-AvWsjXXQ.js` were built directly from this source code.

```text
ds-frontend-main/frontend/src/
├── App.tsx                          (Main application container, router setup, layout)
├── index.css                        (Tailwind base directives, custom scrollbars, keyframe animations)
├── main.tsx                         (React DOM 18 root mounting)
├── api/
│   ├── client.ts                    (662 lines: HTTP client, 40+ API helper functions)
│   └── hooks.ts                     (React hooks: useApiStatus, polling helpers)
├── components/
│   ├── common/
│   │   ├── AmbientGlow.tsx          (Averon visual DNA: 3 ambient radial glow fields)
│   │   ├── GlobalSearch.tsx         (Quick asset search dialog with fuzzy matching)
│   │   ├── NocChatbot.tsx           (Interactive AI assistant drawer with voice input)
│   │   └── OfflineBanner.tsx        (API disconnect warning bar with manual retry)
│   └── layout/
│       ├── Header.tsx               (Sticky frosted-glass header with pill navigation dock)
│       └── Footer.tsx               (Minimal Averon SaaS footer)
├── context/
│   ├── AuthContext.tsx              (Session state and user authentication context)
│   ├── TelemetryContext.tsx         (Global telemetry data caching and stream state)
│   └── ThemeContext.tsx             (Dark/light mode provider)
├── pages/
│   ├── CommandCenter.tsx            (533 lines: Single-asset manual analysis dashboard)
│   ├── NetworkMap.tsx               (1,065 lines: Leaflet GIS map with hardcoded Mumbai nodes)
│   ├── NetworkTrends.tsx            (627 lines: Recharts historical metrics & category trends)
│   └── AnalyzeTelemetry.tsx         (743 lines: Interactive manual telemetry entry sandbox)
└── types/
    ├── api.ts                       (816 lines: Complete TypeScript interfaces for legacy backend)
    └── telecom.ts                   (117 lines: Domain types for cells, towers, SVM, DBSCAN)
```

---

## 3. Existing Pages and Routes

| Route | Component | Implemented Functionality & Scope | Operational Limitation |
| :--- | :--- | :--- | :--- |
| **`/`** or **`/command-center`** | `CommandCenter.tsx` | Displays decision support for a **single manually evaluated asset** submitted through Analyze Telemetry. Shows priority badge, decision flag, breached metrics, and recommendations. | **Not a fleet-wide overview.** Shows an empty state ("Awaiting Manual Input") if no manual analysis was run. No whole-network health cards, no 500-asset fleet monitoring. |
| **`/network-map`** | `NetworkMap.tsx` | Leaflet GIS map with CartoDB Positron and OpenStreetMap tiles, beacon markers, RF coverage circles, and drawer inspection panel. | **Uses 4 hardcoded Mumbai assets** (`TWR-IND-042`, `GTW-MUM-108`, `BST-WOR-015`, `RTR-POW-003`). Does not load the 500 worldwide NEXUSNET assets. |
| **`/network-trends`** | `NetworkTrends.tsx` | 4 Recharts bar charts showing breakdown by priority, asset type, location, and breached metrics. Includes filter controls for region and asset type. | Queries legacy backend trend endpoints. Does not visualize time-series trajectories ($t-24\text{h}$ diurnal comparisons, 6h velocity, or acceleration). |
| **`/analyze-telemetry`** | `AnalyzeTelemetry.tsx` | Interactive manual telemetry input form (8 metrics) with preset buttons (`congestion`, `normal`, `oc-aus`), SLA boundary checks, and PDF report export. | Manual diagnostic sandbox only. Does not connect to live scheduled observation batches or work queues. |
| **`/asset-investigation`**<br>**`/assets/:id`** | *Redirects to `/`* | Route definitions exist in `App.tsx` (lines 27–31) but are configured as `<Navigate to="/" replace />`. | **Asset Investigation is NOT implemented as a dedicated page.** Clicking an asset redirects to CommandCenter. |

---

## 4. Existing Components

### 4.1 Layout Components
- **`Header.tsx`:** Floating pill navigation dock (`Command Center`, `Network Map`, `Network Trends`, `Analyze Telemetry`), brand logo with gradient icon, global asset search button, online/offline status pill, and "Quick Diagnostic" action button.
- **`Footer.tsx`:** Simple footer with copyright, privacy links, and system status indicators.
- **`AnimatedRoutes` (in `App.tsx`):** Wraps page routes with transition animations (`animate-page-transition`).

### 4.2 Common UI Components
- **`AmbientGlow.tsx`:** Three absolute-positioned radial gradient glow spheres (indigo `#6366F1`, purple `#8B5CF6`, rose `#F43F5E`) creating the signature Averon atmospheric canvas.
- **`GlobalSearch.tsx`:** Modal search overlay allowing operators to search for assets by ID, type, or city with keyboard navigation.
- **`OfflineBanner.tsx`:** Persistent top alert banner indicating whether the backend at `http://localhost:8000` is online or in offline demonstration cache mode.
- **`NocChatbot.tsx`:** Slide-out interactive AI assistant drawer with suggested inquiry chips, voice transcription (Web Speech API), message history, and markdown rendering.

### 4.3 Context Providers
- **`AuthContext.tsx`:** Handles user login, token storage (`localStorage`), user role (`noc_analyst`, `network_engineer`, `admin`), and session expiry.
- **`TelemetryContext.tsx`:** Caches telemetry readings, tracks manual inputs, and coordinates cross-component event notifications.
- **`ThemeContext.tsx`:** Provides dark/light theme switching with persistence in `localStorage`.

---

## 5. Existing Design System (Averon SaaS DNA)

The frontend features a high-fidelity implementation of the **Averon SaaS Design System** (exported from Google Stitch):
- **Color Substrate:** Luminous `#FAF9FF` atmospheric background accented with soft ambient radial gradients.
- **Card Styling:** Generously padded squircle cards (`p-7` to `p-10`), smooth corner curvature (`rounded-[28px]` and `rounded-[32px]`), hairline borders (`border-slate-200/70`), and subtle ambient drop shadows (`shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)]`).
- **Typography Pairing:**
  - Primary Sans: **`Plus Jakarta Sans`** (clean geometric sans-serif for UI elements, tables, and telemetry values).
  - Editorial Accent: **`Newsreader`** (editorial serif italic for section headers and high-level summaries).
  - Monospace: **`JetBrains Mono`** (used for asset IDs, timestamps, and numeric telemetry readouts).
- **Navigation:** Floating pill dock with dark active pill indicators (`bg-slate-900 text-white`) and smooth scale-on-hover elevation.

---

## 6. Existing Chart and Map Libraries

- **Leaflet & React-Leaflet:**
  - Base layers: CartoDB Positron (`https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png`) and OpenStreetMap standard tiles.
  - Custom HTML markers (`L.divIcon`) with pulsing CSS radar rings for critical alerts.
  - Dynamic SVG vectors for RF coverage radii (`L.circle`) and fiber backhaul backbone lines (`L.polyline`).
- **Recharts 2.12.7:**
  - Responsive SVG bar charts (`BarChart`, `Bar`, `XAxis`, `YAxis`, `Tooltip`, `Cell`).
  - Color palettes calibrated to Averon brand tokens (`#6366F1`, `#8B5CF6`, `#10B981`, `#F59E0B`, `#EF4444`).

---

## 7. Existing API and Data Integration

The frontend communicates with a FastAPI backend via `src/api/client.ts`:
- **Base URL:** Driven by `VITE_API_BASE_URL` (default: `http://localhost:8000`), with an automatic localhost fallback.
- **Authentication:** Bearer token authentication stored in `localStorage` under `nexusnet_token`.
- **40+ API Functions:** Includes `getHealth`, `getMapPoints`, `getAssetDetail`, `analyzeTelemetry`, `getTrendsPriority`, `askNocChatbot`, `downloadPdfReport`, etc.
- **Offline Resilience:** If the backend is offline, the app switches gracefully to demonstration cache mode and surfaces the `OfflineBanner`.

---

## 8. Existing Data Models

The existing data models (`src/types/telecom.ts` and `src/types/api.ts`) reflect an earlier legacy iteration of the project:
- **Asset Types:** Defined as `'cell' | 'tower' | 'basestation' | 'router'` (missing NEXUSNET's true taxonomy: `Macro Cell Tower`, `Base Station`, `Small Cell`, `Network Gateway`).
- **Legacy Model Fields:** Heavily references `svmRiskScore`, `svmRiskCategory`, `svmMainFactor`, `dbscanClassification`, and `dbscanAnomalyScore`.
- **Telemetry Fields:** Core 8 metrics (`signal_strength_dbm`, `latency_ms`, `packet_loss_pct`, `throughput_mbps`, `connected_users`, `traffic_load_pct`, `call_drop_rate_pct`, `resource_utilization_pct`) are present.
- **Single-Observation Focus:** Data structures primarily accommodate a single point-in-time snapshot rather than multi-reading chronological time series.

---

## 9. Existing Strengths

1. **Production-Grade Visual Design:** The Averon design system delivers an exceptionally clean, modern, and professional aesthetic suitable for enterprise telecom operations.
2. **Robust Mapping Engine:** Full GIS Leaflet integration with interactive tile layers, cluster support, radar beacons, and coordinate parsing.
3. **Responsive & Accessible Foundation:** Built with Tailwind CSS, supporting mobile drawers, flexible grids, and accessible form inputs.
4. **Rich Iconography & Typography:** Seamless integration of Material Symbols Outlined, Lucide React, Plus Jakarta Sans, and Newsreader.
5. **Interactive Assistant Infrastructure:** The `NocChatbot` component already features a mature chat interface with suggested queries, voice synthesis, and session management.

---

## 10. Existing Limitations

1. **Missing Source Tree in Active Directory:** `src/` is absent from `DSA CP DATASET/frontend/` (only exists in sister directory `ds-frontend-main/frontend/src`).
2. **Lack of Whole-Fleet Overview:** `CommandCenter.tsx` does not display fleet-wide health across the 500 assets; it is blank until a manual analysis is run.
3. **No Operator Work Queue:** The frontend lacks a prioritized work queue ranking assets by urgency, severity, and subscriber impact.
4. **No Operating Mode Support:** No controls exist for selecting `Surveillance Mode` ($\tau=0.35$), `Balanced Mode` ($\tau=0.50$), or `Dispatch Mode` ($\tau=0.55$).
5. **No Dedicated Asset Detail Page:** `/asset-investigation/:id` redirects to the home page; operators cannot inspect an individual asset's deep telemetry and AI explanation.
6. **Hardcoded Mock Map Data:** `NetworkMap.tsx` displays 4 hardcoded Mumbai nodes instead of dynamically loading the 500 worldwide network assets.
7. **Obsolete Model Taxonomy:** Code references SVM and DBSCAN rather than the verified Stage 2 `HistGradientBoostingClassifier` and Stage 3 intelligence outputs.

---

## 11. Missing NEXUSNET Features

| Missing Capability | Required Operational Behavior |
| :--- | :--- |
| **Fleet Health Summary Cards** | Total assets (500), Healthy assets, Watchlist assets, Critical assets, and Active incident count. |
| **Operating Mode Switcher** | Global toggle for Surveillance ($\tau \ge 0.35$), Balanced ($\tau \ge 0.50$), and Dispatch ($\tau \ge 0.55$) modes. |
| **Prioritized Operator Work Queue** | Ranked table/card list sorted strictly by `Priority_Score`, showing Asset ID, Type, Location, Users, Probability, Urgency, Likely Issue, and Action. |
| **Dedicated Asset Detail Page** | Full inspection view showing Current KPIs, 6h Velocities ($\Delta_1$), 24h Diurnal Deltas ($\Delta_{24\text{h}}$), Acceleration, and Historical Trend Graphs. |
| **AI Evidence & Explanation Panel** | Structured 7-part narrative answering "What happened?", "Why may it have happened?", and "What should we do next?". |
| **Actionable 5-Point SOP Checklists** | Standardized investigation checklists tailored to each likely issue category. |
| **Asset Management CRUD** | Ability to add new network assets with validation, displaying "No telemetry available yet" until the next observation cycle. |
| **500 Worldwide Geographic Assets** | Dynamic Leaflet map rendering all 500 simulated assets across Asia, Europe, North America, Africa, South America, and Oceania. |

---

## 12. Recommended Changes

1. **Restore Source Directory:** Copy the uncompiled `src/` directory from `ds-frontend-main/frontend/src/` into `DSA CP DATASET/frontend/src/` once approved.
2. **Implement Guided Story-Based Routing:**
   - `/` or `/overview`: Fleet Overview Dashboard
   - `/work-queue`: Prioritized Operator Work Queue
   - `/assets/:id`: Dedicated Asset Detail & Investigation View
   - `/map`: Worldwide Geographic Network Map
   - `/assets`: Asset Management & Inventory List
   - `/analyze`: Interactive Telemetry Sandbox
3. **Upgrade TypeScript Types:** Update `telecom.ts` and `api.ts` to match the exact schema of `nexusnet_operator_intelligence_output.csv` (39 columns) and `nexusnet_operator_work_queue.csv` (15 columns).
4. **Integrate Real Intelligence Data:** Connect the frontend to the Stage 3 outputs via FastAPI endpoints or structured JSON/CSV loaders.
5. **Upgrade Cartography to Global Fleet:** Replace hardcoded Mumbai nodes with dynamic GIS data representing all 500 assets worldwide.

---

## 13. Potential Conflicts with Intelligence Outputs

| Potential Conflict | Cause in Existing Code | Required Resolution |
| :--- | :--- | :--- |
| **Asset ID Naming Mismatch** | Mock data uses `TWR-IND-042`, `GTW-MUM-108` | Standardize on NEXUSNET format: `NEX-00001` through `NEX-00500`. |
| **Asset Type Mismatch** | Types defined as `'cell' \| 'tower' \| 'basestation' \| 'router'` | Update to verified taxonomy: `Macro Cell Tower`, `Base Station`, `Small Cell`, `Network Gateway`. |
| **Model Score Concept Mismatch** | UI expects SVM Risk Score ($0\text{--}100\%$) and DBSCAN anomaly label | Update to `Predicted_Probability` ($P \in [0, 1]$), `Risk_Level`, `Confidence_Level`, and `Operational_Severity_Score`. |
| **Missing Operating Modes** | UI has no concept of threshold gating | Implement operating mode filter: Surveillance ($\tau \ge 0.35$), Balanced ($\tau \ge 0.50$), Dispatch ($\tau \ge 0.55$). |
| **Missing Explanation & Checklist** | UI only has single-line issue strings | Add support for `Explanation_Text` (7-part narrative) and `Investigation_Checklist` (5-point SOP). |
| **Missing Multi-Step History** | UI assumes 1 point-in-time record per asset | Support 28 scheduled observation timestamps ($t=0$ to $27$) per asset for historical trend charting. |
| **Missing Gateway Missing-Value Handling** | UI might throw NaN errors on missing signal strength | Explicitly render `Signal_Strength_dBm` as `"N/A (Optical Gateway)"` for Network Gateways. |

---

## 14. Recommended Frontend Architecture

```mermaid
flowchart TD
    subgraph StateLayer ["State & Data Layer"]
        API["FastAPI Backend / Intelligence Data Store<br>(http://localhost:8000)"]
        TC["Telemetry & Intelligence Context<br>• Selected Operating Mode (Surveillance/Balanced/Dispatch)<br>• Active Filters & Search Query<br>• Cached Asset Histories & Intelligence Records"]
    end

    subgraph NavigationLayer ["Guided Story-Based Navigation (React Router DOM)"]
        Nav1["1. /overview<br>Network Overview Dashboard"]
        Nav2["2. /work-queue<br>Prioritized Operator Work Queue"]
        Nav3["3. /assets/:id<br>Asset Detail & Investigation View"]
        Nav4["4. /map<br>Global GIS Network Map"]
        Nav5["5. /assets<br>Asset Inventory & Management"]
        Nav6["6. /analyze<br>Telemetry Diagnostic Sandbox"]
    end

    subgraph CommonUX ["Global Persistent UX Modules"]
        HDR["Header Dock with Mode Selector & Global Search"]
        GLW["Averon Atmospheric Radial Glows"]
        BOT["Tier-3 NOC Assistant Chatbot (Knowledge-Base Grounded)"]
        OFF["Offline / Demo Mode Resilience Banner"]
    end

    API --> TC
    TC --> NavigationLayer
    CommonUX --- NavigationLayer
```

---

## 15. Recommended Component Structure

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

## 16. Recommended Routing Structure

| Path | Component | Guided User Story Function |
| :--- | :--- | :--- |
| **`/`** or **`/overview`** | `OverviewPage` | **Step 1:** View overall fleet health and choose operational stance. |
| **`/work-queue`** | `WorkQueuePage` | **Step 2:** Triage prioritized alerts ranked strictly by `Priority_Score`. |
| **`/assets/:id`** | `AssetDetailPage` | **Step 3:** Deep diagnostic investigation, explanation review, and action execution. |
| **`/map`** | `MapPage` | **Step 4:** Spatial geographic exploration and regional cluster inspection. |
| **`/assets`** | `AssetManagementPage` | **Step 5:** Asset inventory oversight, metadata auditing, and asset provisioning. |
| **`/analyze`** | `AnalyzeTelemetry` | **Step 6:** Interactive telemetry simulation sandbox for ad-hoc scenario testing. |

---

## 17. Recommended State-Management Approach

1. **React Context (`IntelligenceContext`):**
   - Stores the selected **Operating Mode** (`surveillance` | `balanced` | `dispatch`).
   - Stores current filter selections (Asset Type, Continent, Region, Risk Level).
   - Stores active triage task assignments and watchlist state in `localStorage`.
2. **URL Search Parameters (`useSearchParams`):**
   - Keeps mode and filter state synchronized with the URL (e.g., `/work-queue?mode=balanced&region=Asia`) to enable shareable links and bookmarking.
3. **Data Caching:**
   - Caches the 3,500 test intelligence records in memory upon initial load to ensure instant client-side filtering, sorting, and search without network lag.

---

## 18. Recommended API Endpoints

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

## 19. Recommended Design System Consistency

- Maintain the proven **Averon SaaS Design System**:
  - Keep the luminous `#FAF9FF` atmospheric substrate with subtle radial glow spheres.
  - Retain the floating frosted-glass navigation dock.
  - Preserve `Plus Jakarta Sans` for clean tabular readouts and `Newsreader` italic for narrative headings.
- Enforce strict semantic color coding:
  - **Green (`emerald-600`):** Nominal baseline / Healthy / Low Risk.
  - **Yellow (`amber-500`):** Watchlist / Medium Urgency / Surveillance Attention.
  - **Orange (`orange-500`):** High Risk / High Urgency.
  - **Red (`rose-600`):** Critical Priority / Acute Telemetry Breach / Immediate Dispatch.
  - **Blue (`indigo-600`):** Informational / Technology / Telemetry Delta.
  - **Slate (`slate-400`):** Inactive / No Telemetry / Baseline Reference.

---

## 20. Recommended User Flow (The Guided Story)

```text
[1. Network Overview Dashboard]
       │
       ├─► Evaluates Fleet Health (Total: 500, Healthy: 432, Watchlist: 46, Critical: 22)
       │
       ▼
[2. Choose Operating Mode]
       │
       ├─► Surveillance (tau >= 0.35) -> 427 alerts (Sensitivity focus)
       ├─► Balanced     (tau >= 0.50) -> 306 alerts (Standard triage)
       └─► Dispatch     (tau >= 0.55) -> 286 alerts (Field truck-rolls)
       │
       ▼
[3. Prioritized Work Queue]
       │
       ├─► Reviews ranked assets (Sorted strictly by Priority_Score: 0.9172 down to 0.2138)
       ├─► Filters by Region / Asset Type / Likely Issue Category
       │
       ▼ (Clicks Target Asset, e.g., NEX-00373)
[4. Asset Detail & Investigation Page]
       │
       ├─► Inspects Current KPIs & 24h Diurnal Deltas
       ├─► Reads Synthesized 7-Part AI Explanation ("What happened?")
       ├─► Reviews Likely Issue Category: Backhaul Degradation ("Why did it happen?")
       ├─► Executes 5-Point SOP Investigation Checklist ("What should we do next?")
       │
       ▼
[5. Operator Action Execution]
       │
       ├─► Action A: Dispatch Technician / Create Work Order
       ├─► Action B: Flag for Surveillance Monitoring
       └─► Action C: Mark as Investigated / Resolved
       │
       ▼
[6. Return to Work Queue]
       └─► Updated queue reflects active ticket status and monitoring badge
```

---

## Audit Sign-Off
- **Audit Findings Verified:** The frontend framework, dependencies, existing legacy pages, styling system, and missing features have been fully inventoried.
- **Source Code Identified:** The uncompiled source code (`src/`) has been verified in `ds-frontend-main/frontend/src/`.
- **Execution Gate Active:** No frontend files have been modified, deleted, created, or installed. Awaiting user approval of `frontend_audit_report.md` and `nexusnet_frontend_ux_design_plan.md`.
