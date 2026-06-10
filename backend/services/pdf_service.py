import os
import logging
from typing import Dict, Any, List
from backend.config import settings

logger = logging.getLogger(__name__)

def generate_pdf_report(
    candidate_name: str,
    job_title: str,
    report_data: Dict[str, Any],
    qa_list: List[Dict[str, Any]],
    output_filename: str
) -> str:
    """
    Generates a beautifully formatted PDF feedback report using ReportLab.
    Returns the absolute path to the generated PDF.
    """
    reports_dir = os.path.join(settings.UPLOAD_DIR, "reports")
    os.makedirs(reports_dir, exist_ok=True)
    file_path = os.path.join(reports_dir, output_filename)
    
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
        
        doc = SimpleDocTemplate(
            file_path,
            pagesize=letter,
            rightMargin=40,
            leftMargin=40,
            topMargin=40,
            bottomMargin=40
        )
        
        styles = getSampleStyleSheet()
        
        # Define custom color scheme
        primary_color = colors.HexColor("#3b82f6")  # Indigo/Blue
        secondary_color = colors.HexColor("#10b981")  # Emerald
        dark_neutral = colors.HexColor("#1f2937")  # Slate Gray
        light_neutral = colors.HexColor("#f3f4f6")  # Light gray
        border_color = colors.HexColor("#e5e7eb")
        
        # Modify existing styles or add unique ones
        title_style = ParagraphStyle(
            'ReportTitle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=24,
            textColor=primary_color,
            spaceAfter=15,
            alignment=TA_LEFT
        )
        
        subtitle_style = ParagraphStyle(
            'ReportSubtitle',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=12,
            textColor=colors.HexColor("#4b5563"),
            spaceAfter=25
        )
        
        h1_style = ParagraphStyle(
            'SectionH1',
            parent=styles['Heading2'],
            fontName='Helvetica-Bold',
            fontSize=16,
            textColor=dark_neutral,
            spaceBefore=15,
            spaceAfter=10,
            borderPadding=4
        )
        
        h2_style = ParagraphStyle(
            'SectionH2',
            parent=styles['Heading3'],
            fontName='Helvetica-Bold',
            fontSize=12,
            textColor=primary_color,
            spaceBefore=10,
            spaceAfter=6
        )
        
        body_style = ParagraphStyle(
            'ReportBody',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=10,
            textColor=colors.HexColor("#374151"),
            leading=14,
            spaceAfter=10
        )
        
        bullet_style = ParagraphStyle(
            'ReportBullet',
            parent=body_style,
            leftIndent=15,
            firstLineIndent=-10,
            spaceAfter=5
        )
        
        roadmap_style = ParagraphStyle(
            'RoadmapItem',
            parent=body_style,
            spaceAfter=4
        )
        
        story = []
        
        # --- HEADER SECTION ---
        story.append(Paragraph("AI RECRUITMENT REPORT", title_style))
        story.append(Paragraph(f"<b>Candidate:</b> {candidate_name} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Job Profile:</b> {job_title} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Date:</b> {report_data.get('date', 'June 3, 2026')}", subtitle_style))
        story.append(Spacer(1, 10))
        
        # --- SCORE METRICS TABLE ---
        resume_score = report_data.get("resume_match_score", 0.0)
        interview_score = report_data.get("interview_score", 0.0)
        hiring_recommendation = report_data.get("hiring_recommendation", "N/A")
        
        metrics_data = [
            [
                Paragraph("<b>Resume Match Score</b>", body_style),
                Paragraph("<b>Mock Interview Score</b>", body_style),
                Paragraph("<b>Hiring Recommendation</b>", body_style)
            ],
            [
                Paragraph(f"<font size=18 color='#3b82f6'><b>{resume_score}%</b></font>", body_style),
                Paragraph(f"<font size=18 color='#10b981'><b>{interview_score}%</b></font>", body_style),
                Paragraph(f"<font size=16 color='#1f2937'><b>{hiring_recommendation}</b></font>", body_style)
            ]
        ]
        
        metrics_table = Table(metrics_data, colWidths=[175, 175, 175])
        metrics_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), light_neutral),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('GRID', (0, 0), (-1, -1), 1, border_color),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
            ('TOPPADDING', (0, 0), (-1, -1), 12),
        ]))
        
        story.append(metrics_table)
        story.append(Spacer(1, 20))
        
        # --- EXECUTIVE SUMMARY ---
        story.append(Paragraph("Executive Summary", h1_style))
        summary_text = report_data.get("candidate_summary", "No summary available.")
        story.append(Paragraph(summary_text, body_style))
        story.append(Spacer(1, 10))
        
        # --- STRENGTHS & WEAKNESSES ---
        strengths_elements = []
        strengths_elements.append(Paragraph("Strengths", h2_style))
        for strength in report_data.get("strengths", []):
            strengths_elements.append(Paragraph(f"&bull; {strength}", bullet_style))
            
        weaknesses_elements = []
        weaknesses_elements.append(Paragraph("Weaknesses / Gaps", h2_style))
        for weakness in report_data.get("weaknesses", []):
            weaknesses_elements.append(Paragraph(f"&bull; {weakness}", bullet_style))
        if not report_data.get("weaknesses"):
            for gap in report_data.get("skill_gaps", []):
                weaknesses_elements.append(Paragraph(f"&bull; {gap}", bullet_style))
                
        # Side-by-side strengths and weaknesses
        sw_data = [[strengths_elements, weaknesses_elements]]
        sw_table = Table(sw_data, colWidths=[260, 260])
        sw_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('RIGHTPADDING', (0, 0), (0, 0), 10),
            ('LEFTPADDING', (1, 0), (1, 0), 10),
        ]))
        
        story.append(sw_table)
        story.append(Spacer(1, 20))
        
        # --- RECOMMENDED ROADMAP ---
        story.append(Paragraph("Recommended Upskilling Roadmap", h1_style))
        roadmap = report_data.get("recommended_roadmap", [])
        if roadmap:
            roadmap_data = [[Paragraph("<b>Timeframe</b>", body_style), Paragraph("<b>Milestone & Actions</b>", body_style)]]
            for step in roadmap:
                timeframe = step.get("timeframe", "N/A")
                milestone = step.get("milestone", "")
                actions = step.get("actions", "")
                content = f"<b>{milestone}</b><br/>{actions}"
                roadmap_data.append([
                    Paragraph(timeframe, body_style),
                    Paragraph(content, body_style)
                ])
            roadmap_table = Table(roadmap_data, colWidths=[100, 420])
            roadmap_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), light_neutral),
                ('GRID', (0, 0), (-1, -1), 0.5, border_color),
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('TOPPADDING', (0, 0), (-1, -1), 8),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ]))
            story.append(roadmap_table)
        else:
            suggestions = report_data.get("improvement_suggestions", [])
            for sug in suggestions:
                story.append(Paragraph(f"&bull; {sug}", bullet_style))
                
        story.append(Spacer(1, 20))
        
        # --- INTERVIEW RESPONSES (NEW PAGE OR KEEPTOGETHER) ---
        story.append(PageBreak())
        story.append(Paragraph("Detailed Interview Performance", title_style))
        story.append(Spacer(1, 10))
        
        for idx, qa in enumerate(qa_list):
            q_text = qa.get("text", qa.get("question", ""))
            a_text = qa.get("answer", "")
            eval_data = qa.get("evaluation", {})
            q_score = eval_data.get("score", 0.0)
            q_feedback = eval_data.get("feedback", "No feedback available.")
            
            qa_elements = [
                Paragraph(f"<b>Q{idx + 1}: {q_text}</b>", h2_style),
                Paragraph(f"<b>Candidate Answer:</b> <i>{a_text}</i>", body_style),
                Paragraph(f"<b>Score:</b> {q_score}/100 &nbsp;&nbsp;|&nbsp;&nbsp; <b>Evaluation feedback:</b> {q_feedback}", body_style),
                Spacer(1, 10)
            ]
            story.append(KeepTogether(qa_elements))
            
        doc.build(story)
        logger.info(f"Successfully generated PDF report at: {file_path}")
        return file_path
        
    except ImportError:
        logger.warning("ReportLab not installed or fail to import. Generating mock text file report.")
        # Fallback to writing a clean text file but naming it .pdf or serving it as report text
        # Let's write a plain text summary in the file as a safe fallback
        with open(file_path, "w") as f:
            f.write(f"--- MOCK PDF REPORT ---\n")
            f.write(f"Candidate: {candidate_name}\n")
            f.write(f"Job: {job_title}\n")
            f.write(f"Resume Match Score: {report_data.get('resume_match_score', 0.0)}%\n")
            f.write(f"Interview Score: {report_data.get('interview_score', 0.0)}%\n")
            f.write(f"Recommendation: {report_data.get('hiring_recommendation', 'N/A')}\n\n")
            f.write(f"Summary:\n{report_data.get('candidate_summary', '')}\n\n")
            f.write(f"Strengths: {', '.join(report_data.get('strengths', []))}\n")
            f.write(f"Weaknesses: {', '.join(report_data.get('weaknesses', []))}\n")
        return file_path
    except Exception as e:
        logger.error(f"Error generating PDF report: {e}")
        # Create empty file as backup to prevent crash
        with open(file_path, "w") as f:
            f.write(f"Report generation error: {str(e)}")
        return file_path
