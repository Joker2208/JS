import { verifySuperadmin } from "./_firebaseAdmin.js";

// Disables/enables a user in Firebase Auth, revokes active tokens on suspend, and updates RTDB status
export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }
    try {
        const { decoded, adminAuth, rtdbRequest } = await verifySuperadmin(req);
        const { uid, suspended } = req.body || {};
        if (!uid || typeof suspended !== "boolean") {
            return res.status(400).json({ error: "Missing uid or suspended boolean" });
        }
        if (uid === decoded.uid) {
            return res.status(400).json({ error: "Cannot suspend your own admin account." });
        }

        await Promise.all([
            adminAuth.updateUser(uid, { disabled: suspended }).then(() =>
                suspended ? adminAuth.revokeRefreshTokens(uid) : null
            ),
            rtdbRequest(`users/${uid}/suspended`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(suspended),
            }),
        ]);

        return res.status(200).json({ ok: true });
    } catch (err) {
        return res.status(err.status || 500).json({ error: err.message });
    }
}
