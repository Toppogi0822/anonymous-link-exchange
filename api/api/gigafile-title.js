export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { url } = req.body || {};
    const parsed = new URL(url);

    if (
      parsed.protocol !== "https:" ||
      !(
        parsed.hostname === "gigafile.nu" ||
        parsed.hostname.endsWith(".gigafile.nu")
      )
    ) {
      return res.status(400).json({ error: "Invalid URL" });
    }

    const response = await fetch(parsed.href, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok || response.status >= 300) {
      return res.status(502).json({ error: "Page unavailable" });
    }

    const html = await response.text();

    const titleMatch =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i);

    if (!titleMatch) {
      return res.status(200).json({ title: null });
    }

    const title = titleMatch[1]
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim()
      .slice(0, 200);

    return res.status(200).json({ title: title || null });
  } catch {
    return res.status(200).json({ title: null });
  }
}
