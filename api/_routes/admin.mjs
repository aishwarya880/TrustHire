import { getPool, toIso, toNullableNumber } from "../_lib/db.mjs";
import { parsePositiveInt, sendJson, sendMessage, setPaginationHeaders } from "../_lib/http.mjs";

function parsePaging(url) {
  const pageRaw = Number(url.searchParams.get("page") || 1);
  const sizeRaw = Number(url.searchParams.get("pageSize") || 20);
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 && pageRaw <= 1000000 ? pageRaw : 1;
  const pageSize = Number.isInteger(sizeRaw) && sizeRaw >= 1 && sizeRaw <= 100 ? sizeRaw : 20;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

function normalizeJobStatus(status) {
  if (status === null || status === undefined || status === "") return { ok: true, value: null };
  const map = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected", WITHDRAWN: "Withdrawn" };
  const normalized = map[String(status).trim().toUpperCase()];
  return normalized ? { ok: true, value: normalized } : { ok: false, value: null };
}

function normalizeCompanyStatus(status) {
  if (status === null || status === undefined || status === "") return { ok: true, value: null };
  const map = { PENDING: "Pending", VERIFIED: "Verified", REJECTED: "Rejected" };
  const normalized = map[String(status).trim().toUpperCase()];
  return normalized ? { ok: true, value: normalized } : { ok: false, value: null };
}

function toAdminUser(row) {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    isActive: Boolean(row.is_active),
    createdAt: toIso(row.created_at)
  };
}

function toAdminCompany(row) {
  return {
    companyId: row.company_id,
    companyName: row.company_name,
    officialDomain: row.official_domain ?? null,
    websiteUrl: row.website_url ?? null,
    verificationStatus: row.verification_status
  };
}

function toAdminJob(row) {
  const salary = toNullableNumber(row.salary);
  const hasRegistrationFee = Boolean(row.has_registration_fee);
  const suspiciousReasons = [];
  if (hasRegistrationFee) suspiciousReasons.push("RegistrationFee");
  if (salary !== null && salary > 100000) suspiciousReasons.push("HighSalary");
  if (row.company_id !== null && row.company_verification_status && row.company_verification_status !== "Verified") {
    suspiciousReasons.push("CompanyNotVerified");
  }

  return {
    jobId: row.job_id,
    userId: row.user_id ?? null,
    companyId: row.company_id ?? null,
    jobTitle: row.job_title,
    description: row.description,
    domain: row.domain ?? null,
    technologies: row.technologies ?? null,
    skills: row.skills ?? null,
    location: row.location ?? null,
    experienceLevel: row.experience_level ?? null,
    recruiterEmail: row.recruiter_email ?? null,
    applicationUrl: row.application_url ?? null,
    company:
      row.company_id === null
        ? null
        : {
            companyId: row.company_id,
            companyName: row.company_name,
            officialDomain: row.official_domain ?? null,
            websiteUrl: row.website_url ?? null,
            ownerUserId: row.owner_user_id ?? null,
            verificationStatus: row.company_verification_status
          },
    salary,
    hasRegistrationFee,
    hasRegistrationFeeWarning: hasRegistrationFee,
    isSuspicious: suspiciousReasons.length > 0,
    suspiciousReasons,
    createdAt: toIso(row.created_at),
    jobStatus: row.job_status
  };
}

const SUSPICIOUS_SQL = `(j.has_registration_fee = TRUE OR j.salary > 100000 OR (c.company_id IS NOT NULL AND c.verification_status <> 'Verified'))`;

