"""
NEXUSNET Comprehensive Operator Platform Guide PDF Generator
=============================================================
Generates a publication-grade, beautifully formatted PDF document
covering the complete page-by-page architecture, component breakdown,
and operational workflows for the Three Core Questions.
"""

import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    HRFlowable,
)
from reportlab.pdfgen import canvas

# -----------------------------------------------------------------------------
# Numbered Canvas for "Page X of Y" Footer and Running Header
# -----------------------------------------------------------------------------
class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_header_footer(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_header_footer(self, page_count):
        self.saveState()
        
        # Don't draw running header on cover page (page 1)
        if self._pageNumber > 1:
            # Header
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#4338CA"))
            self.drawString(54, 750, "NEXUSNET")
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(110, 750, "|   AI-Powered Telecom Decision-Support Platform Guide")
            
            self.setStrokeColor(colors.HexColor("#E2E8F0"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

            # Footer
            self.line(54, 45, 558, 45)
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(54, 32, "Confidential - Academic & Operational Review")
            page_text = f"Page {self._pageNumber} of {page_count}"
            self.drawRightString(558, 32, page_text)
            
        self.restoreState()


def build_pdf(output_path: str):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54,
    )

    styles = getSampleStyleSheet()

    # Custom Palettes
    PRIMARY = colors.HexColor("#4338CA")     # Deep Indigo
    SECONDARY = colors.HexColor("#6D28D9")   # Purple
    DARK = colors.HexColor("#0F172A")        # Dark Slate
    MUTED = colors.HexColor("#475569")       # Slate Body
    LIGHT_BG = colors.HexColor("#F8FAFC")    # Cool Grey BG
    CARD_BG = colors.HexColor("#F5F3FF")     # Soft Purple Box
    CARD_BORDER = colors.HexColor("#DDD6FE") # Purple Border
    ACCENT_ROSE = colors.HexColor("#E11D48")

    # Typography Styles
    title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=26,
        leading=32,
        textColor=PRIMARY,
        spaceAfter=8,
    )

    subtitle_style = ParagraphStyle(
        "CoverSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=12,
        leading=16,
        textColor=MUTED,
        spaceAfter=20,
    )

    h1_style = ParagraphStyle(
        "Heading1_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=PRIMARY,
        spaceBefore=16,
        spaceAfter=10,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        "Heading2_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        textColor=SECONDARY,
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True,
    )

    h3_style = ParagraphStyle(
        "Heading3_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=10.5,
        leading=14,
        textColor=DARK,
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        "Body_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=DARK,
        spaceAfter=6,
    )

    bullet_style = ParagraphStyle(
        "Bullet_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=DARK,
        leftIndent=15,
        spaceAfter=4,
    )

    callout_text = ParagraphStyle(
        "CalloutText",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#312E81"),
    )

    badge_style = ParagraphStyle(
        "BadgeText",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10,
        textColor=colors.white,
        alignment=1,
    )

    table_header = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=11,
        textColor=colors.white,
        alignment=0,
    )

    table_cell = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=DARK,
        alignment=0,
    )

    story = []

    # -------------------------------------------------------------------------
    # COVER / TITLE BLOCK
    # -------------------------------------------------------------------------
    story.append(Spacer(1, 20))
    story.append(Paragraph("NEXUSNET PLATFORM GUIDE", title_style))
    story.append(Paragraph("Comprehensive Page-by-Page Diagnostic Architecture &amp; The Three Operational Questions", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY, spaceBefore=4, spaceAfter=14))

    # Meta Table
    meta_data = [
        [
            Paragraph("<b>Target Domain:</b> AI Telecom Decision Support", table_cell),
            Paragraph("<b>ML Architecture:</b> HistGradientBoostingClassifier", table_cell),
        ],
        [
            Paragraph("<b>Database:</b> Managed Supabase PostgreSQL", table_cell),
            Paragraph("<b>Stack:</b> React (Vite) + FastAPI (Render) + CDN (Vercel)", table_cell),
        ]
    ]
    t_meta = Table(meta_data, colWidths=[250, 254])
    t_meta.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_BG),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 14))

    # Executive Overview Callout
    callout_data = [[
        Paragraph(
            "<b>The Core Operational Problem:</b> Modern Network Operations Centers (NOCs) monitor tens of thousands of cell towers and core gateways. Traditional monitoring tools generate endless floodings of raw alarms ('alert fatigue'). NEXUSNET transforms passive alarms into prescriptive intelligence by structuring every screen around three human questions: <b>(1) What Happened? (2) Why Did It Happen? and (3) What Should We Do Next?</b>",
            callout_text
        )
    ]]
    t_callout = Table(callout_data, colWidths=[504])
    t_callout.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
    ]))
    story.append(t_callout)
    story.append(Spacer(1, 14))

    # -------------------------------------------------------------------------
    # GLOBAL SHELL & NAVIGATION CONTROLS
    # -------------------------------------------------------------------------
    story.append(Paragraph("1. Global Application Shell &amp; Header Controls", h1_style))
    story.append(Paragraph(
        "The top navigation bar is continuously present across all pages, maintaining global state and real-time operational context:",
        body_style
    ))
    story.append(Paragraph("• <b>Brand Logo &amp; Decision-Support Badge:</b> Clicking the brand identifier immediately returns the operator to the root Overview Dashboard from any view.", bullet_style))
    story.append(Paragraph("• <b>Single-Page Navigation Links:</b> Five core routes (Overview, Work Queue, Network Map, Asset Inventory, Diagnostic Sandbox) switch seamlessly via client-side routing without browser refreshes.", bullet_style))
    story.append(Paragraph("• <b>Live Backend Health Ping:</b> A pulsing status beacon polls the cloud backend every 10 seconds. When online, green signifies active AI inference; if cloud sleep occurs, an automatic reconnection banner alerts the user.", bullet_style))
    story.append(Paragraph("• <b>Global Operating Mode Switcher (Pill Selector):</b> A 3-position master toggle allowing the operator to switch between <i>Surveillance Mode</i> (&tau; &ge; 0.35), <i>Balanced Mode</i> (&tau; &ge; 0.50), and <i>Dispatch Mode</i> (&tau; &ge; 0.55). Adjusting this mode recalculates actionable counts across the entire platform in real time.", bullet_style))

    story.append(Spacer(1, 10))

    # -------------------------------------------------------------------------
    # PAGE 1: OVERVIEW DASHBOARD
    # -------------------------------------------------------------------------
    story.append(Paragraph("2. Page 1: Network Overview Dashboard (/overview)", h1_style))
    story.append(Paragraph(
        "<b>Purpose:</b> Executive command center providing a bird's-eye view of fleet-wide health, calibrated alert volumes, and dynamic data ingestion.",
        body_style
    ))

    story.append(Paragraph("Detailed Component Breakdown:", h2_style))
    story.append(Paragraph("• <b>Fleet Health Summary Cards (Top Row of 4 Cards):</b> Displays total monitored nodes (500 assets), active flagged assets in current operating mode, high-risk assets (failure probability &ge; 50%), and critical-priority assets (acute telemetry and SLA violations). Each card displays an operational status pill.", bullet_style))
    story.append(Paragraph("• <b>Operating Mode Trade-off Module:</b> Explicitly details the mathematical precision-versus-recall trade-offs. Explains why Surveillance catches 427 alerts (52.8% recall for proactive warning), Balanced catches 306 alerts (60.1% precision for daily triage), and Dispatch catches 286 alerts (62.9% precision to prevent false dispatches).", bullet_style))
    story.append(Paragraph("• <b>Top Risky Assets Radar:</b> Highlights the top 5 highest-risk nodes currently demanding urgent operational attention.", bullet_style))
    story.append(Paragraph("• <b>Batch Telemetry Ingestion &amp; Evaluation Terminal:</b> An interactive multi-asset file processing dropzone. Operators drop field CSV datasets; the backend streams and evaluates rows through the ML model in memory, generates probabilities, risk levels, and explanations, and displays a 7-metric summary alongside an interactive searchable results table. All newly ingested assets commit permanently into the Supabase PostgreSQL database.", bullet_style))

    # Page 1 Questions Callout
    p1_q = [
        [Paragraph("<b>How Page 1 Answers the Three Questions:</b><br/>"
                   "• <b>What happened?</b> The Fleet Health Cards immediately report how many nodes have breached normal tolerances.<br/>"
                   "• <b>Why did it happen?</b> The batch summary reveals whether new risks stem from transport packet loss or subscriber traffic spikes.<br/>"
                   "• <b>What should we do next?</b> The Operating Mode switcher guides whether to tighten thresholds for dispatch or widen surveillance.", table_cell)]
    ]
    t_p1_q = Table(p1_q, colWidths=[504])
    t_p1_q.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_BG),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(t_p1_q)

    story.append(Spacer(1, 14))

    # -------------------------------------------------------------------------
    # PAGE 2: PRIORITIZED WORK QUEUE
    # -------------------------------------------------------------------------
    story.append(Paragraph("3. Page 2: Prioritized Operator Work Queue (/work-queue)", h1_style))
    story.append(Paragraph(
        "<b>Purpose:</b> Eliminates alert fatigue by organizing troubled nodes into a single, mathematically sorted to-do list.",
        body_style
    ))

    story.append(Paragraph("Detailed Component Breakdown:", h2_style))
    story.append(Paragraph("• <b>Multi-Parameter Filter Toolbar:</b> Enables real-time slicing by Search (Asset ID or City), Region (EMEA, APAC, Americas), Equipment Type (Macro Tower, Base Station, Gateway, Small Cell), Urgency Level, and Issue Category.", bullet_style))
    story.append(Paragraph("• <b>Priority Score Algorithm:</b> Instead of crude probability sorting, NEXUSNET balances operational severity (45%), human customer impact proxy based on connected user capacity (35%), and backbone asset criticality (20%). A cell tower with 5,000 subscribers ranks higher than an empty node.", bullet_style))
    story.append(Paragraph("• <b>Prioritized Queue Data Table:</b> Displays numerical rank (#1, #2...), asset identity, connected users progress bar, color-coded predicted probability bar, risk level badge, likely issue category, and SLA urgency timeline.", bullet_style))
    story.append(Paragraph("• <b>Quick Action Modal:</b> Clicking the quick-action icon opens a focused popup to assign an investigation task or add to watchlist with custom notes directly from the queue without navigating away.", bullet_style))
    story.append(Paragraph("• <b>Investigate Button:</b> Direct transition link to the individual asset's diagnostic investigation room.", bullet_style))

    story.append(Spacer(1, 14))

    # -------------------------------------------------------------------------
    # PAGE 3: ASSET DETAIL & INVESTIGATION ROOM
    # -------------------------------------------------------------------------
    story.append(PageBreak()) # Clean break to keep Page 3 together
    story.append(Paragraph("4. Page 3: Asset Detail &amp; Deep Investigation Room (/assets/:id)", h1_style))
    story.append(Paragraph(
        "<b>Purpose:</b> The central diagnostic surgery room where all Three Operational Questions are resolved side by side.",
        body_style
    ))

    story.append(Paragraph("Detailed Component Breakdown:", h2_style))
    story.append(Paragraph("• <b>Asset Identity Header:</b> Displays Asset ID, Node Type, Equipment Technology (5G/4G), Commission Date, City/Country/Region, and precise GPS Latitude/Longitude coordinates.", bullet_style))
    story.append(Paragraph("• <b>Live Telemetry KPI Cards (4 Cards):</b> Displays Round-Trip Latency (ms), Packet Loss Rate (%), Throughput (Mbps), and Connected Users. Each card features an operational tolerance badge and a 1-hour delta drift chip (e.g. '+32.4 ms over last hour').", bullet_style))
    story.append(Paragraph("• <b>Derived Network Health Indicators:</b> Mathematical drift module computing 24-hour Diurnal Latency Delta, 24-hour Diurnal Packet Loss Delta, Resource Utilization Rate, and Call Drop Rate against the exact same hour yesterday.", bullet_style))
    story.append(Paragraph("• <b>Interactive 24-Hour Telemetry Charts:</b> Dual-axis Recharts time-series plotting 24 hours of live readings against dashed 24-hour diurnal baselines, allowing operators to visually pinpoint when divergence began.", bullet_style))
    story.append(Paragraph("• <b>Two-Column AI Intelligence Grid (Side-by-Side Diagnostic Engine):</b><br/>"
                           "  - <i>Left Column (AI Prediction Card):</i> Shows continuous probability percentage, confidence score, risk badge, operational severity score, recommended urgency, and a 'What May Happen Next' forward-looking impact narrative.<br/>"
                           "  - <i>Right Column (AI Explanation Narrative):</i> Sits directly beside the prediction card. Decomposes the anomaly into: <b>What Happened</b> (metric breaches), <b>What Changed</b> (drift deltas), <b>Why It Happened</b> (causal pattern attribution: Backhaul vs. Congestion vs. Radio vs. Hardware), and supporting evidence facts.", bullet_style))
    story.append(Paragraph("• <b>Compact Operator Actions Panel (Directly Below AI Cards):</b> A streamlined horizontal control bar featuring three primary action buttons: <b>'Create Investigation Task'</b>, <b>'Add to Watchlist'</b>, and <b>'Mark as Investigated'</b>. Includes an inline technical note drawer, submit button, and instant feedback card displaying the auto-generated Ticket ID (e.g. TICK-4B9F12) committed to the database.", bullet_style))
    story.append(Paragraph("• <b>Demonstration Ground Truth (Audit-Only Collapsible):</b> Collapsed by default for governance; can be expanded to reveal synthetic ground truth (Incident Active, Incident Cause, Recovery Time) for academic auditing.", bullet_style))

    # Page 3 Explicit Questions Box
    p3_q = [
        [Paragraph("<b>How Page 3 Answers the Three Core Questions:</b><br/>"
                   "1. <b>WHAT HAPPENED?</b> Answered by the KPI Cards and 24h Telemetry Charts: Latency surged to 125.4 ms and packet loss spiked by +3.2% while radio signal remained steady.<br/>"
                   "2. <b>WHY DID IT HAPPEN?</b> Answered by the AI Explanation Narrative: Categorized as transport backhaul fiber stress because traffic volume is low, ruling out subscriber congestion.<br/>"
                   "3. <b>WHAT SHOULD WE DO NEXT?</b> Answered by the Operator Action Panel: The engineer clicks 'Create Investigation Task', enters notes to reroute traffic to the backup microwave link, and commits the ticket directly into the PostgreSQL database.", table_cell)]
    ]
    t_p3_q = Table(p3_q, colWidths=[504])
    t_p3_q.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(t_p3_q)

    story.append(Spacer(1, 14))

    # -------------------------------------------------------------------------
    # PAGE 4: GLOBAL NETWORK MAP
    # -------------------------------------------------------------------------
    story.append(Paragraph("5. Page 4: Global Network Geospatial Map (/map)", h1_style))
    story.append(Paragraph(
        "<b>Purpose:</b> Delivers geospatial situational awareness, allowing operators to distinguish isolated equipment faults from widespread regional fiber cuts.",
        body_style
    ))

    story.append(Paragraph("Detailed Component Breakdown:", h2_style))
    story.append(Paragraph("• <b>Interactive Geospatial GIS Canvas (Leaflet):</b> Displays global nodes mapped to exact latitude/longitude coordinates with smooth pan and zoom.", bullet_style))
    story.append(Paragraph("• <b>Color-Coded Pulsating Beacon Pins:</b> Red for Critical (P &ge; 70%, pulsing radar wave), Amber for High (P &ge; 50%), Purple for Watchlist (P &ge; 35%), and Green for Nominal.", bullet_style))
    story.append(Paragraph("• <b>Map Filter Toolbar:</b> Floating frosted-glass toolbar to filter by Risk Level, Equipment Type, or jump the camera directly to specific regions and cities.", bullet_style))
    story.append(Paragraph("• <b>Slide-Out Diagnostic Drawer:</b> Clicking any pin pans the camera and slides out an asset drawer showing live telemetry, risk score, diagnosed issue category, and a direct button to 'Open Full Investigation'.", bullet_style))

    story.append(Spacer(1, 14))

    # -------------------------------------------------------------------------
    # PAGE 5 & 6: INVENTORY & SANDBOX
    # -------------------------------------------------------------------------
    story.append(Paragraph("6. Page 5: Asset Inventory (/assets) &amp; Page 6: Diagnostic Sandbox (/analyze)", h1_style))
    story.append(Paragraph(
        "<b>Asset Inventory Purpose:</b> Administrative master catalog supporting 14,000 global assets with sorting, multi-column search, pagination, and a 'Provision New Asset' modal to register newly installed cell sites into the cloud database.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Diagnostic Sandbox Purpose:</b> Simulation laboratory for network planners. Features interactive sliders for 8 telemetry metrics (Latency, Loss, Throughput, Connected Users, Traffic Load, Call Drops, CPU, Signal) alongside quick-load scenario presets ('Simulate Stadium Congestion', 'Simulate Fiber Cut'). Passes hypothetical numbers through the ML model in real time to display calculated risk gauges and generated explanations.",
        body_style
    ))

    story.append(Spacer(1, 14))

    # -------------------------------------------------------------------------
    # MASTER SUMMARY TABLE OF THE THREE QUESTIONS
    # -------------------------------------------------------------------------
    story.append(Paragraph("7. Master Matrix: The Three Questions Across All Screens", h1_style))
    
    matrix_data = [
        [
            Paragraph("<b>Core Question</b>", table_header),
            Paragraph("<b>What the User is Asking</b>", table_header),
            Paragraph("<b>Where It Is Answered</b>", table_header),
            Paragraph("<b>Underlying Mechanism</b>", table_header),
        ],
        [
            Paragraph("<b>1. WHAT HAPPENED?</b>", table_cell),
            Paragraph("Did an equipment anomaly or service degradation occur?", table_cell),
            Paragraph("• Overview KPI cards<br/>• Work Queue severity ranks<br/>• Asset Detail 24h charts", table_cell),
            Paragraph("Evaluates live metrics against calibrated limits and 24h diurnal comparison lines.", table_cell),
        ],
        [
            Paragraph("<b>2. WHY DID IT HAPPEN?</b>", table_cell),
            Paragraph("What is the underlying technical failure pattern?", table_cell),
            Paragraph("• Asset Detail AI Narrative<br/>• Network Map spatial clustering<br/>• Sandbox parameter sliders", table_cell),
            Paragraph("Combines ML probability with pattern heuristics to separate Backhaul, Radio, Congestion, and Hardware stress.", table_cell),
        ],
        [
            Paragraph("<b>3. WHAT TO DO NEXT?</b>", table_cell),
            Paragraph("Who gets fixed first, and what concrete action is taken?", table_cell),
            Paragraph("• Work Queue priority ranking<br/>• Asset Detail Action Panel<br/>• Overview Operating Mode", table_cell),
            Paragraph("Computes continuous Priority Score and provides one-click ticket generation directly into PostgreSQL.", table_cell),
        ],
    ]

    t_matrix = Table(matrix_data, colWidths=[90, 130, 134, 150])
    t_matrix.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BG]),
    ]))
    story.append(t_matrix)

    # Build the document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] PDF generated successfully at: {output_path}")

if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs")
    os.makedirs(out_dir, exist_ok=True)
    pdf_path = os.path.join(out_dir, "NEXUSNET_Operator_Platform_Guide.pdf")
    build_pdf(pdf_path)
