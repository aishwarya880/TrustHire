import { ensureDatabaseReady } from "./_lib/db.mjs";
import { authenticateRequest } from "./_lib/auth.mjs";
import { applyCors, sendJson, sendMessage, sendNoContent } from "./_lib/http.mjs";
import { routeAuth } from "./_routes/auth.mjs";
import { routeStudent } from "./_routes/student.mjs";
import { routeRecruiter } from "./_routes/recruiter.mjs";
import { routeAdmin } from "./_routes/admin.mjs";

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === "OPTIONS") {
    return sendNoContent(res);
  }

  try {
    await ensureDatabaseReady();

    const url = new URL(req.url, `https://${req.headers.host || "trusthire-gamma.vercel.app"}`);
    const rewrittenPath = url.searchParams.get("__path");
    const pathname =
      rewrittenPath !== null
        ? rewrittenPath.replace(/^\/+/, "").replace(/\/+$/, "")
        : url.pathname.replace(/^\/api\/?/, "").replace(/\/+$/, "");
    const segments = pathname ? pathname.split("/").filter(Boolean) : [];

    if (req.method === "GET" && segments.length === 1 && segments[0] === "health") {
      return sendJson(res, 200, {
        application: "TrustHire",
        status: "Running",
        message: "TrustHire backend is working successfully!"
      });
    }

    const [area, ...rest] = segments;

    if (area === "auth") {
      return await routeAuth(req, res, rest);
    }

    if (area === "student") {
      const auth = await authenticateRequest(req, ["Student"]);
      if (auth.status !== 200) return sendMessage(res, auth.status, auth.message);
      return await routeStudent(req, res, rest, auth.user);
    }

    if (area === "recruiter") {
      const auth = await authenticateRequest(req, ["Recruiter"]);
      if (auth.status !== 200) return sendMessage(res, auth.status, auth.message);
      return await routeRecruiter(req, res, rest, auth.user);
    }

    if (area === "admin") {
      const auth = await authenticateRequest(req, ["Admin"]);
      if (auth.status !== 200) return sendMessage(res, auth.status, auth.message);
      return await routeAdmin(req, res, rest, auth.user, url);
    }

    return sendMessage(res, 404, "The requested endpoint was not found.");
  } catch (error) {
    console.error("TrustHire API error:", error);
    return sendMessage(res, 500, "An internal server error occurred.");
  }
}
