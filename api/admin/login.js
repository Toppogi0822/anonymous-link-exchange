
import {
  scryptSync,
  timingSafeEqual,
  createHmac
} from "node:crypto";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { password } = req.body || {};
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    const secret = process.env.ADMIN_SESSION_SECRET;

    const missing = [];

if (!url) missing.push("SUPABASE_URL");
if (!key) missing.push("SUPABASE_SECRET_KEY");
if (!secret) missing.push("ADMIN_SESSION_SECRET");

if (missing.length > 0) {
  return res.status(500).json({
    error: "Server configuration error: " + missing.join(", ")
  });
}
    if (typeof password !== "string" || password.length > 200) {
      return res.status(400).json({ error: "入力を確認してください" });
    }

    const response = await fetch(
      `${url}/rest/v1/admin_credentials?select=password_hash&id=eq.true`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`
        }
      }
    );

    if (!response.ok) {
      return res.status(500).json({ error: "設定を確認してください" });
    }

    const rows = await response.json();

    if (!rows.length) {
      return res.status(403).json({ error: "初回設定が必要です" });
    }

    const parts = rows[0].password_hash.split(":");

    if (parts.length !== 3 || parts[0] !== "scrypt") {
      return res.status(500).json({ error: "設定エラー" });
    }

    const [, salt, stored] = parts;
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(stored, "hex");

    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      return res.status(401).json({ error: "パスワードが違います" });
    }

    const payload = Buffer.from(
      JSON.stringify({
        exp: Date.now() + 8 * 60 * 60 * 1000
      })
    ).toString("base64url");

    const signature = createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    const token = `${payload}.${signature}`;

    res.setHeader(
      "Set-Cookie",
      `admin_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
    );

    return res.status(200).json({ success: true });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
}
