import { getPool, toIso, toNullableNumber } from "../_lib/db.mjs";
import {
  parsePositiveInt,
  readJsonBody,
  sendJson,
  sendMessage,
  sendNoContent,
  sendValidationError
} from "../_lib/http.mjs";

function toStudentJob(row) {
  return {
    jobId: row.job_id,
    companyId: row.company_id ?? null,
    companyName: row.company_name ?? null,
    companyVerificationStatus: row.verification_status ?? null,
    jobTitle: row.job_title,
    description: row.description,
    domain: row.domain ?? null,
    technologies: row.technologies ?? null,
    skills: row.skills ?? null,
    location: row.location ?? null,
    experienceLevel: row.experience_level ?? null,
    recruiterEmail: row.recruiter_email ?? null,
    applicationUrl: row.application_url ?? null,
    salary: toNullableNumber(row.salary),
    hasRegistrationFee: Boolean(row.has_registration_fee),
    createdAt: toIso(row.created_at),
    jobStatus: row.job_status
  };
}

const JOB_SELECT = `
  SELECT j.job_id, j.company_id, c.company_name, c.verification_status,
         j.job_title, j.description, j.domain, j.technologies, j.skills,
         j.location, j.experience_level, j.recruiter_email, j.application_url,
         j.salary, j.has_registration_fee, j.created_at, j.job_status
  FROM job_listings j
  LEFT JOIN companies c ON c.company_id = j.company_id
`;

