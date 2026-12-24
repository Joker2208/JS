// Import Nodemailer to send styled HTML emails via Gmail SMTP
import nodemailer from "nodemailer";

// Escapes special HTML characters in dynamic text before inserting into the email template
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

let cachedTransporter = null;
let cachedAuthKey = "";

// Reuse a pooled IPv4 Gmail SMTP transporter so consecutive emails skip fresh TCP/TLS/AUTH handshakes
function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  // Guard: stop cleanly if Gmail SMTP credentials are not configured in Vercel
  if (!user || !pass) {
    throw new Error("Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variables.");
  }

  const authKey = `${user}:${pass}`;
  if (!cachedTransporter || cachedAuthKey !== authKey) {
    if (cachedTransporter) {
      cachedTransporter.close();
    }
    cachedTransporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      family: 4,
      pool: true,
      maxConnections: 3,
      maxMessages: 50,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: { user, pass },
    });
    cachedAuthKey = authKey;
  }

  return { user, transporter: cachedTransporter };
}

// Sends a warm Site Field Logbook styled HTML email with a primary action button
export async function sendStyledEmail({
  to,
  subject,
  badge = "Daily Site Report",
  heading,
  message,
  buttonText,
  buttonUrl,
  footerNote = "Riverside Tower · Field Logbook Portal",
}) {
  const { user, transporter } = getTransporter();

  const safeBadge = escapeHtml(badge);
  const safeHeading = escapeHtml(heading);
  const safeMessage = escapeHtml(message);
  const safeButtonText = escapeHtml(buttonText);
  const safeFooter = escapeHtml(footerNote);

  const html = `
  <!doctype html>
  <html>
    <body style="margin:0;padding:0;background-color:#f6f4ef;font-family:'Segoe UI',Arial,sans-serif;color:#1c1917;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f6f4ef;padding:32px 16px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#ffffff;border:1px solid #e4dfd7;border-top:4px solid #c2410c;border-radius:10px;overflow:hidden;">
              <tr>
                <td style="padding:28px 28px 16px 28px;border-bottom:1px solid #e4dfd7;">
                  <span style="display:inline-block;background-color:#fff7ed;color:#9a3412;border:1px solid #fed7aa;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">
                    ${safeBadge}
                  </span>
                  <h1 style="margin:14px 0 0 0;font-size:22px;line-height:1.3;color:#1c1917;">
                    ${safeHeading}
                  </h1>
                </td>
              </tr>
              <tr>
                <td style="padding:24px 28px;">
                  <p style="margin:0 0 24px 0;font-size:15px;line-height:1.65;color:#57534e;">
                    ${safeMessage}
                  </p>
                  <table role="presentation" cellspacing="0" cellpadding="0">
                    <tr>
                      <td style="border-radius:8px;background-color:#c2410c;">
                        <a href="${buttonUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">
                          ${safeButtonText}
                        </a>
                      </td>
                    </tr>
                  </table>
                  <p style="margin:22px 0 0 0;font-size:12px;line-height:1.5;color:#78716c;word-break:break-all;">
                    If the button does not work, copy and open this URL:<br />
                    <a href="${buttonUrl}" style="color:#9a3412;">${escapeHtml(buttonUrl)}</a>
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding:16px 28px;background-color:#faf8f4;border-top:1px solid #e4dfd7;font-size:12px;color:#78716c;">
                  ${safeFooter}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  await transporter.sendMail({
    from: `"Daily Site Report" <${user}>`,
    to,
    subject,
    html,
  });
}

// Trusted origins allowed in outbound email action links (blocks Origin-header phishing)
const ALLOWED_ORIGINS = new Set([
  "https://daily-site-report-two.vercel.app",
  "https://daily-site-report-joker-2326.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

export function resolveSafeOrigin(originHeader) {
  if (typeof originHeader === "string") {
    const trimmed = originHeader.trim().replace(/\/$/, "");
    if (ALLOWED_ORIGINS.has(trimmed)) {
      return trimmed;
    }
  }
  return "https://daily-site-report-two.vercel.app";
}

// Builds consistent email content for account lifecycle events (role, suspended, reactivated, deleted)
export function getAccountLifecycleTemplate({ type, email, role, adminContact, origin }) {
  const baseUrl = resolveSafeOrigin(origin);
  const loginUrl = `${baseUrl}/login`;
  const contact = adminContact || "your project administrator";

  const templates = {
    role: {
      subject: `Your Daily Site Report role is ready: ${role}`,
      badge: "Account Approved",
      heading: `You have been assigned the ${role} role`,
      message: `Your Riverside Tower Daily Site Report account (${email}) has been approved with the ${role} role. Click below to sign in and open your portal.`,
      buttonText: "Sign In to Portal",
      buttonUrl: loginUrl,
    },
    suspended: {
      subject: "Notice: Your Daily Site Report account has been suspended",
      badge: "Account Suspended",
      heading: "Your portal access has been suspended",
      message: `Your Riverside Tower Daily Site Report account (${email}) was suspended by an administrator (${contact}). If you believe this was done by mistake, please contact ${contact} right away so they can restore your access.`,
      buttonText: "View Login Portal",
      buttonUrl: loginUrl,
      footerNote: "If this suspension was unintentional, please contact your Superadmin to reactivate your account.",
    },
    reactivated: {
      subject: "Good news: Your Daily Site Report account is active again",
      badge: "Account Reactivated",
      heading: "Your portal access has been restored",
      message: `Your Riverside Tower Daily Site Report account (${email}) has been reactivated by ${contact}. You can sign back in using the button below.`,
      buttonText: "Sign In to Portal",
      buttonUrl: loginUrl,
    },
    deleted: {
      subject: "Notice: Your Daily Site Report account has been deleted",
      badge: "Account Deleted",
      heading: "Your Daily Site Report account was removed",
      message: `Your Riverside Tower Daily Site Report account (${email}) has been deleted by an administrator (${contact}). If this was done by mistake, please contact ${contact} immediately so a replacement account can be issued.`,
      buttonText: "Open Daily Site Report",
      buttonUrl: baseUrl,
      footerNote: "If you were an active client or team member and did not expect this change, please contact your Superadmin right away.",
    },
  };

  return templates[type] || null;
}