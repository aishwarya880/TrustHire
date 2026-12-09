import { getPool } from "../_lib/db.mjs";
import { createAccessToken, hashPassword, verifyPassword } from "../_lib/auth.mjs";
import { isValidEmail, readJsonBody, sendJson, sendMessage, sendValidationError } from "../_lib/http.mjs";

function validateRegister(body) {
  const errors = {};
  const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = ["Full name must be between 2 and 100 characters."];
  }
  if (!isValidEmail(email)) {
    errors.email = ["Enter a valid email address."];
  }
  if (password.length < 12 || password.length > 128) {
    errors.password = ["Password must be between 12 and 128 characters."];
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    fullName,
    email: email.toLowerCase(),
    password
  };
}

async function handleRegister(req, res, role) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendMessage(res, 400, "Invalid JSON request body.");
  }

  const parsed = validateRegister(body);
  if (!parsed.valid) {
    return sendValidationError(res, parsed.errors);
  }

  const pool = getPool();
  const existing = await pool.query("SELECT 1 FROM users WHERE LOWER(email) = $1", [parsed.email]);
  if (existing.rowCount > 0) {
    return sendMessage(res, 409, "An account with this email already exists.");
  }

  try {
    const passwordHash = hashPassword(parsed.password);
    const { rows } = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING user_id, full_name, email, role, token_version`,
      [parsed.fullName, parsed.email, passwordHash, role]
    );
    const row = rows[0];
    return sendJson(res, 201, {
      userId: row.user_id,
      fullName: row.full_name,
      email: row.email,
      role: row.role,
      tokenVersion: row.token_version
    });
  } catch (error) {
    if (error?.code === "23505") {
      return sendMessage(res, 409, "An account with this email already exists.");
    }
    throw error;
  }
}

async function handleLogin(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendMessage(res, 400, "Invalid JSON request body.");
  }

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!isValidEmail(email) || !password || password.length > 128) {
    return sendValidationError(res, { credentials: ["Valid email and password are required."] });
  }

  const { rows } = await getPool().query(
    `SELECT user_id, full_name, email, password_hash, role, is_active, token_version
     FROM users
     WHERE LOWER(email) = $1`,
    [email]
  );
  const user = rows[0];

  if (
    !user ||
    !user.is_active ||
    !["Student", "Recruiter", "Admin"].includes(user.role) ||
    !verifyPassword(password, user.password_hash)
  ) {
    return sendMessage(res, 401, "Invalid email or password.");
  }

  return sendJson(
    res,
    200,
    createAccessToken({
      userId: user.user_id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      tokenVersion: user.token_version
    })
  );
}

export async function routeAuth(req, res, segments) {
  const path = segments.join("/");
  if (req.method === "POST" && path === "register/student") {
    return handleRegister(req, res, "Student");
  }
  if (req.method === "POST" && path === "register/recruiter") {
    return handleRegister(req, res, "Recruiter");
  }
  if (req.method === "POST" && path === "login") {
    return handleLogin(req, res);
  }
  return sendMessage(res, 404, "Auth route not found.");
}
