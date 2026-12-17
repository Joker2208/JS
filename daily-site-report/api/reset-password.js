import { getAdmin } from "./_firebaseAdmin.js";
import { sendStyledEmail } from "./_mailer.js";

export default async function handler(req,res) {
    if(req.method !== "POST"){
        return res.status(405).json({error: "Method not allowed"});
    }
    try {
        const {email} = req.body || {}; 
        if(!email){
            return res.status(400).json({error: "Email is required."});
        }
    const {adminAuth} = getAdmin();
    const firebaseLink = await adminAuth.generatePasswordResetLink(email.trim());
    const oobCode = new URL(firebaseLink).searchParams.get("oobCode");
    const baseUrl = req.headers.origin || "https://daily-site-report-two.vercel.app";
    const resetUrl = `${baseUrl}/reset-password?oobCode=${encodeURIComponent(oobCode)}`;
    
    await sendStyledEmail({
        to: email.trim(),
        subject: "Reset your Daily Site Report password",
        badge: "Password Reset", 
        heading: "Reset your password", 
        message: "Click the button below to choose a new password for your Riverside Tower Daily Site Report account.",
        buttonText: "Reset Password",
        buttonUrl: resetUrl,
    })
    return res.status(200).json({ok: true})
} catch (err) {
    if(err.code === "auth/user-not-found"){
        return res.status(200).json({ok:true});
    } else {
        return res.status(500).json({ error: err.message});
    }
    
}
}