async function queryJobPage(pool, url, suspiciousOnly) {
  const statusCheck = normalizeJobStatus(url.searchParams.get("status"));
  if (!statusCheck.ok) {
    return { error: "Status must be Pending, Approved, Rejected, or Withdrawn." };
  }
  const { page, pageSize, offset } = parsePaging(url);
  const search = (url.searchParams.get("search") || "").trim();

  const clauses = [];
  const params = [];
  if (statusCheck.value) {
    params.push(statusCheck.value);
    clauses.push(`j.job_status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    const p = `$${params.length}`;
    clauses.push(`(j.job_title ILIKE ${p} OR j.description ILIKE ${p} OR COALESCE(j.domain, '') ILIKE ${p} OR COALESCE(j.technologies, '') ILIKE ${p} OR COALESCE(j.skills, '') ILIKE ${p} OR COALESCE(j.location, '') ILIKE ${p} OR COALESCE(j.experience_level, '') ILIKE ${p} OR COALESCE(j.recruiter_email, '') ILIKE ${p} OR COALESCE(c.company_name, '') ILIKE ${p})`);
  }
  if (suspiciousOnly) {
    clauses.push(SUSPICIOUS_SQL);
  }
  const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM job_listings j LEFT JOIN companies c ON c.company_id = j.company_id ${whereSql}`,
    params
  );
  const totalCount = countRes.rows[0].cnt;

  const listParams = [...params, pageSize, offset];
  const { rows } = await pool.query(
    `SELECT j.*, c.company_name, c.official_domain, c.website_url, c.owner_user_id,
            c.verification_status AS company_verification_status
     FROM job_listings j
     LEFT JOIN companies c ON c.company_id = j.company_id
     ${whereSql}
     ORDER BY j.job_id ASC
     LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
    listParams
  );

  return { totalCount, page, pageSize, items: rows.map(toAdminJob) };
}

export async function routeAdmin(req, res, segments, adminUser, url) {
  const pool = getPool();
  const [resource, idRaw, action] = segments;

  if (resource === "dashboard" && segments.length === 1 && req.method === "GET") {
    const [jobsCnt, compCnt, verCnt, pendCnt, suspCnt] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS cnt FROM job_listings"),
      pool.query("SELECT COUNT(*)::int AS cnt FROM companies"),
      pool.query("SELECT COUNT(*)::int AS cnt FROM companies WHERE verification_status = 'Verified'"),
      pool.query("SELECT COUNT(*)::int AS cnt FROM companies WHERE verification_status = 'Pending'"),
      pool.query(`SELECT COUNT(*)::int AS cnt FROM job_listings j LEFT JOIN companies c ON c.company_id = j.company_id WHERE ${SUSPICIOUS_SQL}`)
    ]);
    return sendJson(res, 200, {
      totalJobs: jobsCnt.rows[0].cnt,
      totalCompanies: compCnt.rows[0].cnt,
      verifiedCompanies: verCnt.rows[0].cnt,
      pendingCompanies: pendCnt.rows[0].cnt,
      suspiciousJobs: suspCnt.rows[0].cnt
    });
  }

  if (resource === "users") {
    if (segments.length === 1 && req.method === "GET") {
      const { page, pageSize, offset } = parsePaging(url);
      const role = (url.searchParams.get("role") || "").trim();
      const search = (url.searchParams.get("search") || "").trim();
      const clauses = [];
      const params = [];
      if (role) {
        params.push(role);
        clauses.push(`role = $${params.length}`);
      }
      if (search) {
        params.push(`%${search}%`);
        const p = `$${params.length}`;
        clauses.push(`(full_name ILIKE ${p} OR email ILIKE ${p})`);
      }
      const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM users ${whereSql}`, params);
      const { rows } = await pool.query(
        `SELECT * FROM users ${whereSql} ORDER BY user_id ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, pageSize, offset]
      );
      setPaginationHeaders(res, countRes.rows[0].cnt, page, pageSize);
      return sendJson(res, 200, rows.map(toAdminUser));
    }

    const userId = parsePositiveInt(idRaw);
    if (!userId) return sendMessage(res, 404, "User not found.");

    if (segments.length === 2 && req.method === "GET") {
      const { rows } = await pool.query("SELECT * FROM users WHERE user_id = $1", [userId]);
      if (!rows[0]) return sendMessage(res, 404, "User not found.");
      return sendJson(res, 200, toAdminUser(rows[0]));
    }

    if (segments.length === 3 && req.method === "PUT" && (action === "suspend" || action === "activate")) {
      const targetActive = action === "activate";
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query("SELECT * FROM users WHERE user_id = $1 FOR UPDATE", [userId]);
        const target = rows[0];
        if (!target) {
          await client.query("ROLLBACK");
          return sendMessage(res, 404, "User not found.");
        }
        if (target.is_active === targetActive) {
          await client.query("COMMIT");
          return sendJson(res, 200, toAdminUser(target));
        }
        if (!targetActive && target.role === "Admin") {
          const { rows: adminCnt } = await client.query(
            "SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'Admin' AND is_active = TRUE"
          );
          if (adminCnt[0].cnt <= 1) {
            await client.query("ROLLBACK");
            return sendMessage(res, 409, "The last active administrator cannot be suspended.");
          }
        }
        if (!targetActive && userId === adminUser.userId) {
          await client.query("ROLLBACK");
          return sendMessage(res, 409, "Administrators cannot suspend their own account.");
        }
        const { rows: updated } = await client.query(
          "UPDATE users SET is_active = $1, token_version = token_version + 1 WHERE user_id = $2 RETURNING *",
          [targetActive, userId]
        );
        await client.query("COMMIT");
        return sendJson(res, 200, toAdminUser(updated[0]));
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    }
  }

  if (resource === "jobs") {
    if (segments.length === 1 && req.method === "GET") {
      const result = await queryJobPage(pool, url, false);
      if (result.error) return sendMessage(res, 400, result.error);
      setPaginationHeaders(res, result.totalCount, result.page, result.pageSize);
      return sendJson(res, 200, result.items);
    }
    if (segments.length === 2 && idRaw === "suspicious" && req.method === "GET") {
      const result = await queryJobPage(pool, url, true);
      if (result.error) return sendMessage(res, 400, result.error);
      setPaginationHeaders(res, result.totalCount, result.page, result.pageSize);
      return sendJson(res, 200, result.items);
    }

    const jobId = parsePositiveInt(idRaw);
    if (!jobId) return sendMessage(res, 404, "Job not found.");

    if (segments.length === 2 && req.method === "GET") {
      const { rows } = await pool.query(
        `SELECT j.*, c.company_name, c.official_domain, c.website_url, c.owner_user_id,
                c.verification_status AS company_verification_status
         FROM job_listings j
         LEFT JOIN companies c ON c.company_id = j.company_id
         WHERE j.job_id = $1`,
        [jobId]
      );
      if (!rows[0]) return sendMessage(res, 404, "Job not found.");
      return sendJson(res, 200, toAdminJob(rows[0]));
    }

    if (segments.length === 3 && req.method === "PUT" && (action === "approve" || action === "reject")) {
      const { rows } = await pool.query("SELECT job_id, job_status FROM job_listings WHERE job_id = $1", [jobId]);
      if (!rows[0]) return sendMessage(res, 404, "Job not found.");
      const current = rows[0].job_status;
      const target = action === "approve" ? "Approved" : "Rejected";
      const allowed =
        action === "approve"
          ? current === "Pending" || current === "Approved"
          : current === "Pending" || current === "Approved" || current === "Rejected";

      if (!allowed) return sendMessage(res, 409, "The job status transition is not allowed.");
      if (current !== target) {
        await pool.query("UPDATE job_listings SET job_status = $1 WHERE job_id = $2", [target, jobId]);
      }
      return sendJson(res, 200, {
        message: action === "approve" ? "Job approved successfully." : "Job rejected successfully."
      });
    }
  }

  if (resource === "companies") {
    if (segments.length === 1 && req.method === "GET") {
      const statusCheck = normalizeCompanyStatus(url.searchParams.get("status"));
      if (!statusCheck.ok) return sendMessage(res, 400, "Status must be Pending, Verified, or Rejected.");
      const { rows } = statusCheck.value
        ? await pool.query(
            "SELECT * FROM companies WHERE verification_status = $1 ORDER BY company_name, company_id",
            [statusCheck.value]
          )
        : await pool.query("SELECT * FROM companies ORDER BY company_name, company_id");
      return sendJson(res, 200, rows.map(toAdminCompany));
    }

    const companyId = parsePositiveInt(idRaw);
    if (!companyId) return sendMessage(res, 404, "Company not found.");

    if (segments.length === 2 && req.method === "GET") {
      const { rows } = await pool.query("SELECT * FROM companies WHERE company_id = $1", [companyId]);
      if (!rows[0]) return sendMessage(res, 404, "Company not found.");
      return sendJson(res, 200, toAdminCompany(rows[0]));
    }

    if (segments.length === 3 && req.method === "PUT" && (action === "verify" || action === "reject")) {
      const { rows } = await pool.query("SELECT * FROM companies WHERE company_id = $1", [companyId]);
      if (!rows[0]) return sendMessage(res, 404, "Company not found.");
      if (rows[0].verification_status !== "Pending") {
        return sendMessage(
          res,
          409,
          action === "verify" ? "Only pending companies can be verified." : "Only pending companies can be rejected."
        );
      }
      const nextStatus = action === "verify" ? "Verified" : "Rejected";
      const { rows: updated } = await pool.query(
        "UPDATE companies SET verification_status = $1 WHERE company_id = $2 RETURNING *",
        [nextStatus, companyId]
      );
      if (action === "verify") {
        return sendJson(res, 200, {
          companyId: updated[0].company_id,
          companyName: updated[0].company_name,
          verificationStatus: updated[0].verification_status
        });
      }
      return sendJson(res, 200, {
        message: "Company rejected successfully",
        companyId: updated[0].company_id,
        companyName: updated[0].company_name,
        verificationStatus: updated[0].verification_status
      });
    }
  }

  if (resource === "reports") {
    if (segments.length === 1 && req.method === "GET") {
      const { page, pageSize, offset } = parsePaging(url);
      const clauses = [];
      const params = [];
      const jobId = parsePositiveInt(url.searchParams.get("jobId"));
      if (jobId) {
        params.push(jobId);
        clauses.push(`job_id = $${params.length}`);
      }
      const status = (url.searchParams.get("status") || "").trim();
      if (status) {
        params.push(status);
        clauses.push(`status = $${params.length}`);
      }
      const search = (url.searchParams.get("search") || "").trim();
      if (search) {
        params.push(`%${search}%`);
        const p = `$${params.length}`;
        clauses.push(`(reason ILIKE ${p} OR COALESCE(description, '') ILIKE ${p} OR COALESCE(company_name, '') ILIKE ${p} OR COALESCE(recruiter_email, '') ILIKE ${p} OR COALESCE(job_title, '') ILIKE ${p})`);
      }
      const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM reports ${whereSql}`, params);
      const { rows } = await pool.query(
        `SELECT * FROM reports ${whereSql} ORDER BY created_at DESC, report_id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, pageSize, offset]
      );
      setPaginationHeaders(res, countRes.rows[0].cnt, page, pageSize);
      return sendJson(
        res,
        200,
        rows.map((r) => ({
          reportId: r.report_id,
          jobId: r.job_id ?? null,
          userId: r.user_id,
          jobTitle: r.job_title ?? null,
          companyName: r.company_name ?? null,
          recruiterEmail: r.recruiter_email ?? null,
          applicationUrl: r.application_url ?? null,
          reason: r.reason,
          description: r.description ?? null,
          supportingEvidence: r.supporting_evidence ?? null,
          status: r.status,
          createdAt: toIso(r.created_at)
        }))
      );
    }
    if (segments.length === 2 && req.method === "GET") {
      const reportId = parsePositiveInt(idRaw);
      if (!reportId) return sendMessage(res, 404, "Report not found.");
      const { rows } = await pool.query("SELECT * FROM reports WHERE report_id = $1", [reportId]);
      if (!rows[0]) return sendMessage(res, 404, "Report not found.");
      const r = rows[0];
      return sendJson(res, 200, {
        reportId: r.report_id,
        jobId: r.job_id ?? null,
        userId: r.user_id,
        jobTitle: r.job_title ?? null,
        companyName: r.company_name ?? null,
        recruiterEmail: r.recruiter_email ?? null,
        applicationUrl: r.application_url ?? null,
        reason: r.reason,
        description: r.description ?? null,
        supportingEvidence: r.supporting_evidence ?? null,
        status: r.status,
        createdAt: toIso(r.created_at)
      });
    }
  }

  if (resource === "analysis-results") {
    if (segments.length === 1 && req.method === "GET") {
      const { page, pageSize, offset } = parsePaging(url);
      const clauses = [];
      const params = [];
      const jobId = parsePositiveInt(url.searchParams.get("jobId"));
      if (jobId) {
        params.push(jobId);
        clauses.push(`job_id = $${params.length}`);
      }
      const riskLevel = (url.searchParams.get("riskLevel") || "").trim();
      if (riskLevel) {
        params.push(riskLevel);
        clauses.push(`risk_level = $${params.length}`);
      }
      const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM analysis_results ${whereSql}`, params);
      const { rows } = await pool.query(
        `SELECT * FROM analysis_results ${whereSql} ORDER BY analyzed_at DESC, analysis_id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, pageSize, offset]
      );
      setPaginationHeaders(res, countRes.rows[0].cnt, page, pageSize);
      return sendJson(
        res,
        200,
        rows.map((r) => ({
          analysisId: r.analysis_id,
          jobId: r.job_id ?? null,
          jobTitle: r.job_title ?? null,
          companyName: r.company_name ?? null,
          riskScore: r.risk_score,
          riskLevel: r.risk_level,
          riskCategory: r.risk_category ?? null,
          analyzedAt: toIso(r.analyzed_at)
        }))
      );
    }
    if (segments.length === 2 && req.method === "GET") {
      const analysisId = parsePositiveInt(idRaw);
      if (!analysisId) return sendMessage(res, 404, "Analysis result not found.");
      const { rows } = await pool.query("SELECT * FROM analysis_results WHERE analysis_id = $1", [analysisId]);
      if (!rows[0]) return sendMessage(res, 404, "Analysis result not found.");
      const r = rows[0];
      return sendJson(res, 200, {
        analysisId: r.analysis_id,
        jobId: r.job_id ?? null,
        jobTitle: r.job_title ?? null,
        companyName: r.company_name ?? null,
        riskScore: r.risk_score,
        riskLevel: r.risk_level,
        riskCategory: r.risk_category ?? null,
        analyzedAt: toIso(r.analyzed_at)
      });
    }
  }

  if (resource === "risk-findings") {
    if (segments.length === 1 && req.method === "GET") {
      const { page, pageSize, offset } = parsePaging(url);
      const clauses = [];
      const params = [];
      const analysisId = parsePositiveInt(url.searchParams.get("analysisId"));
      if (analysisId) {
        params.push(analysisId);
        clauses.push(`analysis_id = $${params.length}`);
      }
      const ruleName = (url.searchParams.get("ruleName") || "").trim();
      if (ruleName) {
        params.push(`%${ruleName}%`);
        clauses.push(`rule_name ILIKE $${params.length}`);
      }
      const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM risk_findings ${whereSql}`, params);
      const { rows } = await pool.query(
        `SELECT * FROM risk_findings ${whereSql} ORDER BY finding_id ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, pageSize, offset]
      );
      setPaginationHeaders(res, countRes.rows[0].cnt, page, pageSize);
      return sendJson(
        res,
        200,
        rows.map((r) => ({
          findingId: r.finding_id,
          analysisId: r.analysis_id,
          ruleName: r.rule_name,
          points: r.points,
          explanation: r.explanation
        }))
      );
    }
    if (segments.length === 2 && req.method === "GET") {
      const findingId = parsePositiveInt(idRaw);
      if (!findingId) return sendMessage(res, 404, "Risk finding not found.");
      const { rows } = await pool.query("SELECT * FROM risk_findings WHERE finding_id = $1", [findingId]);
      if (!rows[0]) return sendMessage(res, 404, "Risk finding not found.");
      const r = rows[0];
      return sendJson(res, 200, {
        findingId: r.finding_id,
        analysisId: r.analysis_id,
        ruleName: r.rule_name,
        points: r.points,
        explanation: r.explanation
      });
    }
  }

  if (resource === "applications") {
    if (segments.length === 1 && req.method === "GET") {
      const { page, pageSize, offset } = parsePaging(url);
      const clauses = [];
      const params = [];
      const jobId = parsePositiveInt(url.searchParams.get("jobId"));
      if (jobId) {
        params.push(jobId);
        clauses.push(`a.job_id = $${params.length}`);
      }
      const studentUserId = parsePositiveInt(url.searchParams.get("studentUserId"));
      if (studentUserId) {
        params.push(studentUserId);
        clauses.push(`a.student_user_id = $${params.length}`);
      }
      const status = (url.searchParams.get("status") || "").trim();
      if (status) {
        params.push(status);
        clauses.push(`a.status = $${params.length}`);
      }
      const search = (url.searchParams.get("search") || "").trim();
      if (search) {
        params.push(`%${search}%`);
        clauses.push(`j.job_title ILIKE $${params.length}`);
      }
      const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const countRes = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM applications a JOIN job_listings j ON j.job_id = a.job_id ${whereSql}`,
        params
      );
      const { rows } = await pool.query(
        `SELECT a.application_id, a.job_id, j.job_title, a.student_user_id, a.applied_at, a.status
         FROM applications a
         JOIN job_listings j ON j.job_id = a.job_id
         ${whereSql}
         ORDER BY a.applied_at DESC, a.application_id DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, pageSize, offset]
      );
      setPaginationHeaders(res, countRes.rows[0].cnt, page, pageSize);
      return sendJson(
        res,
        200,
        rows.map((r) => ({
          applicationId: r.application_id,
          jobId: r.job_id,
          jobTitle: r.job_title,
          studentUserId: r.student_user_id,
          appliedAt: toIso(r.applied_at),
          status: r.status
        }))
      );
    }
    if (segments.length === 2 && req.method === "GET") {
      const applicationId = parsePositiveInt(idRaw);
      if (!applicationId) return sendMessage(res, 404, "Application not found.");
      const { rows } = await pool.query(
        `SELECT a.application_id, a.job_id, j.job_title, a.student_user_id, a.applied_at, a.status
         FROM applications a
         JOIN job_listings j ON j.job_id = a.job_id
         WHERE a.application_id = $1`,
        [applicationId]
      );
      if (!rows[0]) return sendMessage(res, 404, "Application not found.");
      const r = rows[0];
      return sendJson(res, 200, {
        applicationId: r.application_id,
        jobId: r.job_id,
        jobTitle: r.job_title,
        studentUserId: r.student_user_id,
        appliedAt: toIso(r.applied_at),
        status: r.status
      });
    }
  }

  return sendMessage(res, 404, "Admin route not found.");
}
