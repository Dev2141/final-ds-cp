"""
NEXUSNET Overview & Work Queue Deep Dive PDF Generator
======================================================
Compiles an exhaustive, publication-grade PDF guide specifically for
the Network Overview (/overview) and Prioritized Work Queue (/work-queue)
pages, detailing their tiered architectures, components, and workflows.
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
        
        if self._pageNumber > 1:
            # Running Header
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#4338CA"))
            self.drawString(54, 750, "NEXUSNET")
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(110, 750, "|   Deep Dive Guide: Network Overview & Prioritized Work Queue")
            
            self.setStrokeColor(colors.HexColor("#E2E8F0"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

            # Running Footer
            self.line(54, 45, 558, 45)
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(54, 32, "NEXUSNET Operations & Architecture Specification")
            page_text = f"Page {self._pageNumber} of {page_count}"
            self.drawRightString(558, 32, page_text)
            
        self.restoreState()


def generate_pdf(output_path: str):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54,
    )

    styles = getSampleStyleSheet()

    # Color Palette
    PRIMARY = colors.HexColor("#4338CA")     # Deep Indigo
    SECONDARY = colors.HexColor("#6D28D9")   # Royal Purple
    DARK = colors.HexColor("#0F172A")        # Dark Slate
    MUTED = colors.HexColor("#475569")       # Slate Body
    LIGHT_BG = colors.HexColor("#F8FAFC")    # Cool Grey BG
    CARD_BG = colors.HexColor("#F5F3FF")     # Soft Purple Box
    CARD_BORDER = colors.HexColor("#DDD6FE") # Purple Border

    # Typography
    title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=30,
        textColor=PRIMARY,
        spaceAfter=6,
    )

    subtitle_style = ParagraphStyle(
        "CoverSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=11,
        leading=15,
        textColor=MUTED,
        spaceAfter=14,
    )

    h1_style = ParagraphStyle(
        "Heading1_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=16,
        leading=20,
        textColor=PRIMARY,
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        "Heading2_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=SECONDARY,
        spaceBefore=10,
        spaceAfter=5,
        keepWithNext=True,
    )

    h3_style = ParagraphStyle(
        "Heading3_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=10,
        leading=13,
        textColor=DARK,
        spaceBefore=6,
        spaceAfter=3,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        "Body_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=DARK,
        spaceAfter=5,
    )

    bullet_style = ParagraphStyle(
        "Bullet_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12.5,
        textColor=DARK,
        leftIndent=12,
        spaceAfter=3,
    )

    callout_text = ParagraphStyle(
        "CalloutText",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12.5,
        textColor=colors.HexColor("#312E81"),
    )

    table_header = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10,
        textColor=colors.white,
    )

    table_cell = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.5,
        leading=10,
        textColor=DARK,
    )

    story = []

    # -------------------------------------------------------------------------
    # COVER / HEADER BLOCK
    # -------------------------------------------------------------------------
    story.append(Spacer(1, 10))
    story.append(Paragraph("NEXUSNET OPERATOR PLATFORM GUIDE", title_style))
    story.append(Paragraph("In-Depth Operational &amp; Architectural Breakdown: Network Overview and Prioritized Work Queue", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY, spaceBefore=2, spaceAfter=10))

    # Meta Overview Box
    meta_data = [
        [
            Paragraph("<b>Target Audience:</b> Operators, Engineers, Evaluators", table_cell),
            Paragraph("<b>Core Focus:</b> Overview (/overview) &amp; Work Queue (/work-queue)", table_cell),
        ],
        [
            Paragraph("<b>Design Principle:</b> Progressive Disclosure &amp; Tiered Hierarchy", table_cell),
            Paragraph("<b>Core Mission:</b> What Happened, Why It Happened, What Next", table_cell),
        ]
    ]
    t_meta = Table(meta_data, colWidths=[250, 254])
    t_meta.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_BG),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 10))

    # -------------------------------------------------------------------------
    # PART 1: THE NETWORK OVERVIEW PAGE
    # -------------------------------------------------------------------------
    story.append(Paragraph("PART 1: The Network Overview Page (/overview)", h1_style))
    story.append(Paragraph(
        "<b>1. What the Overview Page Explains to Us:</b><br/>"
        "In modern telecom networks, operators cannot afford to review thousands of raw telemetry data rows. The Overview page answers one essential question: <i>'What is the general health of our entire global fleet right this second, how severe are our active risks, and how does new field telemetry affect our fleet?'</i> It delivers high-level situational awareness, explains the current operating sensitivity mode, and allows dynamic ingestion of daily field telemetry batches.",
        body_style
    ))

    story.append(Paragraph("2. Why the Overview Page is 'Tiered' (The 3-Layer Hierarchy):", h2_style))
    story.append(Paragraph(
        "The page is engineered using a 3-tier progressive disclosure model to prevent cognitive overload. It flows downward from broad strategic context to specific tactical execution:",
        body_style
    ))

    # Overview Tier Diagram Box
    tier1_box = [
        [Paragraph(
            "<b>• TIER 1: Executive Fleet Health Tier (Top Row of 4 Cards)</b><br/>"
            "Provides instantaneous situational awareness in under 3 seconds. An operations director walking past the screen immediately sees total tracked assets, current flagged alerts, high-risk assets, and acute critical SLA violations.<br/><br/>"
            "<b>• TIER 2: Strategic Calibration &amp; Operating Mode Tier (Middle Module)</b><br/>"
            "Establishes operational rules before diving into specific alerts. Explains the precision-versus-recall trade-offs of Surveillance Mode (&tau; &ge; 0.35), Balanced Mode (&tau; &ge; 0.50), and Dispatch Mode (&tau; &ge; 0.55).<br/><br/>"
            "<b>• TIER 3: Tactical Ingestion &amp; Live Evaluation Terminal (Bottom Terminal)</b><br/>"
            "The active processing workbench. Field teams upload raw telemetry CSVs; the ML model evaluates every row in memory, calculates probabilities, generates natural explanations, displays summary metrics, and commits new assets permanently into the cloud PostgreSQL database.",
            callout_text
        )]
    ]
    t_tier1 = Table(tier1_box, colWidths=[504])
    t_tier1.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(t_tier1)
    story.append(Spacer(1, 8))

    story.append(Paragraph("3. Detailed Tour of Every Component on the Overview Page:", h2_style))
    story.append(Paragraph("• <b>Top Header &amp; Offline Connection Guard:</b> Displays page title and subtitle. If the cloud backend sleeps or disconnects, an amber alert banner appears with a one-click 'Retry Connection' button that polls the health check endpoint without a full browser refresh.", bullet_style))
    story.append(Paragraph("• <b>Fleet Health Summary Cards (4 Cards):</b><br/>"
                           "  - <i>Total Fleet Assets:</i> Displays 500 synthetic assets with a '100% Ingestion' badge, verifying telemetry pipelines are active.<br/>"
                           "  - <i>Flagged Assets (in Current Mode):</i> Dynamically recalculates active alert volume based on the selected mode (e.g. 306 assets / 61.2% in Balanced Mode; 427 in Surveillance).<br/>"
                           "  - <i>High-Risk Assets:</i> Highlights nodes where degradation probability &ge; 50% (P &ge; 50%) with an orange alert indicator.<br/>"
                           "  - <i>Critical-Priority Assets:</i> Highlights acute emergencies where probability &ge; 70% coincides with packet loss &ge; 5% or latency &ge; 120 ms, requiring response within 1 hour.", bullet_style))
    story.append(Paragraph("• <b>Operating Mode Strategy &amp; Calibration Module:</b> Three interactive cards explaining the trade-offs: Surveillance (427 alerts, 52.8% recall for proactive nets), Balanced (306 alerts, 60.1% precision for Tier-2 triage), and Dispatch (286 alerts, 62.9% precision to prevent wasted field technician truck rolls). Clicking any mode switches the entire application context.", bullet_style))
    story.append(Paragraph("• <b>Batch Telemetry Ingestion Dropzone &amp; In-Memory Inference:</b> Operators drag &amp; drop field CSVs or click 'Download Template' to obtain `nexusnet_batch_telemetry_template.csv`. Submitting the batch feeds rows through the in-memory ML model, displays a 7-metric summary (Total, Critical, High, Medium, Healthy, Avg Latency, Avg Packet Loss), renders an interactive searchable results table with expandable diagnostic drawers, and commits all rows to Supabase PostgreSQL.", bullet_style))

    story.append(Spacer(1, 10))

    # -------------------------------------------------------------------------
    # PART 2: THE PRIORITIZED WORK QUEUE PAGE
    # -------------------------------------------------------------------------
    story.append(PageBreak()) # Clean break to start Work Queue on fresh page
    story.append(Paragraph("PART 2: The Prioritized Work Queue Page (/work-queue)", h1_style))
    story.append(Paragraph(
        "<b>1. What the Work Queue Page Explains to Us:</b><br/>"
        "If Overview is the high-level situation, the Work Queue is the <b>'order of battle.'</b> It eliminates alert fatigue by answering: <i>'Out of hundreds of alerted towers, which exact asset do I fix first, who do I fix second, and what is our deadline before customers experience dropped calls?'</i> It delivers an algorithmically prioritized queue ranked from Rank #1 down, incorporating real human customer impact.",
        body_style
    ))

    story.append(Paragraph("2. Why the Work Queue is 'Tiered' (The 4-Layer Funnel):", h2_style))
    story.append(Paragraph(
        "The Work Queue is engineered as a structured operational funnel that channels attention from macro backlog metrics down to rapid ticket execution:",
        body_style
    ))

    # Work Queue Tier Diagram Box
    tier2_box = [
        [Paragraph(
            "<b>• TIER 1: Queue Context &amp; Backlog Summary Tier (Header Chips)</b><br/>"
            "Shows total active backlog, critical counts, and average priority score under the active operating mode.<br/><br/>"
            "<b>• TIER 2: Slicing &amp; Triage Filter Toolbar (Multi-Parameter Slicing)</b><br/>"
            "Allows specialists (Radio Engineers, Core Transmission, Regional Desks) to filter by Region, Hardware Type, Urgency, Issue Category, and Search in real time.<br/><br/>"
            "<b>• TIER 3: The Priority-Ranked Execution Table (The Core Algorithm)</b><br/>"
            "Strictly ranks troubled assets from Rank #1 downward using a balanced Priority Formula that weighs failure probability, connected mobile users, and backbone criticality.<br/><br/>"
            "<b>• TIER 4: Inline Quick Action Modal Tier (Rapid Ticket Dispatch)</b><br/>"
            "Allows operators to assign investigation work orders or add assets to surveillance watchlists with custom notes without navigating away or losing table context.",
            callout_text
        )]
    ]
    t_tier2 = Table(tier2_box, colWidths=[504])
    t_tier2.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(t_tier2)
    story.append(Spacer(1, 8))

    story.append(Paragraph("3. Detailed Component Breakdown of the Work Queue:", h2_style))
    story.append(Paragraph("• <b>Header Mode Selector &amp; Four Live Metric Chips:</b> Allows toggling Surveillance, Balanced, and Dispatch modes while displaying live counter chips for Critical Alerts, High Alerts, Total Actionable, and Average Priority Score.", bullet_style))
    story.append(Paragraph("• <b>Slicing Toolbar (5-Point Filter Controls):</b> Text search (Asset ID or City), Region dropdown (EMEA, APAC, Americas), Equipment Type dropdown (Macro Tower, Base Station, Gateway, Small Cell), Urgency dropdown, and Likely Issue Category dropdown. Features a 'Reset Filters' shortcut.", bullet_style))
    story.append(Paragraph("• <b>The Priority-Ranked Execution Table (Column-by-Column):</b><br/>"
                           "  - <i>Rank Column (#1, #2...):</i> Circular rank badge enforcing strict top-to-bottom operational discipline.<br/>"
                           "  - <i>Asset ID &amp; Hardware Role:</i> Bold Asset ID with physical equipment icon and city/region metadata.<br/>"
                           "  - <i>Connected Users (Human Impact Proxy):</i> Exact subscriber count (e.g. 8,420 users) with a capacity fill bar, reminding the engineer of real customer impact.<br/>"
                           "  - <i>Predicted Probability Bar:</i> Continuous ML probability (e.g. 78.4%) with color-coded bar (Red &ge;70%, Orange &ge;50%, Amber &ge;35%, Green &lt;35%).<br/>"
                           "  - <i>Risk Level Badge:</i> High-contrast pill (Critical, High, Medium, Low).<br/>"
                           "  - <i>Likely Issue Category Tag:</i> AI-diagnosed pattern badge (Backhaul Degradation, Radio Coverage, Congestion, Hardware Stress).<br/>"
                           "  - <i>Priority Score Badge (0.000 to 1.000):</i> Continuous score computed via: <b>Priority = (0.45 &times; Severity) + (0.35 &times; Connected Users) + (0.20 &times; Gateway Criticality)</b>.<br/>"
                           "  - <i>Recommended Urgency Badge:</i> SLA response timeline (Critical: within 1 hour; High: 2–4 hours; Medium: 4–12 hours; Low: routine surveillance).<br/>"
                           "  - <i>Action Buttons:</i> Quick Action button (lightning bolt for inline modal) and prominent purple 'Investigate' button leading directly to the Asset Detail room.", bullet_style))
    story.append(Paragraph("• <b>Quick Action Modal:</b> Radio selector between 'Create Investigation Task' and 'Add to Watchlist', interactive technical note drawer, submit button, and instant confirmation displaying an auto-generated Ticket ID (e.g. TICK-3B9F12) committed to the database.", bullet_style))

    story.append(Spacer(1, 10))

    # -------------------------------------------------------------------------
    # PART 3: CONNECTING THE TWO PAGES (THE OPERATIONAL HANDSHAKE)
    # -------------------------------------------------------------------------
    story.append(Paragraph("PART 3: The Operational Connection Between Both Pages", h1_style))
    story.append(Paragraph(
        "The Overview and Work Queue pages form a closed-loop operational pipeline that seamlessly answers the three core questions:",
        body_style
    ))

    # Connection Table Matrix
    conn_data = [
        [
            Paragraph("<b>Core Question</b>", table_header),
            Paragraph("<b>How Overview Answers It</b>", table_header),
            Paragraph("<b>How Work Queue Answers It</b>", table_header),
        ],
        [
            Paragraph("<b>1. WHAT HAPPENED?</b>", table_cell),
            Paragraph("Fleet Health Cards report how many assets have breached safety baselines (e.g. 38 critical nodes).", table_cell),
            Paragraph("Table displays exact failure probabilities, user capacity impact, and latency/packet loss metrics.", table_cell),
        ],
        [
            Paragraph("<b>2. WHY DID IT HAPPEN?</b>", table_cell),
            Paragraph("Batch upload metrics indicate whether fleet trouble is transport-driven or traffic-driven.", table_cell),
            Paragraph("Likely Issue Category column categorizes root pattern (Backhaul, Radio, Congestion, Hardware) for every row.", table_cell),
        ],
        [
            Paragraph("<b>3. WHAT TO DO NEXT?</b>", table_cell),
            Paragraph("Operating Mode module guides whether to tighten thresholds for dispatch or broaden surveillance.", table_cell),
            Paragraph("Enforces a mathematically ranked triage order (#1, #2...) and provides one-click ticket generation.", table_cell),
        ]
    ]
    t_conn = Table(conn_data, colWidths=[110, 194, 200])
    t_conn.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BG]),
    ]))
    story.append(t_conn)
    story.append(Spacer(1, 10))

    story.append(Paragraph(
        "<b>Summary Flow:</b> An engineer begins on <b>Overview</b> to assess fleet-wide status and ingest any new field readings &rarr; switches to <b>Work Queue</b> to inspect the prioritized to-do list &rarr; clicks <b>Investigate</b> on Rank #1 (`NEX-00010`) to perform deep surgical diagnostics in the Asset Detail room.",
        callout_text
    ))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] PDF generated at: {output_path}")


if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs")
    os.makedirs(out_dir, exist_ok=True)
    target_path = os.path.join(out_dir, "NEXUSNET_Overview_and_WorkQueue_Complete_Guide.pdf")
    generate_pdf(target_path)
