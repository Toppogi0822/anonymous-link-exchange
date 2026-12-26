import { createHmac, timingSafeEqual } from "node:crypto";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");

  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    return res.status(500).json({ error: "Server configuration error" });
  }

  const cookies = req.headers.cookie || "";
  const token = cookies
    .split(";")
    .map(v => v.trim())
    .find(v => v.startsWith("admin_session="))
    ?.slice("admin_session=".length);

  if (!token) {
    return res.status(401).json({ authenticated: false });
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return res.status(401).json({ authenticated: false });
  }

  const [payload, signature] = parts;
  const expected = createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);

  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return res.status(401).json({ authenticated: false });
  }

  let data;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return res.status(401).json({ authenticated: false });
  }

  if (!data.exp || data.exp < Date.now()) {
    return res.status(401).json({ authenticated: false });
  }

  return res.status(200).json({ authenticated: true });
}
