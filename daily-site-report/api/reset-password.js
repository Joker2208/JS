import { getAdmin } from "./_firebaseAdmin.js";
import { resolveSafeOrigin, sendStyledEmail } from "./_mailer.js";

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const rateBuckets = new Map();

function isRateLimited(key) {
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
    if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
        rateBuckets.set(key, recent);
        return true;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    return false;
}

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }
    try {
        const { email } = req.body || {};
        const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ error: "A valid email is required." });
        }

        const clientIp =
            String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown")
                .split(",")[0]
                .trim();

        if (isRateLimited(`ip:${clientIp}`) || isRateLimited(`email:${cleanEmail}`)) {
            return res.status(429).json({
                error: "Too many password reset requests. Please wait 15 minutes and try again.",
            });
        }

        const { adminAuth } = getAdmin();
        const firebaseLink = await adminAuth.generatePasswordResetLink(cleanEmail);
        const oobCode = new URL(firebaseLink).searchParams.get("oobCode");
        const baseUrl = resolveSafeOrigin(req.headers.origin);
        const resetUrl = `${baseUrl}/reset-password?oobCode=${encodeURIComponent(oobCode)}`;

        await sendStyledEmail({
            to: cleanEmail,
            subject: "Reset your Daily Site Report password",
            badge: "Password Reset",
            heading: "Reset your password",
            message:
                "Click the button below to choose a new password for your Daily Site Report account.",
            buttonText: "Reset Password",
            buttonUrl: resetUrl,
        });
        return res.status(200).json({ ok: true });
    } catch (err) {
        if (err.code === "auth/user-not-found") {
            return res.status(200).json({ ok: true });
        }
        return res.status(500).json({ error: err.message });
    }
}
