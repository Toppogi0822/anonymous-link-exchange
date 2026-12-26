import { scryptSync, timingSafeEqual, randomBytes } from "node:crypto";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { password } = req.body || {};
    if (typeof password !== "string" || password.length > 200) {
      return res.status(400).json({ error: "入力を確認してください" });
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;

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

    const [algorithm, salt, stored] = rows[0].password_hash.split(":");
    if (algorithm !== "scrypt") {
      return res.status(500).json({ error: "設定エラー" });
    }

    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(stored, "hex");

    if (actual.length !== expected.length ||
        !timingSafeEqual(actual, expected)) {
      return res.status(401).json({ error: "パスワードが違います" });
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = scryptSync(token, salt, 64).toString("hex");

    // セッション保存機能を追加するまでログインを許可しない
    return res.status(501).json({
      error: "セッション機能はまだ設定されていません"
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
}
