/**
 * Cloudflare Worker Proxy for Private Telegram Channel MP3 Download & Playback
 *
 * Setup (Cloudflare Dashboard -> Workers & Pages -> Create Worker -> Edit code):
 * 1. Paste this entire code and click Deploy.
 * 2. Go to Settings -> Variables and Secrets -> Add Secret:
 *    - Name: BOT_TOKEN
 *    - Value: Your Telegram Bot Token (bot must be Admin in the private channel)
 * 3. (Optional) Add Secret ACCESS_KEY to lock this endpoint from unauthorized users.
 *    If you set ACCESS_KEY here, put the same value in WORKER_KEY inside calls.html.
 *
 * Endpoints:
 *   Download MP3 : https://YOUR-WORKER.workers.dev/?file_id=<FILE_ID>&name=<FILE.mp3>
 *   Stream/Play  : https://YOUR-WORKER.workers.dev/?file_id=<FILE_ID>&name=<FILE.mp3>&play=1
 *   Health Check : https://YOUR-WORKER.workers.dev/?ping=1
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
  "Access-Control-Expose-Headers": "Content-Disposition, Content-Length, Content-Range, Accept-Ranges",
};

function textResponse(message, status = 200) {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

function sanitizeFilename(rawName) {
  let clean = String(rawName || "recording.mp3")
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
  if (!clean || clean === ".mp3") clean = "recording.mp3";
  if (!clean.toLowerCase().endsWith(".mp3")) clean += ".mp3";
  return clean.slice(0, 120);
}

export default {
  async fetch(request, env) {
    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return textResponse("Method not allowed", 405);
    }

    const url = new URL(request.url);

    // Quick health check
    if (url.searchParams.get("ping") === "1") {
      return textResponse(
        env.BOT_TOKEN
          ? "OK: Worker active and BOT_TOKEN configured."
          : "WARNING: Worker active, but BOT_TOKEN secret is missing.",
        env.BOT_TOKEN ? 200 : 500
      );
    }

    // Optional access key protection
    if (env.ACCESS_KEY) {
      const providedKey = url.searchParams.get("key") || "";
      if (providedKey !== env.ACCESS_KEY) {
        return textResponse("Forbidden: invalid or missing key", 403);
      }
    }

    const fileId = (url.searchParams.get("file_id") || "").trim();
    if (!fileId) {
      return textResponse("Missing file_id parameter", 400);
    }

    // Basic validation to reject malformed file_id strings
    if (!/^[A-Za-z0-9_-]{10,256}$/.test(fileId)) {
      return textResponse("Invalid file_id format", 400);
    }

    const botToken = env.BOT_TOKEN;
    if (!botToken) {
      return textResponse("Missing BOT_TOKEN secret in Cloudflare Worker settings", 500);
    }

    const isPlay = url.searchParams.get("play") === "1";
    const safeName = sanitizeFilename(url.searchParams.get("name"));

    try {
      // Step 1: Fetch fresh temporary file_path from Telegram Bot API
      const metaRes = await fetch(
        `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(fileId)}`,
        { cf: { cacheTtl: 0 } }
      );

      const meta = await metaRes.json().catch(() => null);

      if (!meta || !meta.ok || !meta.result || !meta.result.file_path) {
        const desc = (meta && meta.description) ? meta.description : "Unknown Telegram API error";
        if (desc.toLowerCase().includes("file is too big")) {
          return textResponse(
            "Telegram Bot API limit: 20 MB se badi file direct download nahi ho sakti. Ise Telegram app se save karein.",
            413
          );
        }
        return textResponse(`Telegram getFile failed: ${desc}`, 404);
      }

      // Step 2: Fetch MP3 bytes (keep token hidden server-side)
      const tgFileUrl = `https://api.telegram.org/file/bot${botToken}/${meta.result.file_path}`;
      const upstreamHeaders = {};
      const rangeHeader = request.headers.get("Range");
      if (rangeHeader) {
        upstreamHeaders["Range"] = rangeHeader;
      }

      const fileRes = await fetch(tgFileUrl, {
        method: request.method,
        headers: upstreamHeaders,
      });

      if (!fileRes.ok && fileRes.status !== 206) {
        return textResponse(`Failed to fetch audio from Telegram (HTTP ${fileRes.status})`, 502);
      }

      const upstreamType = (fileRes.headers.get("content-type") || "").toLowerCase();
      const contentType = upstreamType.startsWith("audio/") ? upstreamType : "audio/mpeg";

      const headers = new Headers({
        "Content-Type": contentType,
        "Content-Disposition": `${isPlay ? "inline" : "attachment"}; filename="${safeName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
        "Accept-Ranges": "bytes",
        ...CORS_HEADERS,
      });

      const contentLength = fileRes.headers.get("content-length");
      if (contentLength) headers.set("Content-Length", contentLength);

      const contentRange = fileRes.headers.get("content-range");
      if (contentRange) headers.set("Content-Range", contentRange);

      return new Response(request.method === "HEAD" ? null : fileRes.body, {
        status: fileRes.status,
        headers,
      });
    } catch (err) {
      return textResponse(`Worker error: ${err && err.message ? err.message : String(err)}`, 500);
    }
  },
};
