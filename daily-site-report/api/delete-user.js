import { verifySuperadmin } from "./_firebaseAdmin.js";
import { getAccountLifecycleTemplate, sendStyledEmail } from "./_mailer.js";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }
    try {
        const { decoded, adminAuth, rtdbRequest } = await verifySuperadmin(req);
        const { uid, email: bodyEmail, sendEmail = true } = req.body || {};
        if (!uid) {
            return res.status(400).json({ error: "Missing user uid" });
        }
        if (uid === decoded.uid) {
            return res.status(400).json({ error: "Cannot delete your own account." });
        }

        // Resolve missing email from RTDB and Auth in parallel only when the caller needs server-side email
        let targetEmail = typeof bodyEmail === "string" ? bodyEmail.trim() : "";
        if (sendEmail && !targetEmail) {
            const [profile, authUser] = await Promise.all([
                rtdbRequest(`users/${uid}`).catch(() => null),
                adminAuth.getUser(uid).catch(() => null),
            ]);
            targetEmail = String(profile?.email || authUser?.email || "").trim();
        }

        // Delete Firebase Auth user and RTDB profile concurrently to cut latency in half
        await Promise.all([
            adminAuth.deleteUser(uid).catch((authErr) => {
                // If user was already missing from Auth, still clean up the RTDB profile
                if (authErr.code !== "auth/user-not-found") throw authErr;
            }),
            rtdbRequest(`users/${uid}`, { method: "DELETE" }),
        ]);

        // Send deletion notification in its own try/catch so email issues never block deletion
        let emailSent = false;
        let emailError = "";
        if (sendEmail && targetEmail) {
            const template = getAccountLifecycleTemplate({
                type: "deleted",
                email: targetEmail,
                adminContact: decoded?.email,
                origin: req.headers.origin,
            });
            try {
                await sendStyledEmail({
                    to: targetEmail,
                    ...template,
                });
                emailSent = true;
            } catch (mailErr) {
                emailError = mailErr.message;
            }
        }

        return res.status(200).json({ ok: true, emailSent, emailError });
    } catch (err) {
        return res.status(err.status || 500).json({ error: err.message });
    }
}