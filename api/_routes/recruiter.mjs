import { getPool, toIso, toNullableNumber } from "../_lib/db.mjs";
import {
  isValidEmail,
  isValidHttpUrl,
  parsePositiveInt,
  readJsonBody,
  sendJson,
  sendMessage,
  sendNoContent,
  sendValidationError
} from "../_lib/http.mjs";

function toCompany(row) {
  return {
    companyId: row.company_id,
    companyName: row.company_name,
    officialDomain: row.official_domain ?? null,
    websiteUrl: row.website_url ?? null,
    verificationStatus: row.verification_status
  };
}

function toRecruiterJob(row) {
  return {
    jobId: row.job_id,
    companyId: row.company_id,
    companyName: row.company_name ?? "",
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

function toApplicant(row) {
  return {
    applicationId: row.application_id,
    jobId: row.job_id,
    jobTitle: row.job_title,
    studentFullName: row.student_full_name,
    studentEmail: row.student_email,
    appliedAt: toIso(row.applied_at),
    status: row.status
  };
}

function validateCompanyPayload(body) {
  const errors = {};
  const companyName = typeof body?.companyName === "string" ? body.companyName.trim() : "";
  const officialDomain =
    typeof body?.officialDomain === "string" && body.officialDomain.trim()
      ? body.officialDomain.trim()
      : null;
  const websiteUrl =
    typeof body?.websiteUrl === "string" && body.websiteUrl.trim() ? body.websiteUrl.trim() : null;

  if (companyName.length < 2 || companyName.length > 150) {
    errors.companyName = ["Company name must be between 2 and 150 characters."];
  }
  if (officialDomain && officialDomain.length > 255) {
    errors.officialDomain = ["Official domain must be at most 255 characters."];
  }
  if (websiteUrl && (websiteUrl.length > 500 || !isValidHttpUrl(websiteUrl))) {
    errors.websiteUrl = ["Enter a valid HTTP or HTTPS website URL (max 500 characters)."];
  }

  return { valid: Object.keys(errors).length === 0, errors, companyName, officialDomain, websiteUrl };
}

function cleanOptionalText(value, maxLength) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : null;
}

function validateJobPayload(body, fallbackEmail) {
  const errors = {};
  const companyId = Number(body?.companyId);
  const jobTitle = typeof body?.jobTitle === "string" ? body.jobTitle.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const domain = cleanOptionalText(body?.domain, 100);
  const technologies = cleanOptionalText(body?.technologies, 300);
  const skills = cleanOptionalText(body?.skills, 400);
  const location = cleanOptionalText(body?.location, 150);
  const experienceLevel = cleanOptionalText(body?.experienceLevel, 120);
  const rawEmail = typeof body?.recruiterEmail === "string" ? body.recruiterEmail.trim() : "";
  const recruiterEmail = rawEmail || fallbackEmail;
  const applicationUrl =
    typeof body?.applicationUrl === "string" && body.applicationUrl.trim()
      ? body.applicationUrl.trim()
      : null;
  const rawSalary = body?.salary === "" || body?.salary === undefined ? null : body.salary;
  const salary = rawSalary === null ? null : Number(rawSalary);
  const hasRegistrationFee = Boolean(body?.hasRegistrationFee);

  if (!Number.isInteger(companyId) || companyId < 1) {
    errors.companyId = ["Select a valid company."];
  }
  if (jobTitle.length < 2 || jobTitle.length > 150) {
    errors.jobTitle = ["Job title must be between 2 and 150 characters."];
  }
  if (!description) {
    errors.description = ["Job description is required."];
  }
  if (rawEmail && !isValidEmail(rawEmail)) {
    errors.recruiterEmail = ["Enter a valid recruiter email address."];
  }
  if (applicationUrl && (applicationUrl.length > 2048 || !isValidHttpUrl(applicationUrl))) {
    errors.applicationUrl = ["Enter a valid HTTP or HTTPS application URL."];
  }
  if (salary !== null && (!Number.isFinite(salary) || salary < 0 || salary > 9999999999.99)) {
    errors.salary = ["Salary must be a valid non-negative amount."];
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    companyId,
    jobTitle,
    description,
    domain,
    technologies,
    skills,
    location,
    experienceLevel,
    recruiterEmail,
    applicationUrl,
    salary,
    hasRegistrationFee
  };
}

const SUPPORTED_APP_STATUSES = new Set([
  "Submitted",
  "Reviewing",
  "Shortlisted",
  "Accepted",
  "Rejected"
]);

function canTransitionApplicationStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  if (currentStatus === "Submitted") return nextStatus === "Reviewing" || nextStatus === "Rejected";
  if (currentStatus === "Reviewing") return nextStatus === "Shortlisted" || nextStatus === "Rejected";
  if (currentStatus === "Shortlisted") return nextStatus === "Accepted" || nextStatus === "Rejected";
  return false;
}

