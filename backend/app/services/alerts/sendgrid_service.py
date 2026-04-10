"""
SendGrid Email Alert Service
"""
from app.config import settings


def send_email_alert(to_email: str, mentor_name: str, student_name: str,
                     risk_score: float, explanation: str, student_id: str) -> dict:
    """Send email alert to mentor when student crosses risk threshold."""
    if not settings.SENDGRID_API_KEY:
        message = (
            f"[MOCK EMAIL] To: {to_email}\n"
            f"Subject: ⚠️ Academic Risk Alert — {student_name}\n"
            f"Hi {mentor_name}, student {student_name} ({student_id}) has a risk score of "
            f"{risk_score:.0f}/100.\n{explanation}"
        )
        print(message)
        return {"status": "mock", "message": message}

    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
        html_content = f"""
        <html><body style="font-family:Arial,sans-serif;padding:20px;background:#f5f5f5;">
        <div style="background:white;border-radius:8px;padding:24px;max-width:600px;margin:auto;">
          <h2 style="color:#e53e3e;">⚠️ Academic Risk Alert</h2>
          <p>Dear <strong>{mentor_name}</strong>,</p>
          <p>Student <strong>{student_name}</strong> (ID: {student_id}) has crossed the risk threshold.</p>
          <div style="background:#fff5f5;border-left:4px solid #e53e3e;padding:12px;border-radius:4px;">
            <strong>Risk Score: {risk_score:.0f} / 100</strong><br/>
            {explanation}
          </div>
          <p style="margin-top:16px;">Please log in to the dashboard to take immediate action.</p>
          <a href="http://localhost:5173" style="background:#3182ce;color:white;padding:10px 20px;
             border-radius:6px;text-decoration:none;display:inline-block;">
            Open Dashboard →
          </a>
        </div></body></html>
        """
        message = Mail(
            from_email=settings.SENDGRID_FROM_EMAIL,
            to_emails=to_email,
            subject=f"⚠️ Academic Risk Alert — {student_name}",
            html_content=html_content,
        )
        sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
        response = sg.send(message)
        return {"status": "sent", "status_code": response.status_code}
    except Exception as e:
        return {"status": "error", "error": str(e)}
