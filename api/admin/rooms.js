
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
      return res.status(500).json({ error: "Server configuration error" });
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

    const [roomsResponse, linksResponse] = await Promise.all([
      fetch(`${url}/rest/v1/rooms?select=code,created_at&order=created_at.desc`, {
        headers
      }),
      fetch(`${url}/rest/v1/room_links?select=room_code,url,created_at&order=created_at.asc`, {
        headers
      })
    ]);

    if (!roomsResponse.ok || !linksResponse.ok) {
  const roomsError = await roomsResponse.text();
  const linksError = await linksResponse.text();

  console.error("Rooms error:", roomsError);
  console.error("Links error:", linksError);

  return res.status(500).json({
    error: "データ取得に失敗しました",
    details: {
      rooms: roomsError,
      links: linksError
    }
  });
}

    const rooms = await roomsResponse.json();
    const links = await linksResponse.json();

    const groups = rooms.map(room => ({
      code: room.code,
      links: links
        .filter(link => link.room_code === room.code)
        .map(link => ({
          url: link.url,
          created_at: link.created_at
        }))
    }));

    return res.status(200).json(groups);

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
}
