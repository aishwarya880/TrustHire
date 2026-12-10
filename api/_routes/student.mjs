import { getPool, toIso, toNullableNumber } from "../_lib/db.mjs";
import { analyzeJobSubmission } from "../_lib/riskEngine.mjs";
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

function parseRecommendationList(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function toStudentAnalysis(row, findings = []) {
  const level = row.risk_level || "Low";
  const category =
    row.risk_category ||
    (level === "High"
      ? "High Risk — Suspicious"
      : level === "Medium"
        ? "Medium Risk — Needs Caution"
        : "Low Risk — Appears Trustworthy");
  return {
    analysisId: row.analysis_id,
    jobId: row.job_id ?? null,
    jobTitle: row.effective_job_title ?? row.job_title ?? null,
    companyName: row.effective_company_name ?? row.company_name ?? null,
    recruiterEmail: row.effective_recruiter_email ?? row.recruiter_email ?? null,
    applicationUrl: row.effective_application_url ?? row.application_url ?? null,
    description: row.effective_description ?? row.submitted_description ?? null,
    riskScore: row.risk_score,
    riskLevel: level,
    riskCategory: category,
    findings: findings.map((f) => ({
      findingId: f.finding_id,
      ruleName: f.rule_name,
      points: f.points,
      explanation: f.explanation
    })),
    trustSignals: Array.isArray(row.trustSignals) ? row.trustSignals : [],
    recommendations: Array.isArray(row.recommendationsList)
      ? row.recommendationsList
      : parseRecommendationList(row.recommendations),
    analyzedAt: toIso(row.analyzed_at)
  };
}

function toStudentReport(row) {
  return {
    reportId: row.report_id,
    jobId: row.job_id ?? null,
    analysisId: row.analysis_id ?? null,
    jobTitle: row.effective_job_title ?? row.job_title ?? null,
    companyName: row.effective_company_name ?? row.company_name ?? null,
    recruiterEmail: row.effective_recruiter_email ?? row.recruiter_email ?? null,
    applicationUrl: row.effective_application_url ?? row.application_url ?? null,
    reason: row.reason,
    description: row.description ?? null,
    supportingEvidence: row.supporting_evidence ?? null,
    status: row.status,
    createdAt: toIso(row.created_at)
  };
}

function cleanText(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

  if (resource === "analyze" && req.method === "POST" && segments.length === 1) {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendMessage(res, 400, "Invalid JSON request body.");
    }

    const errors = {};
    const requestedJobId =
      body?.jobId !== undefined && body?.jobId !== null && body?.jobId !== ""
        ? Number(body.jobId)
        : null;

    let linkedJob = null;
    if (requestedJobId !== null) {
      if (!Number.isInteger(requestedJobId) || requestedJobId < 1) {
        errors.jobId = ["Provide a valid job ID."];
      } else {
        const { rows: jobRows } = await pool.query(
          `${JOB_SELECT} WHERE j.job_id = $1 AND j.job_status = 'Approved'`,
          [requestedJobId]
        );
        if (!jobRows[0]) return sendMessage(res, 404, "Approved job listing not found.");
        linkedJob = jobRows[0];
      }
    }

    const jobTitle = linkedJob
      ? linkedJob.job_title
      : cleanText(body?.jobTitle, 150) || "Submitted Opportunity";
    const companyName = linkedJob
      ? linkedJob.company_name || ""
      : cleanText(body?.companyName, 150);
    const recruiterEmail = linkedJob
      ? linkedJob.recruiter_email || ""
      : cleanText(body?.recruiterEmail, 150);
    const applicationUrl = linkedJob
      ? linkedJob.application_url || ""
      : cleanText(body?.applicationUrl, 2048);
    const description = linkedJob
      ? linkedJob.description
      : cleanText(body?.description, 8000);
    const salary = linkedJob ? toNullableNumber(linkedJob.salary) : body?.salary;
    const hasRegistrationFee = linkedJob
      ? Boolean(linkedJob.has_registration_fee)
      : Boolean(body?.hasRegistrationFee);
    const companyVerificationStatus = linkedJob ? linkedJob.verification_status || "" : "";

    if (!linkedJob) {
      if (!description || description.length < 15) {
        errors.description = ["Paste a job or internship description (at least 15 characters)."];
      }
      if (recruiterEmail && !isValidEmail(recruiterEmail)) {
        errors.recruiterEmail = ["Enter a valid recruiter email address."];
      }
      if (applicationUrl && !isValidHttpUrl(applicationUrl)) {
        errors.applicationUrl = ["Enter a valid HTTP or HTTPS application link."];
      }
    }

    if (Object.keys(errors).length) {
      return sendValidationError(res, errors);
    }

    const result = analyzeJobSubmission({
      jobTitle,
      companyName,
      recruiterEmail,
      applicationUrl,
      description,
      salary,
      hasRegistrationFee,
      companyVerificationStatus
    });

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows: insAnalysis } = await client.query(
        `INSERT INTO analysis_results (
           job_id, student_user_id, job_title, company_name, recruiter_email,
           application_url, submitted_description, risk_score, risk_level,
           risk_category, recommendations
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          linkedJob ? linkedJob.job_id : null,
          user.userId,
          jobTitle,
          companyName || null,
          recruiterEmail || null,
          applicationUrl || null,
          description,
          result.riskScore,
          result.riskLevel,
          result.riskCategory,
          JSON.stringify(result.recommendations)
        ]
      );

      const savedAnalysis = insAnalysis[0];
      const savedFindings = [];
      for (const finding of result.findings) {
        const { rows: insFinding } = await client.query(
          `INSERT INTO risk_findings (analysis_id, rule_name, points, explanation)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [savedAnalysis.analysis_id, finding.ruleName, finding.points, finding.explanation]
        );
        savedFindings.push(insFinding[0]);
      }

      await client.query("COMMIT");
      return sendJson(
        res,
        201,
        toStudentAnalysis(
          {
            ...savedAnalysis,
            trustSignals: result.trustSignals,
            recommendationsList: result.recommendations
          },
          savedFindings
        )
      );
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  if (resource === "analyses") {
    if (req.method === "GET" && segments.length === 1) {
      const { rows: analysisRows } = await pool.query(
        `SELECT a.*,
                COALESCE(a.job_title, j.job_title) AS effective_job_title,
                COALESCE(a.company_name, c.company_name) AS effective_company_name,
                COALESCE(a.recruiter_email, j.recruiter_email) AS effective_recruiter_email,
                COALESCE(a.application_url, j.application_url) AS effective_application_url,
                COALESCE(a.submitted_description, j.description) AS effective_description
         FROM analysis_results a
         LEFT JOIN job_listings j ON j.job_id = a.job_id
         LEFT JOIN companies c ON c.company_id = j.company_id
         WHERE a.student_user_id = $1
         ORDER BY a.analyzed_at DESC, a.analysis_id DESC
         LIMIT 50`,
        [user.userId]
      );

      const analysisIds = analysisRows.map((r) => r.analysis_id);
      const findingsByAnalysis = new Map();
      if (analysisIds.length) {
        const { rows: findingRows } = await pool.query(
          `SELECT * FROM risk_findings WHERE analysis_id = ANY($1::int[]) ORDER BY points DESC, finding_id ASC`,
          [analysisIds]
        );
        for (const f of findingRows) {
          const list = findingsByAnalysis.get(f.analysis_id) || [];
          list.push(f);
          findingsByAnalysis.set(f.analysis_id, list);
        }
      }

      return sendJson(
        res,
        200,
        analysisRows.map((row) => toStudentAnalysis(row, findingsByAnalysis.get(row.analysis_id) || []))
      );
    }

    if (req.method === "GET" && segments.length === 2) {
      const analysisId = parsePositiveInt(idRaw);
      if (!analysisId) return sendMessage(res, 404, "Analysis report not found.");
      const { rows } = await pool.query(
        `SELECT a.*,
                COALESCE(a.job_title, j.job_title) AS effective_job_title,
                COALESCE(a.company_name, c.company_name) AS effective_company_name,
                COALESCE(a.recruiter_email, j.recruiter_email) AS effective_recruiter_email,
                COALESCE(a.application_url, j.application_url) AS effective_application_url,
                COALESCE(a.submitted_description, j.description) AS effective_description
         FROM analysis_results a
         LEFT JOIN job_listings j ON j.job_id = a.job_id
         LEFT JOIN companies c ON c.company_id = j.company_id
         WHERE a.analysis_id = $1 AND a.student_user_id = $2`,
        [analysisId, user.userId]
      );
      if (!rows[0]) return sendMessage(res, 404, "Analysis report not found.");
      const { rows: findingRows } = await pool.query(
        "SELECT * FROM risk_findings WHERE analysis_id = $1 ORDER BY points DESC, finding_id ASC",
        [analysisId]
      );
      return sendJson(res, 200, toStudentAnalysis(rows[0], findingRows));
    }
  }

  if (resource === "reports") {
    if (req.method === "GET" && segments.length === 1) {
      const { rows } = await pool.query(
        `SELECT r.*,
                COALESCE(r.job_title, j.job_title) AS effective_job_title,
                COALESCE(r.company_name, c.company_name) AS effective_company_name,
                COALESCE(r.recruiter_email, j.recruiter_email) AS effective_recruiter_email,
                COALESCE(r.application_url, j.application_url) AS effective_application_url
         FROM reports r
         LEFT JOIN job_listings j ON j.job_id = r.job_id
         LEFT JOIN companies c ON c.company_id = j.company_id
         WHERE r.user_id = $1
         ORDER BY r.created_at DESC, r.report_id DESC`,
        [user.userId]
      );
      return sendJson(res, 200, rows.map(toStudentReport));
    }

    if (req.method === "POST" && segments.length === 1) {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendMessage(res, 400, "Invalid JSON request body.");
      }

      const errors = {};
      const requestedJobId =
        body?.jobId !== undefined && body?.jobId !== null && body?.jobId !== ""
          ? Number(body.jobId)
          : null;
      const requestedAnalysisId =
        body?.analysisId !== undefined && body?.analysisId !== null && body?.analysisId !== ""
          ? Number(body.analysisId)
          : null;

      let linkedJob = null;
      if (requestedJobId !== null) {
        if (!Number.isInteger(requestedJobId) || requestedJobId < 1) {
          errors.jobId = ["Enter a valid Job ID."];
        } else {
          const { rows: jobRows } = await pool.query(
            `${JOB_SELECT} WHERE j.job_id = $1`,
            [requestedJobId]
          );
          if (!jobRows[0]) return sendMessage(res, 404, "Job listing not found.");
          linkedJob = jobRows[0];
        }
      }

      const reason = cleanText(body?.reason, 150);
      const description = cleanText(body?.description, 2000);
      const supportingEvidence = cleanText(body?.supportingEvidence, 3000);
      const jobTitle = linkedJob ? linkedJob.job_title : cleanText(body?.jobTitle, 150);
      const companyName = linkedJob ? linkedJob.company_name || "" : cleanText(body?.companyName, 150);
      const recruiterEmail = linkedJob ? linkedJob.recruiter_email || "" : cleanText(body?.recruiterEmail, 150);
      const applicationUrl = linkedJob ? linkedJob.application_url || "" : cleanText(body?.applicationUrl, 2048);

      if (!reason || reason.length < 3) {
        errors.reason = ["Select or enter a reason for reporting this opportunity."];
      }
      if (!linkedJob && !companyName && !recruiterEmail && !applicationUrl && !jobTitle) {
        errors.companyName = ["Provide the job listing ID, company name, recruiter email, or application link."];
      }
      if (!description && !supportingEvidence) {
        errors.supportingEvidence = ["Provide details or supporting information about what made this listing suspicious."];
      }
      if (recruiterEmail && !isValidEmail(recruiterEmail)) {
        errors.recruiterEmail = ["Enter a valid recruiter email address."];
      }
      if (applicationUrl && !isValidHttpUrl(applicationUrl)) {
        errors.applicationUrl = ["Enter a valid HTTP or HTTPS application URL."];
      }
      if (requestedAnalysisId !== null && (!Number.isInteger(requestedAnalysisId) || requestedAnalysisId < 1)) {
        errors.analysisId = ["Invalid analysis ID."];
      }

      if (Object.keys(errors).length) {
        return sendValidationError(res, errors);
      }

      let validAnalysisId = null;
      if (requestedAnalysisId !== null) {
        const { rows: analysisCheck } = await pool.query(
          "SELECT analysis_id FROM analysis_results WHERE analysis_id = $1 AND student_user_id = $2",
          [requestedAnalysisId, user.userId]
        );
        if (analysisCheck[0]) validAnalysisId = analysisCheck[0].analysis_id;
      }

      const combinedDescription = description || supportingEvidence;
      const { rows: inserted } = await pool.query(
        `INSERT INTO reports (
           job_id, user_id, analysis_id, job_title, company_name,
           recruiter_email, application_url, reason, description, supporting_evidence
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          linkedJob ? linkedJob.job_id : null,
          user.userId,
          validAnalysisId,
          jobTitle || null,
          companyName || null,
          recruiterEmail || null,
          applicationUrl || null,
          reason,
          combinedDescription || null,
          supportingEvidence || null
        ]
      );

      return sendJson(res, 201, toStudentReport(inserted[0]));
    }
  }

  return sendMessage(res, 404, "Student route not found.");
}
