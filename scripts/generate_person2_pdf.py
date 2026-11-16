"""
NEXUSNET Person 2 Presentation Script PDF Generator
===================================================
Compiles a publication-grade, professionally formatted PDF script
for PERSON 2, covering ML prediction, AI explanation, operator actions,
and final project conclusions.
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
            self.drawString(110, 750, "|   Final Presentation Script: PERSON 2")
            
            self.setStrokeColor(colors.HexColor("#E2E8F0"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)

            # Running Footer
            self.line(54, 45, 558, 45)
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(54, 32, "NEXUSNET Final Project Defense Script")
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

    PRIMARY = colors.HexColor("#4338CA")     # Deep Indigo
    SECONDARY = colors.HexColor("#6D28D9")   # Royal Purple
    DARK = colors.HexColor("#0F172A")        # Dark Slate
    MUTED = colors.HexColor("#475569")       # Slate Body
    LIGHT_BG = colors.HexColor("#F8FAFC")    # Cool Grey BG
    CARD_BG = colors.HexColor("#F5F3FF")     # Soft Purple Box
    CARD_BORDER = colors.HexColor("#DDD6FE") # Purple Border

    title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=28,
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
        fontSize=15,
        leading=19,
        textColor=PRIMARY,
        spaceBefore=12,
        spaceAfter=8,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        "Heading2_Custom",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        leading=15,
        textColor=SECONDARY,
        spaceBefore=10,
        spaceAfter=5,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        "Body_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14,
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
        leftIndent=14,
        spaceAfter=3,
    )

    spoken_cue_style = ParagraphStyle(
        "SpokenCue",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#4338CA"),
    )

    quote_style = ParagraphStyle(
        "SpokenQuote",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#1E1B4B"),
    )

    table_header = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=11,
        textColor=colors.white,
    )

    table_cell = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=DARK,
    )

    story = []

    # -------------------------------------------------------------------------
    # COVER / HEADER
    # -------------------------------------------------------------------------
    story.append(Spacer(1, 10))
    story.append(Paragraph("NEXUSNET – FINAL PRESENTATION SCRIPT", title_style))
    story.append(Paragraph("Speaker Role: PERSON 2 (AI Prediction, Explanation Narrative &amp; Operator Actions)", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY, spaceBefore=2, spaceAfter=10))

    # Meta Overview Box
    meta_data = [
        [
            Paragraph("<b>Presenter:</b> Person 2", table_cell),
            Paragraph("<b>Page Scope:</b> Asset Investigation Room (/assets/:id)", table_cell),
        ],
        [
            Paragraph("<b>Core Questions:</b> Question 2 (Why?) &amp; Question 3 (What Next?)", table_cell),
            Paragraph("<b>Model:</b> HistGradientBoostingClassifier (69 Features)", table_cell),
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
    # SECTION 4: WHY DID IT HAPPEN?
    # -------------------------------------------------------------------------
    story.append(Paragraph("4. Why Did It Happen? (AI Prediction &amp; Diagnostics)", h1_style))

    # Spoken Cue 1
    cue1 = [[Paragraph("<b>[Visual Action: Point to the AI Prediction card on the left side of the grid]</b>", spoken_cue_style)]]
    t_cue1 = Table(cue1, colWidths=[504])
    t_cue1.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(t_cue1)
    story.append(Spacer(1, 6))

    story.append(Paragraph(
        "\"Thank you. Now, let’s look at how our machine-learning model predicts degradation and helps us answer our second question: <b>Why did it happen?</b>\"",
        body_style
    ))
    story.append(Paragraph(
        "Here on the left is the <b>AI Prediction card</b>.<br/>"
        "This is where our trained machine-learning model delivers its inference. We selected the <b>HistGradientBoosting Classifier</b> from Scikit-Learn. We chose this model because it excels with structured tabular telecom data, captures complex non-linear interactions between multiple KPIs, and outputs calibrated continuous probabilities.",
        body_style
    ))
    story.append(Paragraph(
        "Our model does not look at a single metric in isolation. It evaluates <b>69 engineered telemetry features</b> simultaneously, including:",
        body_style
    ))
    story.append(Paragraph("• Current latency, packet loss, and throughput", bullet_style))
    story.append(Paragraph("• Traffic load and hardware resource utilization", bullet_style))
    story.append(Paragraph("• Connected-user capacity pressure", bullet_style))
    story.append(Paragraph("• Rolling averages and diurnal deviations", bullet_style))
    story.append(Paragraph("• Multi-hour lag deltas and acceleration trends", bullet_style))

    story.append(Paragraph(
        "The model was trained on historical network behavior. It learned that when latency and packet loss surge together while throughput drops, this compound pattern is strongly correlated with imminent service failure in the subsequent cycle.<br/><br/>"
        "The model evaluates the mathematical function: <b>P(y<sub>t+1</sub> = 1 | X<sub>t</sub>)</b><br/>"
        "In plain terms, it calculates the <b>probability that this asset will experience service-impacting degradation within the next 6-hour observation cycle</b>.<br/><br/>"
        "For example, this card displays <b>78.4% Critical Risk</b>.<br/><br/>"
        "It is crucial to understand: this does <b>not</b> mean the tower has already suffered a blackout. Instead, it acts as an <b>early warning</b>, alerting the operator that if current trends continue without intervention, severe degradation is likely within the next 6 hours.<br/><br/>"
        "Because NEXUSNET operates on a 6-hour cycle, the system is truly <b>proactive</b>. Instead of reacting to angry customer complaint calls after an outage, operators can investigate and mitigate issues before users are affected.",
        body_style
    ))

    story.append(Spacer(1, 8))

    # Spoken Cue 2 (Side by Side Narrative)
    cue2 = [[Paragraph("<b>[Visual Action: Point to the AI Explanation Narrative card directly to the right, side-by-side]</b>", spoken_cue_style)]]
    t_cue2 = Table(cue2, colWidths=[504])
    t_cue2.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(t_cue2)
    story.append(Spacer(1, 6))

    story.append(Paragraph(
        "Sitting directly beside the prediction is the <b>AI Explanation Narrative card</b>.<br/>"
        "This is what makes our system transparent rather than a black box. It breaks down the diagnosis into clear, human-readable sections:",
        body_style
    ))

    # Explanation Narrative Breakdown Table
    narrative_data = [
        [Paragraph("<b>Section</b>", table_header), Paragraph("<b>What It Explains</b>", table_header), Paragraph("<b>Concrete Example on Screen</b>", table_header)],
        [
            Paragraph("<b>1. What Happened</b>", table_cell),
            Paragraph("Identifies acute metric violations.", table_cell),
            Paragraph("<i>'Round-trip latency surged to 125 ms, packet loss breached 3.8%, and throughput collapsed.'</i>", table_cell),
        ],
        [
            Paragraph("<b>2. What Changed</b>", table_cell),
            Paragraph("Measures diurnal baseline divergence.", table_cell),
            Paragraph("<i>'Latency is 65 milliseconds higher than the normal 24-hour diurnal baseline for this time of day.'</i>", table_cell),
        ],
        [
            Paragraph("<b>3. Why It Happened (Pattern Attribution)</b>", table_cell),
            Paragraph("Correlates symptoms to technical pattern.", table_cell),
            Paragraph("<i>'High latency and elevated packet loss with relatively low traffic load are consistent with a <b>Backhaul Degradation Pattern</b>.'</i>", table_cell),
        ],
    ]
    t_narrative = Table(narrative_data, colWidths=[110, 150, 244])
    t_narrative.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BG]),
    ]))
    story.append(t_narrative)
    story.append(Spacer(1, 6))

    story.append(Paragraph(
        "This distinction is vital for telecom governance:<br/>"
        "NEXUSNET does not make reckless physical claims like 'fiber cable cut at mile 4'. Instead, it accurately informs the engineer that the telemetry signature matches a <b>backhaul transport issue</b> rather than customer congestion. The system provides grounded decision support, keeping the final judgment in the hands of the human engineer.",
        body_style
    ))

    story.append(PageBreak()) # Clean break to keep Section 5 together

    # -------------------------------------------------------------------------
    # SECTION 5: WHAT SHOULD WE DO NEXT?
    # -------------------------------------------------------------------------
    story.append(Paragraph("5. What Should We Do Next? (Operator Actions &amp; Ticketing)", h1_style))

    # Spoken Cue 3
    cue3 = [[Paragraph("<b>[Visual Action: Point to the Operator Action Panel located directly below the two AI cards]</b>", spoken_cue_style)]]
    t_cue3 = Table(cue3, colWidths=[504])
    t_cue3.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(t_cue3)
    story.append(Spacer(1, 6))

    story.append(Paragraph(
        "\"Finally, having understood what happened and why, the operator arrives at our third question: <b>What should we do next?</b>\"",
        body_style
    ))
    story.append(Paragraph(
        "Directly below the AI cards is the compact <b>Operator Action Panel</b>.<br/>"
        "The engineer does not need to leave the page or switch to a separate ticketing software. Right here, they can select one of three standardized actions:",
        body_style
    ))
    story.append(Paragraph("• <b>Create Investigation Task:</b> Opens an urgent work order and routes it to the specialized engineering desk.", bullet_style))
    story.append(Paragraph("• <b>Add to Watchlist:</b> Flags the node for prioritized automated surveillance if the issue is still developing.", bullet_style))
    story.append(Paragraph("• <b>Mark as Investigated:</b> Logs that the alert has been reviewed, mitigated, or verified.", bullet_style))

    story.append(Paragraph(
        "The operator can enter an operational note in the drawer—for example:<br/>"
        "<i>'Investigation task opened. Shifted traffic to backup microwave link; scheduled transmission team for optical interface inspection.'</i>",
        body_style
    ))

    story.append(Spacer(1, 4))
    # Spoken Cue 4
    cue4 = [[Paragraph("<b>[Visual Action: Click 'Submit Action' to show the generated confirmation and Ticket ID]</b>", spoken_cue_style)]]
    t_cue4 = Table(cue4, colWidths=[504])
    t_cue4.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CARD_BG),
        ("BOX", (0, 0), (-1, -1), 1, CARD_BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(t_cue4)
    story.append(Spacer(1, 6))

    story.append(Paragraph(
        "Upon submitting, the system immediately generates an official <b>Ticket ID</b> (such as <b>TICK-3F9A1B</b>) with an audit timestamp, permanently committing the action into our cloud PostgreSQL database.",
        body_style
    ))

    story.append(Spacer(1, 10))

    # -------------------------------------------------------------------------
    # CONCLUSION & SUMMARY WRAP-UP
    # -------------------------------------------------------------------------
    story.append(Paragraph("Conclusion &amp; Wrap-Up (Final Defense Statement)", h1_style))

    conclusion_box = [
        [Paragraph(
            "<b>The Complete Operational Workflow Loop:</b><br/><br/>"
            "<b>Raw Telemetry &rarr; ML Prediction &rarr; AI Explanation &rarr; Prescriptive Action &rarr; Audited Ticket</b><br/><br/>"
            "\"To summarize, NEXUSNET connects the complete end-to-end operational loop. It transforms millions of noisy telemetry alarms into prioritized, explainable intelligence—empowering operators to stop network outages before they happen, while keeping the human in full control.<br/><br/>"
            "<b>Thank you, and we are now ready for your questions!</b>\"",
            quote_style
        )]
    ]
    t_conc = Table(conclusion_box, colWidths=[504])
    t_conc.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT_BG),
        ("BOX", (0, 0), (-1, -1), 1, PRIMARY),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
    ]))
    story.append(t_conc)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] PDF generated at: {output_path}")


if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs")
    os.makedirs(out_dir, exist_ok=True)
    target_path = os.path.join(out_dir, "NEXUSNET_Person_2_Presentation_Script.pdf")
    generate_pdf(target_path)