export async function routeRecruiter(req, res, segments, user) {
  const pool = getPool();
  const [resource, idRaw, sub] = segments;

  if (resource === "profile" && segments.length === 1) {
    if (req.method === "GET") {
      const { rows } = await pool.query(
        "SELECT user_id, full_name, email, created_at FROM users WHERE user_id = $1 AND role = 'Recruiter'",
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
        `UPDATE users SET full_name = $1 WHERE user_id = $2 AND role = 'Recruiter'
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

  if (resource === "companies") {
    if (segments.length === 1) {
      if (req.method === "GET") {
        const { rows } = await pool.query(
          "SELECT * FROM companies WHERE owner_user_id = $1 ORDER BY company_name, company_id",
          [user.userId]
        );
        return sendJson(res, 200, rows.map(toCompany));
      }
      if (req.method === "POST") {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendMessage(res, 400, "Invalid JSON request body.");
        }
        const parsed = validateCompanyPayload(body);
        if (!parsed.valid) return sendValidationError(res, parsed.errors);

        const { rows } = await pool.query(
          `INSERT INTO companies (company_name, official_domain, website_url, owner_user_id, verification_status)
           VALUES ($1, $2, $3, $4, 'Pending')
           RETURNING *`,
          [parsed.companyName, parsed.officialDomain, parsed.websiteUrl, user.userId]
        );
        return sendJson(res, 201, toCompany(rows[0]));
      }
    }

    const companyId = parsePositiveInt(idRaw);
    if (!companyId) return sendMessage(res, 404, "Company not found.");

    if (segments.length === 2) {
      if (req.method === "GET") {
        const { rows } = await pool.query(
          "SELECT * FROM companies WHERE company_id = $1 AND owner_user_id = $2",
          [companyId, user.userId]
        );
        if (!rows[0]) return sendMessage(res, 404, "Company not found.");
        return sendJson(res, 200, toCompany(rows[0]));
      }
      if (req.method === "PUT") {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendMessage(res, 400, "Invalid JSON request body.");
        }
        const parsed = validateCompanyPayload(body);
        if (!parsed.valid) return sendValidationError(res, parsed.errors);

        const { rows: existing } = await pool.query(
          "SELECT * FROM companies WHERE company_id = $1 AND owner_user_id = $2",
          [companyId, user.userId]
        );
        if (!existing[0]) return sendMessage(res, 404, "Company not found.");
        const current = existing[0];
        const changed =
          current.company_name !== parsed.companyName ||
          (current.official_domain ?? null) !== parsed.officialDomain ||
          (current.website_url ?? null) !== parsed.websiteUrl;

        if (!changed) return sendJson(res, 200, toCompany(current));

        const nextStatus = current.verification_status === "Verified" ? "Pending" : current.verification_status;
        const { rows: updated } = await pool.query(
          `UPDATE companies
           SET company_name = $1, official_domain = $2, website_url = $3, verification_status = $4
           WHERE company_id = $5 AND owner_user_id = $6
           RETURNING *`,
          [parsed.companyName, parsed.officialDomain, parsed.websiteUrl, nextStatus, companyId, user.userId]
        );
        return sendJson(res, 200, toCompany(updated[0]));
      }
    }

    if (segments.length === 3 && sub === "verification") {
      const { rows: existing } = await pool.query(
        "SELECT company_id, company_name, verification_status FROM companies WHERE company_id = $1 AND owner_user_id = $2",
        [companyId, user.userId]
      );
      if (!existing[0]) return sendMessage(res, 404, "Company not found.");
      const c = existing[0];

      if (req.method === "GET") {
        return sendJson(res, 200, {
          companyId: c.company_id,
          companyName: c.company_name,
          verificationStatus: c.verification_status
        });
      }
      if (req.method === "POST") {
        if (c.verification_status === "Verified") {
          return sendMessage(res, 409, "This company is already verified.");
        }
        if (c.verification_status !== "Pending") {
          await pool.query("UPDATE companies SET verification_status = 'Pending' WHERE company_id = $1", [companyId]);
          c.verification_status = "Pending";
        }
        return sendJson(res, 200, {
          companyId: c.company_id,
          companyName: c.company_name,
          verificationStatus: c.verification_status
        });
      }
    }
  }

  if (resource === "jobs") {
    if (segments.length === 1) {
      if (req.method === "GET") {
        const { rows } = await pool.query(
          `SELECT j.*, c.company_name
           FROM job_listings j
           LEFT JOIN companies c ON c.company_id = j.company_id
           WHERE j.recruiter_user_id = $1
           ORDER BY j.created_at DESC`,
          [user.userId]
        );
        return sendJson(res, 200, rows.map(toRecruiterJob));
      }
      if (req.method === "POST") {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendMessage(res, 400, "Invalid JSON request body.");
        }
        const parsed = validateJobPayload(body, user.email);
        if (!parsed.valid) return sendValidationError(res, parsed.errors);

        const { rows: companyRows } = await pool.query(
          "SELECT company_id, company_name FROM companies WHERE company_id = $1 AND owner_user_id = $2",
          [parsed.companyId, user.userId]
        );
        if (!companyRows[0]) {
          return sendMessage(res, 404, "The company was not found or is not owned by this recruiter.");
        }

        const { rows } = await pool.query(
          `INSERT INTO job_listings (
             user_id, recruiter_user_id, company_id, job_title, description,
             domain, technologies, skills, location, experience_level,
             recruiter_email, application_url, salary, has_registration_fee, job_status
           )
           VALUES (NULL, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'Pending')
           RETURNING *`,
          [
            user.userId,
            parsed.companyId,
            parsed.jobTitle,
            parsed.description,
            parsed.domain,
            parsed.technologies,
            parsed.skills,
            parsed.location,
            parsed.experienceLevel,
            parsed.recruiterEmail,
            parsed.applicationUrl,
            parsed.salary,
            parsed.hasRegistrationFee
          ]
        );
        return sendJson(res, 201, toRecruiterJob({ ...rows[0], company_name: companyRows[0].company_name }));
      }
    }

    const jobId = parsePositiveInt(idRaw);
    if (!jobId) return sendMessage(res, 404, "Job not found.");

    if (segments.length === 2) {
      if (req.method === "GET") {
        const { rows } = await pool.query(
          `SELECT j.*, c.company_name
           FROM job_listings j
           LEFT JOIN companies c ON c.company_id = j.company_id
           WHERE j.job_id = $1 AND j.recruiter_user_id = $2`,
          [jobId, user.userId]
        );
        if (!rows[0]) return sendMessage(res, 404, "Job not found.");
        return sendJson(res, 200, toRecruiterJob(rows[0]));
      }
      if (req.method === "PUT") {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendMessage(res, 400, "Invalid JSON request body.");
        }
        const parsed = validateJobPayload(body, user.email);
        if (!parsed.valid) return sendValidationError(res, parsed.errors);

        const { rows: existing } = await pool.query(
          `SELECT j.*, c.company_name
           FROM job_listings j
           LEFT JOIN companies c ON c.company_id = j.company_id
           WHERE j.job_id = $1 AND j.recruiter_user_id = $2`,
          [jobId, user.userId]
        );
        if (!existing[0]) {
          return sendMessage(res, 404, "The job was not found or its company is not owned by this recruiter.");
        }

        const { rows: companyRows } = await pool.query(
          "SELECT company_id, company_name FROM companies WHERE company_id = $1 AND owner_user_id = $2",
          [parsed.companyId, user.userId]
        );
        if (!companyRows[0]) {
          return sendMessage(res, 404, "The job was not found or its company is not owned by this recruiter.");
        }

        const current = existing[0];
        const changed =
          current.company_id !== parsed.companyId ||
          current.job_title !== parsed.jobTitle ||
          current.description !== parsed.description ||
          (current.domain ?? null) !== parsed.domain ||
          (current.technologies ?? null) !== parsed.technologies ||
          (current.skills ?? null) !== parsed.skills ||
          (current.location ?? null) !== parsed.location ||
          (current.experience_level ?? null) !== parsed.experienceLevel ||
          (current.recruiter_email ?? null) !== parsed.recruiterEmail ||
          (current.application_url ?? null) !== parsed.applicationUrl ||
          toNullableNumber(current.salary) !== parsed.salary ||
          Boolean(current.has_registration_fee) !== parsed.hasRegistrationFee;

        if (!changed) return sendJson(res, 200, toRecruiterJob(current));

        const { rows: updated } = await pool.query(
          `UPDATE job_listings
           SET company_id = $1, job_title = $2, description = $3, domain = $4,
               technologies = $5, skills = $6, location = $7, experience_level = $8,
               recruiter_email = $9, application_url = $10, salary = $11,
               has_registration_fee = $12, job_status = 'Pending'
           WHERE job_id = $13 AND recruiter_user_id = $14
           RETURNING *`,
          [
            parsed.companyId,
            parsed.jobTitle,
            parsed.description,
            parsed.domain,
            parsed.technologies,
            parsed.skills,
            parsed.location,
            parsed.experienceLevel,
            parsed.recruiterEmail,
            parsed.applicationUrl,
            parsed.salary,
            parsed.hasRegistrationFee,
            jobId,
            user.userId
          ]
        );
        return sendJson(res, 200, toRecruiterJob({ ...updated[0], company_name: companyRows[0].company_name }));
      }
      if (req.method === "DELETE") {
        const { rows } = await pool.query(
          "SELECT job_id, job_status FROM job_listings WHERE job_id = $1 AND recruiter_user_id = $2",
          [jobId, user.userId]
        );
        if (!rows[0]) return sendMessage(res, 404, "Job not found.");
        if (rows[0].job_status !== "Withdrawn") {
          await pool.query("UPDATE job_listings SET job_status = 'Withdrawn' WHERE job_id = $1", [jobId]);
        }
        return sendNoContent(res);
      }
    }

    if (segments.length === 3 && sub === "applications" && req.method === "GET") {
      const { rows: owns } = await pool.query(
        "SELECT 1 FROM job_listings WHERE job_id = $1 AND recruiter_user_id = $2",
        [jobId, user.userId]
      );
      if (!owns[0]) return sendMessage(res, 404, "Job not found.");

      const { rows } = await pool.query(
        `SELECT a.application_id, a.job_id, j.job_title, u.full_name AS student_full_name,
                u.email AS student_email, a.applied_at, a.status
         FROM applications a
         JOIN job_listings j ON j.job_id = a.job_id
         JOIN users u ON u.user_id = a.student_user_id
         WHERE j.job_id = $1 AND j.recruiter_user_id = $2 AND u.role = 'Student'
         ORDER BY a.applied_at ASC`,
        [jobId, user.userId]
      );
      return sendJson(res, 200, rows.map(toApplicant));
    }
  }

  if (resource === "applications") {
    const applicationId = parsePositiveInt(idRaw);
    if (!applicationId) return sendMessage(res, 404, "Application not found.");

    if (segments.length === 2 && req.method === "GET") {
      const { rows } = await pool.query(
        `SELECT a.application_id, a.job_id, j.job_title, u.full_name AS student_full_name,
                u.email AS student_email, a.applied_at, a.status
         FROM applications a
         JOIN job_listings j ON j.job_id = a.job_id
         JOIN users u ON u.user_id = a.student_user_id
         WHERE a.application_id = $1 AND j.recruiter_user_id = $2 AND u.role = 'Student'`,
        [applicationId, user.userId]
      );
      if (!rows[0]) return sendMessage(res, 404, "Application not found.");
      return sendJson(res, 200, toApplicant(rows[0]));
    }

    if (segments.length === 3 && sub === "status" && req.method === "PUT") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendMessage(res, 400, "Invalid JSON request body.");
      }
      const requestedStatus = typeof body?.status === "string" ? body.status.trim() : "";

      const { rows: existing } = await pool.query(
        `SELECT a.application_id, a.status
         FROM applications a
         JOIN job_listings j ON j.job_id = a.job_id
         WHERE a.application_id = $1 AND j.recruiter_user_id = $2`,
        [applicationId, user.userId]
      );
      if (!existing[0]) return sendMessage(res, 404, "Application not found.");

      if (!SUPPORTED_APP_STATUSES.has(requestedStatus)) {
        return sendMessage(res, 400, "The requested application status is not supported.");
      }
      if (!canTransitionApplicationStatus(existing[0].status, requestedStatus)) {
        return sendMessage(res, 409, "The application status transition is not allowed.");
      }

      if (existing[0].status !== requestedStatus) {
        await pool.query("UPDATE applications SET status = $1 WHERE application_id = $2", [
          requestedStatus,
          applicationId
        ]);
      }

      const { rows: updated } = await pool.query(
        `SELECT a.application_id, a.job_id, j.job_title, u.full_name AS student_full_name,
                u.email AS student_email, a.applied_at, a.status
         FROM applications a
         JOIN job_listings j ON j.job_id = a.job_id
         JOIN users u ON u.user_id = a.student_user_id
         WHERE a.application_id = $1 AND j.recruiter_user_id = $2 AND u.role = 'Student'`,
        [applicationId, user.userId]
      );
      return sendJson(res, 200, toApplicant(updated[0]));
    }
  }

  return sendMessage(res, 404, "Recruiter route not found.");
}
