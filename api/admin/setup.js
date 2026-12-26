import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { setupSecret, password } = req.body || {};

    const secret = process.env.ADMIN_SETUP_SECRET;
    const supabaseKey = process.env.SUPABASE_SECRET_KEY;
    const supabaseUrl = process.env.SUPABASE_URL;

    if (!secret || !supabaseKey || !supabaseUrl) {
      return res.status(500).json({ error: "Server configuration error" });
    }

    const a = Buffer.from(String(setupSecret || ""));
    const b = Buffer.from(secret);

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return res.status(403).json({ error: "認証に失敗しました" });
    }

    if (typeof password !== "string" || password.length < 12) {
      return res.status(400).json({
        error: "パスワードは12文字以上にしてください"
      });
    }

    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(password, salt, 64).toString("hex");
    const passwordHash = `scrypt:${salt}:${hash}`;

    const response = await fetch(
      `${supabaseUrl}/rest/v1/admin_credentials`,
      {
        method: "POST",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          id: true,
          password_hash: passwordHash
        })
      }
    );

    if (!response.ok) {
      return res.status(400).json({
        error: "設定に失敗しました。既に設定済みか確認してください。"
      });
    }

    return res.status(200).json({
      message: "管理者パスワードを設定しました"
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
}
