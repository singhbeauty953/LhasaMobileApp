import os
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText


logger = logging.getLogger(__name__)

SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
NOTIFICATION_EMAIL = os.getenv("NOTIFICATION_EMAIL")


def get_email_template(content: str, title: str = "Lhasa Interiors") -> str:
    return f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset=\"utf-8\" />
  <meta name=\"viewport\" content=\"width=device-width,initial-scale=1\" />
  <title>{title}</title>
  <style>
    body {{ font-family: Arial, sans-serif; background: #f5f5f5; color: #222; margin: 0; padding: 0; }}
    .wrap {{ max-width: 640px; margin: 24px auto; background: #fff; border: 1px solid #eee; border-radius: 12px; overflow: hidden; }}
    .header {{ background: #4A90E2; color: #fff; padding: 16px 20px; font-size: 18px; font-weight: bold; }}
    .body {{ padding: 20px; line-height: 1.6; }}
    .info-box {{ background: #f7f9fc; border: 1px solid #e8edf5; border-radius: 8px; padding: 12px; margin: 12px 0; }}
    .status-badge {{ display: inline-block; font-size: 12px; padding: 4px 10px; border-radius: 999px; color: #fff; }}
    .status-pending {{ background: #f39c12; }}
    .footer {{ padding: 14px 20px; color: #777; font-size: 12px; border-top: 1px solid #eee; }}
  </style>
</head>
<body>
  <div class=\"wrap\">
    <div class=\"header\">{title}</div>
    <div class=\"body\">{content}</div>
    <div class=\"footer\">Lhasa Interiors • +91-8448333561</div>
  </div>
</body>
</html>
"""


def send_email(to_email: str, subject: str, html_body: str) -> bool:
    try:
        if not SMTP_HOST or not SMTP_USER or not SMTP_PASSWORD or not to_email:
            logger.warning("Email not sent: SMTP/to_email config is missing")
            return False

        msg = MIMEMultipart("alternative")
        msg["From"] = SMTP_USER
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT) as server:
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(SMTP_USER, [to_email], msg.as_string())

        logger.info("Email sent successfully to %s", to_email)
        return True
    except Exception as error:
        logger.error("Email sending failed: %s", error)
        return False
