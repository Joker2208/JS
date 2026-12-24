import { verifySuperadmin } from "./_firebaseAdmin.js";
import { getAccountLifecycleTemplate, sendStyledEmail } from "./_mailer.js";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed." });
    }
    try {
        const { decoded } = await verifySuperadmin(req);
        const { email, role, type = "role" } = req.body || {};
        const cleanEmail = email?.trim();
        if (!cleanEmail) {
            return res.status(400).json({ error: "Email is required." });
        }
        if (type === "role" && !role) {
            return res.status(400).json({ error: "Role is required." });
        }

        const template = getAccountLifecycleTemplate({
            type,
            email: cleanEmail,
            role,
            adminContact: decoded?.email,
            origin: req.headers.origin,
        });
        if (!template) {
            return res.status(400).json({ error: `Unsupported notification type: ${type}` });
        }

        await sendStyledEmail({
            to: cleanEmail,
            ...template,
        });
        return res.status(200).json({ ok: true });
    } catch (err) {
        return res.status(err.status || 500).json({ error: err.message });
    }
}