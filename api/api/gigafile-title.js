function allowed(url) {
  const host = url.hostname.toLowerCase();

  return url.protocol === "https:" && (
    host === "gigafile.nu" ||
    host.endsWith(".gigafile.nu") ||
    host === "gigafile.jp" ||
    host.endsWith(".gigafile.jp") ||
    host === "xgf.nu"
  );
}

function attr(tag, name) {
  const match = tag.match(
    new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "i")
  );
  return match ? (match[1] ?? match[2]) : null;
}

function clean(value) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

function extractTitle(html) {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    const property = attr(tag, "property") || attr(tag, "name");

    if (
      property &&
      ["og:title", "twitter:title"].includes(property.toLowerCase())
    ) {
      const value = attr(tag, "content");
      if (value) return clean(value);
    }
  }

  const inputTags = html.match(/<input\b[^>]*>/gi) || [];

  for (const tag of inputTags) {
    const name = (attr(tag, "id") || attr(tag, "name") || "").toLowerCase();

    if (name.includes("filename") || name.includes("file_name")) {
      const value = attr(tag, "value");
      if (value) return clean(value);
    }
  }

  const scriptMatch = html.match(
    /(?:fileName|file_name|filename)\s*[:=]\s*["']([^"']+)["']/i
  );

  if (scriptMatch) return clean(scriptMatch[1]);

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

  if (titleMatch) {
    const title = clean(titleMatch[1]);
    if (!/^(gigafile|ギガファイル便)$/i.test(title)) {
      return title;
    }
  }

  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const rawUrl = req.body?.url;

    if (typeof rawUrl !== "string" || rawUrl.length > 2048) {
      return res.status(400).json({ error: "Invalid URL" });
    }

    let current = new URL(rawUrl);

    if (!allowed(current)) {
      return res.status(400).json({ error: "Invalid URL" });
    }

    let response;

    for (let i = 0; i < 5; i++) {
      response = await fetch(current.href, {
        redirect: "manual",
        headers: {
          "User-Agent": "Mozilla/5.0",
          "Accept": "text/html"
        },
        signal: AbortSignal.timeout(8000)
      });

      if (![301, 302, 303, 307, 308].includes(response.status)) {
        break;
      }

      const location = response.headers.get("location");
      if (!location) return res.status(200).json({ title: null });

      const next = new URL(location, current);

      if (!allowed(next)) {
        return res.status(200).json({ title: null });
      }

      await response.body?.cancel();
      current = next;
    }

    if (!response || !response.ok) {
      return res.status(200).json({ title: null });
    }

    const type = response.headers.get("content-type") || "";

    if (!type.includes("text/html")) {
      return res.status(200).json({ title: null });
    }

    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      total += value.length;

      if (total > 1000000) {
        await reader.cancel();
        return res.status(200).json({ title: null });
      }

      chunks.push(Buffer.from(value));
    }

    const html = Buffer.concat(chunks).toString("utf8");
    const title = extractTitle(html);

    return res.status(200).json({ title });

  } catch (error) {
    console.error("GigaFile title error:", error);
    return res.status(200).json({ title: null });
  }
}
