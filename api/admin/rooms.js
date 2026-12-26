import { createHmac, timingSafeEqual } from "node:crypto";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const secret = process.env.ADMIN_SESSION_SECRET;
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;

    if (!secret || !url || !key) {
  return res.status(500).json({
    error: "Server configuration error",
    missing: {
      ADMIN_SESSION_SECRET: !secret,
      SUPABASE_URL: !url,
      SUPABASE_SECRET_KEY: !key
    }
  });
}

    const cookies = req.headers.cookie || "";
    const token = cookies
      .split(";")
      .map(v => v.trim())
      .find(v => v.startsWith("admin_session="))
      ?.slice("admin_session=".length);

    if (!token) {
      return res.status(401).json({ error: "ログインが必要です" });
    }

    const parts = token.split(".");
    if (parts.length !== 2) {
      return res.status(401).json({ error: "認証に失敗しました" });
    }

    const [payload, signature] = parts;
    const expected = createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    const a = Buffer.from(signature);
    const b = Buffer.from(expected);

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return res.status(401).json({ error: "認証に失敗しました" });
    }

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );

    if (!session.exp || session.exp < Date.now()) {
      return res.status(401).json({ error: "ログイン期限が切れました" });
    }

    const headers = {
      apikey: key,
      Authorization: `Bearer ${key}`
    };

    const base = url.replace(/\/$/, "");

    const [roomsResponse, linksResponse, historyResponse] =
      await Promise.all([
        fetch(`${base}/rest/v1/rooms?select=code&order=code.asc`, {
          headers
        }),
        fetch(`${base}/rest/v1/room_links?select=room_code,url,file_title,created_at`, {
          headers
        }),
        fetch(`${base}/rest/v1/room_link_history?select=room_code,url,file_title,created_at,archived_at&order=archived_at.desc`, {
          headers
        })
      ]);

    if (
      !roomsResponse.ok ||
      !linksResponse.ok ||
      !historyResponse.ok
    ) {
      const errors = {
        rooms: await roomsResponse.text(),
        links: await linksResponse.text(),
        history: await historyResponse.text()
      };

      console.error(errors);

      return res.status(500).json({
        error: "データ取得に失敗しました"
      });
    }

    const rooms = await roomsResponse.json();
    const links = await linksResponse.json();
    const history = await historyResponse.json();

    const codes = new Set([
      ...rooms.map(room => room.code),
      ...links.map(link => link.room_code),
      ...history.map(link => link.room_code)
    ]);

    const groups = [...codes].sort().map(code => ({
      code,

      links: links
        .filter(link => link.room_code === code)
        .map(link => ({
          url: link.url,
          file_title: link.file_title,
          created_at: link.created_at
        })),

      history: history
        .filter(link => link.room_code === code)
        .map(link => ({
          url: link.url,
          file_title: link.file_title,
          created_at: link.created_at,
          archived_at: link.archived_at
        }))
    }));

    return res.status(200).json(groups);

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
}
