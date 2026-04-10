"""
Twilio SMS Alert Service
"""
from app.config import settings


def send_sms_alert(to_phone: str, student_name: str, risk_score: float, explanation: str) -> dict:
    """Send SMS alert to mentor when student crosses risk threshold."""
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
        message = (
            f"[MOCK SMS] To: {to_phone}\n"
            f"⚠️ RISK ALERT: {student_name} has a risk score of {risk_score:.0f}/100.\n"
            f"{explanation}"
        )
        print(message)
        return {"status": "mock", "message": message}

    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        body = (
            f"⚠️ Academic Risk Alert\n"
            f"Student: {student_name}\n"
            f"Risk Score: {risk_score:.0f}/100\n"
            f"{explanation}\n"
            f"Please check the dashboard immediately."
        )
        msg = client.messages.create(body=body, from_=settings.TWILIO_PHONE_NUMBER, to=to_phone)
        return {"status": "sent", "sid": msg.sid}
    except Exception as e:
        return {"status": "error", "error": str(e)}
