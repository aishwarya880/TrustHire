import crypto from "node:crypto";
import { getPool } from "./db.mjs";

const TOKEN_LIFETIME_MINUTES = 60;
const JWT_ISSUER = process.env.JWT_ISSUER || "TrustHire.API";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "TrustHire.Client";

function getJwtSecret() {
  const secret = (process.env.JWT_SIGNING_KEY || "").trim();
  if (Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SIGNING_KEY must be configured with at least 32 UTF-8 bytes.");
  }
  return secret;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${derived.toString("base64")}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string" || !storedHash.startsWith("scrypt$")) {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  try {
    const salt = Buffer.from(parts[1], "base64");
    const expected = Buffer.from(parts[2], "base64");
    const actual = crypto.scryptSync(password, salt, expected.length);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + "=".repeat(padding), "base64");
}

export function createAccessToken(user) {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + TOKEN_LIFETIME_MINUTES * 60;
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: String(user.userId),
      name: user.fullName,
      email: user.email,
      role: user.role,
      token_version: String(user.tokenVersion),
      iss: JWT_ISSUER,
      aud: JWT_AUDIENCE,
      nbf: nowSec,
      exp: expSec
    })
  );
  const data = `${header}.${payload}`;
  const sig = crypto
    .createHmac("sha256", getJwtSecret())
    .update(data)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return {
    accessToken: `${data}.${sig}`,
    expiresAtUtc: new Date(expSec * 1000).toISOString(),
    user
  };
}

export async function authenticateRequest(req, allowedRoles = []) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return { status: 401, message: "Authentication is required." };
  }
  const token = header.slice(7).trim();
  const segments = token.split(".");
  if (segments.length !== 3) {
    return { status: 401, message: "Invalid access token." };
  }

  let claims;
  try {
    const data = `${segments[0]}.${segments[1]}`;
    const expectedSig = crypto
      .createHmac("sha256", getJwtSecret())
      .update(data)
      .digest();
    const actualSig = base64UrlDecode(segments[2]);
    if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
      return { status: 401, message: "Invalid token signature." };
    }
    claims = JSON.parse(base64UrlDecode(segments[1]).toString("utf8"));
  } catch {
    return { status: 401, message: "Invalid access token." };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    claims.iss !== JWT_ISSUER ||
    claims.aud !== JWT_AUDIENCE ||
    typeof claims.exp !== "number" ||
    nowSec >= claims.exp + 30 ||
    (typeof claims.nbf === "number" && nowSec + 30 < claims.nbf)
  ) {
    return { status: 401, message: "The session has expired." };
  }

  const userId = Number(claims.sub);
  const tokenVersion = Number(claims.token_version ?? 0);
  if (!Number.isInteger(userId) || userId <= 0 || !Number.isInteger(tokenVersion) || tokenVersion < 0) {
    return { status: 401, message: "Invalid token identity." };
  }

  const { rows } = await getPool().query(
    "SELECT user_id, full_name, email, role, is_active, token_version FROM users WHERE user_id = $1",
    [userId]
  );
  const account = rows[0];
  if (
    !account ||
    !account.is_active ||
    account.token_version !== tokenVersion ||
    account.role !== claims.role
  ) {
    return { status: 401, message: "The user account or token is no longer active." };
  }

  if (allowedRoles.length && !allowedRoles.includes(account.role)) {
    return { status: 403, message: "You do not have permission to perform this action." };
  }

  return {
    status: 200,
    user: {
      userId: account.user_id,
      fullName: account.full_name,
      email: account.email,
      role: account.role,
      tokenVersion: account.token_version
    }
  };
}
