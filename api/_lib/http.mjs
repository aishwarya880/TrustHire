export function applyCors(req, res) {
  const origin = req.headers.origin;
  const configuredOrigin = (process.env.CORS_ALLOWED_ORIGIN || "https://trusthire-gamma.vercel.app").trim();
  const isAllowedPreview =
    typeof origin === "string" &&
    /^https:\/\/trusthire[a-z0-9-]*\.vercel\.app$/i.test(origin);

  if (origin === configuredOrigin || isAllowedPreview) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Expose-Headers", "X-Total-Count, X-Page, X-Page-Size");
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export function sendNoContent(res) {
  res.statusCode = 204;
  res.end();
}

export function sendMessage(res, status, message) {
  sendJson(res, status, { message });
}

export function sendValidationError(res, errors) {
  sendJson(res, 400, {
    title: "One or more validation errors occurred.",
    status: 400,
    errors
  });
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  if (!chunks.length) return {};
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export function isValidEmail(email) {
  return typeof email === "string" && email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function parsePositiveInt(raw) {
  if (!/^\d+$/.test(String(raw ?? ""))) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 1 ? value : null;
}

export function setPaginationHeaders(res, totalCount, page, pageSize) {
  res.setHeader("X-Total-Count", String(totalCount));
  res.setHeader("X-Page", String(page));
  res.setHeader("X-Page-Size", String(pageSize));
}
