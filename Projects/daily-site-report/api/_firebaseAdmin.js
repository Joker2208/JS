import { getApp, getApps, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

let cachedAccessToken = "";
let cachedTokenExpiry = 0;

async function getCachedAccessToken() {
  if (cachedAccessToken && Date.now() < cachedTokenExpiry) {
    return cachedAccessToken;
  }
  const tokenInfo = await getApp().options.credential.getAccessToken();
  cachedAccessToken = tokenInfo.access_token;
  cachedTokenExpiry = Date.now() + Math.max((tokenInfo.expires_in || 3600) - 60, 60) * 1000;
  return cachedAccessToken;
}

export function getAdmin() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  const databaseURL = process.env.VITE_FIREBASE_DATABASE_URL;
  if (!getApps().length) {
    if (!raw || !databaseURL) {
      throw new Error("Missing Firebase Admin Environment Variables.");
    }
    const serviceAccount = JSON.parse(raw);
    initializeApp({ credential: cert(serviceAccount), databaseURL });
  }

  // Uses Firebase RTDB REST API over HTTPS so server calls never hang on Node WebSockets
  async function rtdbRequest(dbPath, options = {}) {
    const accessToken = await getCachedAccessToken();
    const base = (process.env.VITE_FIREBASE_DATABASE_URL || "").replace(/\/$/, "");
    const cleanPath = dbPath.replace(/^\/+/, "");
    const res = await fetch(`${base}/${cleanPath}.json?access_token=${encodeURIComponent(accessToken)}`, options);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Database error (${res.status}): ${text}`);
    }
    return res.json();
  }

  return { adminAuth: getAuth(), rtdbRequest };
}

export async function verifySuperadmin(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    const err = new Error("Missing Auth Token");
    err.status = 401;
    throw err;
  }
  const token = header.slice(7);
  const { adminAuth, rtdbRequest } = getAdmin();
  const decoded = await adminAuth.verifyIdToken(token);
  const profile = await rtdbRequest(`users/${decoded.uid}`);

  if (!profile || profile.role !== "superadmin" || profile.suspended === true) {
    const err = new Error("Superadmin access required");
    err.status = 403;
    throw err;
  }
  return { decoded, adminAuth, rtdbRequest };
}
