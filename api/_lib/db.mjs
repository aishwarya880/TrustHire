import pg from "pg";

const { Pool } = pg;

let pool;
let initPromise;

function getConnectionString() {
  const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim();
  if (!url) {
    throw new Error("DATABASE_URL or POSTGRES_URL environment variable is required.");
  }
  return url;
}

export function getPool() {
  if (!pool) {
    const connectionString = getConnectionString();
    const isLocal = /localhost|127\.0\.0\.1/i.test(connectionString);
    pool = new Pool({
      connectionString,
      max: 5,
      ssl: isLocal ? false : { rejectUnauthorized: false }
    });
  }
  return pool;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'Student',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  token_version INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email_lower ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS companies (
  company_id SERIAL PRIMARY KEY,
  company_name VARCHAR(150) NOT NULL,
  official_domain VARCHAR(255),
  website_url VARCHAR(500),
  owner_user_id INTEGER REFERENCES users(user_id),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'Pending'
);
CREATE INDEX IF NOT EXISTS ix_companies_owner_user_id ON companies (owner_user_id);

CREATE TABLE IF NOT EXISTS job_listings (
  job_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(user_id),
  recruiter_user_id INTEGER REFERENCES users(user_id),
  company_id INTEGER REFERENCES companies(company_id),
  job_title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  domain VARCHAR(100),
  technologies VARCHAR(300),
  skills VARCHAR(400),
  location VARCHAR(150),
  experience_level VARCHAR(120),
  recruiter_email VARCHAR(150),
  application_url VARCHAR(2048),
  salary NUMERIC(12,2),
  has_registration_fee BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  job_status VARCHAR(30) NOT NULL DEFAULT 'Pending'
);
ALTER TABLE job_listings ADD COLUMN IF NOT EXISTS domain VARCHAR(100);
ALTER TABLE job_listings ADD COLUMN IF NOT EXISTS technologies VARCHAR(300);
ALTER TABLE job_listings ADD COLUMN IF NOT EXISTS skills VARCHAR(400);
ALTER TABLE job_listings ADD COLUMN IF NOT EXISTS location VARCHAR(150);
ALTER TABLE job_listings ADD COLUMN IF NOT EXISTS experience_level VARCHAR(120);
CREATE INDEX IF NOT EXISTS ix_job_listings_company_id ON job_listings (company_id);
CREATE INDEX IF NOT EXISTS ix_job_listings_recruiter_user_id ON job_listings (recruiter_user_id);

CREATE TABLE IF NOT EXISTS analysis_results (
  analysis_id SERIAL PRIMARY KEY,
  job_id INTEGER REFERENCES job_listings(job_id),
  student_user_id INTEGER REFERENCES users(user_id),
  job_title VARCHAR(150),
  company_name VARCHAR(150),
  recruiter_email VARCHAR(150),
  application_url VARCHAR(2048),
  submitted_description TEXT,
  risk_score INTEGER NOT NULL,
  risk_level VARCHAR(20) NOT NULL,
  risk_category VARCHAR(80),
  recommendations TEXT,
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE analysis_results ALTER COLUMN job_id DROP NOT NULL;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS student_user_id INTEGER REFERENCES users(user_id);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS job_title VARCHAR(150);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS company_name VARCHAR(150);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS recruiter_email VARCHAR(150);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS application_url VARCHAR(2048);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS submitted_description TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS risk_category VARCHAR(80);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS recommendations TEXT;
CREATE INDEX IF NOT EXISTS ix_analysis_results_job_id ON analysis_results (job_id);
CREATE INDEX IF NOT EXISTS ix_analysis_results_student_user_id ON analysis_results (student_user_id);

CREATE TABLE IF NOT EXISTS risk_findings (
  finding_id SERIAL PRIMARY KEY,
  analysis_id INTEGER NOT NULL REFERENCES analysis_results(analysis_id),
  rule_name VARCHAR(100) NOT NULL,
  points INTEGER NOT NULL,
  explanation VARCHAR(500) NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_risk_findings_analysis_id ON risk_findings (analysis_id);

CREATE TABLE IF NOT EXISTS applications (
  application_id SERIAL PRIMARY KEY,
  student_user_id INTEGER NOT NULL REFERENCES users(user_id),
  job_id INTEGER NOT NULL REFERENCES job_listings(job_id),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status VARCHAR(30) NOT NULL DEFAULT 'Submitted',
  UNIQUE (student_user_id, job_id)
);
CREATE INDEX IF NOT EXISTS ix_applications_job_id ON applications (job_id);

CREATE TABLE IF NOT EXISTS bookmarks (
  student_user_id INTEGER NOT NULL REFERENCES users(user_id),
  job_id INTEGER NOT NULL REFERENCES job_listings(job_id),
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_user_id, job_id)
);
CREATE INDEX IF NOT EXISTS ix_bookmarks_job_id ON bookmarks (job_id);

CREATE TABLE IF NOT EXISTS reports (
  report_id SERIAL PRIMARY KEY,
  job_id INTEGER REFERENCES job_listings(job_id),
  user_id INTEGER NOT NULL REFERENCES users(user_id),
  analysis_id INTEGER REFERENCES analysis_results(analysis_id),
  job_title VARCHAR(150),
  company_name VARCHAR(150),
  recruiter_email VARCHAR(150),
  application_url VARCHAR(2048),
  reason VARCHAR(150) NOT NULL,
  description TEXT,
  supporting_evidence TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE reports ALTER COLUMN job_id DROP NOT NULL;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS analysis_id INTEGER REFERENCES analysis_results(analysis_id);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS job_title VARCHAR(150);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS company_name VARCHAR(150);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS recruiter_email VARCHAR(150);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS application_url VARCHAR(2048);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS supporting_evidence TEXT;
CREATE INDEX IF NOT EXISTS ix_reports_job_id ON reports (job_id);
CREATE INDEX IF NOT EXISTS ix_reports_user_id ON reports (user_id);
`;

async function seedCatalogIfEmpty(client) {
  const { rows: countRows } = await client.query("SELECT COUNT(*)::int AS cnt FROM companies");
  if (countRows[0].cnt > 0) return;

  const { rows: companyRows } = await client.query(`
    INSERT INTO companies (company_name, official_domain, website_url, owner_user_id, verification_status)
    VALUES
      ('Fieldnotes Studio', 'fieldnotes.studio', 'https://fieldnotes.studio', NULL, 'Verified'),
      ('Northstar Labs', 'northstarlabs.io', 'https://northstarlabs.io', NULL, 'Verified'),
      ('Morrow Works', 'morrowworks.dev', 'https://morrowworks.dev', NULL, 'Verified'),
      ('Apex Career Hub', NULL, 'https://apexcareerhub.example', NULL, 'Pending')
    RETURNING company_id, company_name
  `);

  const byName = new Map(companyRows.map((r) => [r.company_name, r.company_id]));

  const { rows: jobRows } = await client.query(
    `
    INSERT INTO job_listings (
      user_id, recruiter_user_id, company_id, job_title, description,
      recruiter_email, application_url, salary, has_registration_fee, job_status
    )
    VALUES
      (NULL, NULL, $1, 'Product Design Intern',
       'Collaborate with product designers on accessible component libraries, user flows, and usability reviews for student-facing web tools.',
       'talent@fieldnotes.studio', 'https://fieldnotes.studio/careers/design-intern', 24000.00, FALSE, 'Approved'),
      (NULL, NULL, $2, 'Junior Cloud Operations Analyst',
       'Support deployment monitoring, incident triage, and infrastructure automation alongside senior reliability engineers.',
       'hiring@northstarlabs.io', 'https://northstarlabs.io/careers/cloud-analyst', 54000.00, FALSE, 'Approved'),
      (NULL, NULL, $3, 'Frontend Developer Intern',
       'Build responsive HTML, CSS, and JavaScript interfaces with automated accessibility checks and clean API integration.',
       'careers@morrowworks.dev', 'https://morrowworks.dev/jobs/frontend-intern', 28000.00, FALSE, 'Approved'),
      (NULL, NULL, $4, 'Remote Data Entry & Onboarding Associate',
       'Immediate start available. Applicants are asked to pay a refundable training and equipment verification fee before onboarding.',
       'hr@apexcareerhub.example', 'https://apexcareerhub.example/apply', 120000.00, TRUE, 'Pending')
    RETURNING job_id, job_title
    `,
    [
      byName.get("Fieldnotes Studio"),
      byName.get("Northstar Labs"),
      byName.get("Morrow Works"),
      byName.get("Apex Career Hub")
    ]
  );

  const flaggedJob = jobRows.find((j) => j.job_title.includes("Data Entry"));
  if (flaggedJob) {
    const { rows: analysisRows } = await client.query(
      `INSERT INTO analysis_results (job_id, risk_score, risk_level)
       VALUES ($1, 85, 'High') RETURNING analysis_id`,
      [flaggedJob.job_id]
    );
    const analysisId = analysisRows[0].analysis_id;
    await client.query(
      `INSERT INTO risk_findings (analysis_id, rule_name, points, explanation)
       VALUES
         ($1, 'RegistrationFeeRequested', 50, 'Listing requests an upfront registration or onboarding fee.'),
         ($1, 'UnverifiedCompany', 20, 'Posting company has not completed TrustHire domain verification.'),
         ($1, 'UnusuallyHighSalary', 15, 'Compensation exceeds the standard threshold for entry-level roles.')`,
      [analysisId]
    );
  }
}

export async function ensureDatabaseReady() {
  if (!initPromise) {
    initPromise = (async () => {
      const client = await getPool().connect();
      try {
        await client.query("BEGIN");
        await client.query(SCHEMA_SQL);
        await seedCatalogIfEmpty(client);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        initPromise = null;
        throw error;
      } finally {
        client.release();
      }
    })();
  }
  return initPromise;
}

export function toIso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toNullableNumber(value) {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