export async function routeStudent(req, res, segments, user) {
  const pool = getPool();
  const [resource, idRaw] = segments;

  if (resource === "profile" && segments.length === 1) {
    if (req.method === "GET") {
      const { rows } = await pool.query(
        "SELECT user_id, full_name, email, created_at FROM users WHERE user_id = $1 AND role = 'Student'",
        [user.userId]
      );
      if (!rows[0]) return sendMessage(res, 404, "Profile not found.");
      const u = rows[0];
      return sendJson(res, 200, {
        userId: u.user_id,
        fullName: u.full_name,
        email: u.email,
        createdAt: toIso(u.created_at)
      });
    }
    if (req.method === "PUT") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendMessage(res, 400, "Invalid JSON request body.");
      }
      const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
      if (fullName.length < 2 || fullName.length > 100) {
        return sendValidationError(res, { fullName: ["Full name must be between 2 and 100 characters."] });
      }
      const { rows } = await pool.query(
        `UPDATE users SET full_name = $1 WHERE user_id = $2 AND role = 'Student'
         RETURNING user_id, full_name, email, created_at`,
        [fullName, user.userId]
      );
      if (!rows[0]) return sendMessage(res, 404, "Profile not found.");
      const u = rows[0];
      return sendJson(res, 200, {
        userId: u.user_id,
        fullName: u.full_name,
        email: u.email,
        createdAt: toIso(u.created_at)
      });
    }
  }

  if (resource === "jobs") {
    if (req.method === "GET" && segments.length === 1) {
      const { rows } = await pool.query(
        `${JOB_SELECT} WHERE j.job_status = 'Approved' ORDER BY j.created_at DESC`
      );
      return sendJson(res, 200, rows.map(toStudentJob));
    }
    if (req.method === "GET" && segments.length === 2) {
      const jobId = parsePositiveInt(idRaw);
      if (!jobId) return sendMessage(res, 404, "Job not found.");
      const { rows } = await pool.query(
        `${JOB_SELECT} WHERE j.job_id = $1 AND j.job_status = 'Approved'`,
        [jobId]
      );
      if (!rows[0]) return sendMessage(res, 404, "Job not found.");
      return sendJson(res, 200, toStudentJob(rows[0]));
    }
  }

  if (resource === "bookmarks") {
    if (req.method === "GET" && segments.length === 1) {
      const { rows } = await pool.query(
        `SELECT b.saved_at, j.job_id, j.company_id, c.company_name, c.verification_status,
                j.job_title, j.description, j.domain, j.technologies, j.skills,
                j.location, j.experience_level, j.recruiter_email, j.application_url,
                j.salary, j.has_registration_fee, j.created_at, j.job_status
         FROM bookmarks b
         JOIN job_listings j ON j.job_id = b.job_id
         LEFT JOIN companies c ON c.company_id = j.company_id
         WHERE b.student_user_id = $1 AND j.job_status = 'Approved'
         ORDER BY b.saved_at DESC`,
        [user.userId]
      );
      return sendJson(
        res,
        200,
        rows.map((r) => ({ savedAt: toIso(r.saved_at), job: toStudentJob(r) }))
      );
    }

    if (segments.length === 2) {
      const jobId = parsePositiveInt(idRaw);
      if (!jobId) return sendMessage(res, 404, "Job not found.");

      if (req.method === "POST") {
        const { rows: jobRows } = await pool.query(
          `${JOB_SELECT} WHERE j.job_id = $1 AND j.job_status = 'Approved'`,
          [jobId]
        );
        if (!jobRows[0]) return sendMessage(res, 404, "Job not found.");

        const { rows: inserted } = await pool.query(
          `INSERT INTO bookmarks (student_user_id, job_id)
           VALUES ($1, $2)
           ON CONFLICT (student_user_id, job_id) DO UPDATE SET student_user_id = EXCLUDED.student_user_id
           RETURNING saved_at`,
          [user.userId, jobId]
        );
        return sendJson(res, 200, {
          savedAt: toIso(inserted[0].saved_at),
          job: toStudentJob(jobRows[0])
        });
      }

      if (req.method === "DELETE") {
        await pool.query(
          "DELETE FROM bookmarks WHERE student_user_id = $1 AND job_id = $2",
          [user.userId, jobId]
        );
        return sendNoContent(res);
      }
    }
  }

  if (resource === "applications") {
    if (req.method === "GET" && segments.length === 1) {
      const { rows } = await pool.query(
        `SELECT a.application_id, a.applied_at, a.status,
                j.job_id, j.company_id, c.company_name, c.verification_status,
                j.job_title, j.description, j.domain, j.technologies, j.skills,
                j.location, j.experience_level, j.recruiter_email, j.application_url,
                j.salary, j.has_registration_fee, j.created_at, j.job_status
         FROM applications a
         JOIN job_listings j ON j.job_id = a.job_id
         LEFT JOIN companies c ON c.company_id = j.company_id
         WHERE a.student_user_id = $1
         ORDER BY a.applied_at DESC`,
        [user.userId]
      );
      return sendJson(
        res,
        200,
        rows.map((r) => ({
          applicationId: r.application_id,
          appliedAt: toIso(r.applied_at),
          status: r.status,
          job: toStudentJob(r)
        }))
      );
    }

    if (req.method === "POST" && segments.length === 2) {
      const jobId = parsePositiveInt(idRaw);
      if (!jobId) return sendMessage(res, 404, "Job not found.");

      const { rows: jobRows } = await pool.query(
        `${JOB_SELECT} WHERE j.job_id = $1 AND j.job_status = 'Approved'`,
        [jobId]
      );
      if (!jobRows[0]) return sendMessage(res, 404, "Job not found.");

      const { rows: existing } = await pool.query(
        "SELECT application_id, applied_at, status FROM applications WHERE student_user_id = $1 AND job_id = $2",
        [user.userId, jobId]
      );
      if (existing[0]) {
        return sendJson(res, 409, {
          message: "You have already applied for this job.",
          application: {
            applicationId: existing[0].application_id,
            appliedAt: toIso(existing[0].applied_at),
            status: existing[0].status,
            job: toStudentJob(jobRows[0])
          }
        });
      }

      try {
        const { rows: inserted } = await pool.query(
          `INSERT INTO applications (student_user_id, job_id)
           VALUES ($1, $2)
           RETURNING application_id, applied_at, status`,
          [user.userId, jobId]
        );
        return sendJson(res, 201, {
          applicationId: inserted[0].application_id,
          appliedAt: toIso(inserted[0].applied_at),
          status: inserted[0].status,
          job: toStudentJob(jobRows[0])
        });
      } catch (error) {
        if (error?.code === "23505") {
          const { rows: conflictRow } = await pool.query(
            "SELECT application_id, applied_at, status FROM applications WHERE student_user_id = $1 AND job_id = $2",
            [user.userId, jobId]
          );
          if (conflictRow[0]) {
            return sendJson(res, 409, {
              message: "You have already applied for this job.",
              application: {
                applicationId: conflictRow[0].application_id,
                appliedAt: toIso(conflictRow[0].applied_at),
                status: conflictRow[0].status,
                job: toStudentJob(jobRows[0])
              }
            });
          }
        }
        throw error;
      }
    }
  }

  return sendMessage(res, 404, "Student route not found.");
}
