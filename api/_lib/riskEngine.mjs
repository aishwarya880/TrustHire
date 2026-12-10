const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "yahoo.in",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "msn.com",
  "rediffmail.com",
  "proton.me",
  "protonmail.com",
  "icloud.com",
  "aol.com",
  "yandex.com",
  "zoho.com"
]);

const URL_SHORTENER_HOSTS = new Set([
  "bit.ly",
  "tinyurl.com",
  "rb.gy",
  "t.co",
  "goo.gl",
  "shorturl.at",
  "cutt.ly",
  "ow.ly",
  "is.gd",
  "tiny.cc"
]);

const GENERIC_FORM_HOSTS = new Set(["forms.gle", "docs.google.com", "typeform.com", "jotform.com", "airtable.com"]);

function extractHostname(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  try {
    return new URL(rawUrl.trim()).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function baseDomain(host) {
  const parts = String(host || "").toLowerCase().split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const lastTwo = parts.slice(-2).join(".");
  if (["co.in", "co.uk", "com.au", "org.in", "edu.in", "ac.in", "net.in"].includes(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join(".");
  }
  return lastTwo;
}

function extractEmailsFromText(text) {
  const matches = String(text || "").match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
  return matches ? [...new Set(matches.map((e) => e.toLowerCase()))] : [];
}

function extractUrlsFromText(text) {
  const matches = String(text || "").match(/https?:\/\/[^\s<>"')]+/gi);
  return matches ? [...new Set(matches)] : [];
}

export function analyzeJobSubmission(input = {}) {
  const jobTitle = String(input.jobTitle || "").trim();
  const companyName = String(input.companyName || "").trim();
  const recruiterEmail = String(input.recruiterEmail || "").trim();
  const applicationUrl = String(input.applicationUrl || "").trim();
  const description = String(input.description || "").trim();
  const hasRegistrationFee = Boolean(input.hasRegistrationFee);
  const salary = input.salary !== null && input.salary !== undefined && input.salary !== "" ? Number(input.salary) : null;
  const companyVerificationStatus = String(input.companyVerificationStatus || "").trim();

  const fullText = `${jobTitle}\n${companyName}\n${description}`;
  const findings = [];
  const trustSignals = [];

  const addFinding = (ruleName, points, explanation) => {
    findings.push({ ruleName, points, explanation });
  };

  if (
    hasRegistrationFee ||
    /\b(registration|onboarding|training|security|equipment|laptop|kit|processing|documentation|refundable|seat\s*booking)\s+(fee|fees|deposit|charges?|payment)\b/i.test(fullText) ||
    /\b(pay|send|transfer|deposit)\b.{0,35}\b(fee|deposit|upi|gpay|google\s*pay|phonepe|paytm|rs\.?|inr|₹|\$)\b/i.test(fullText) ||
    /\bupfront\s+(fee|payment|cost|deposit)\b/i.test(fullText)
  ) {
    addFinding(
      "RegistrationFeeRequested",
      40,
      "The listing or description requests an upfront fee, training deposit, or payment before onboarding."
    );
  } else {
    trustSignals.push("No upfront registration or training fee phrase detected in description.");
  }

  if (
    /\b(whatsapp|wa\.me|telegram|t\.me|signal\s+app)\b/i.test(`${fullText}\n${applicationUrl}`) ||
    /\b(dm|message|ping|chat)\s+(us|me|hr|recruiter)\s+(on|via)\s+(whatsapp|telegram|instagram)\b/i.test(fullText)
  ) {
    addFinding(
      "MessagingOnlyContact",
      20,
      "Requests communication via WhatsApp, Telegram, or informal messaging apps instead of an official hiring workflow."
    );
  }

  if (
    /\b(aadhaar|aadhar|pan\s*card|bank\s*(account|passbook|details)|ifsc|otp|cvv|debit\s*card|credit\s*card|passport\s*copy)\b/i.test(fullText)
  ) {
    addFinding(
      "SensitivePersonalDataRequest",
      20,
      "Requests sensitive identity or banking information (such as Aadhaar, PAN, bank details, or OTP) in the initial listing."
    );
  }

  const emails = [
    ...(recruiterEmail ? [recruiterEmail.toLowerCase()] : []),
    ...extractEmailsFromText(description)
  ];
  const uniqueEmails = [...new Set(emails)];
  const emailDomains = uniqueEmails
    .map((e) => e.split("@")[1] || "")
    .filter(Boolean);

  const freeEmailMatch = emailDomains.find((d) => FREE_EMAIL_DOMAINS.has(d));
  if (freeEmailMatch) {
    addFinding(
      "FreePersonalEmailDomain",
      15,
      `Recruiter contact uses a free webmail provider (@${freeEmailMatch}) rather than a verified corporate email domain.`
    );
  } else if (emailDomains.length > 0) {
    trustSignals.push(`Uses a custom corporate email domain (@${emailDomains[0]}).`);
  }

  const candidateUrls = [
    ...(applicationUrl ? [applicationUrl] : []),
    ...extractUrlsFromText(description)
  ];
  let linkFlagged = false;
  for (const rawLink of candidateUrls) {
    const host = extractHostname(rawLink);
    if (!host) {
      if (!linkFlagged) {
        addFinding("InvalidOrOpaqueLink", 15, "Application link is malformed or cannot be verified against a company domain.");
        linkFlagged = true;
      }
      continue;
    }
    if (URL_SHORTENER_HOSTS.has(host) || URL_SHORTENER_HOSTS.has(baseDomain(host))) {
      addFinding("ShortenedApplicationUrl", 15, `Uses a URL shortener (${host}) that hides the real application destination.`);
      linkFlagged = true;
      break;
    }
    if (GENERIC_FORM_HOSTS.has(host) || GENERIC_FORM_HOSTS.has(baseDomain(host))) {
      addFinding("GenericFormApplication", 12, `Uses an unverified public form host (${host}) instead of an official company career portal.`);
      linkFlagged = true;
      break;
    }
    if (/^http:\/\//i.test(rawLink) && !/localhost|127\.0\.0\.1/i.test(host)) {
      addFinding("InsecureApplicationUrl", 12, `Application URL uses unencrypted HTTP (${host}) instead of HTTPS.`);
      linkFlagged = true;
      break;
    }
  }
  if (!linkFlagged && applicationUrl && /^https:\/\//i.test(applicationUrl)) {
    trustSignals.push(`Application link uses HTTPS (${extractHostname(applicationUrl)}).`);
  }

  const appHost = extractHostname(applicationUrl);
  const corpEmailDomain = emailDomains.find((d) => !FREE_EMAIL_DOMAINS.has(d));
  if (
    corpEmailDomain &&
    appHost &&
    !URL_SHORTENER_HOSTS.has(appHost) &&
    !GENERIC_FORM_HOSTS.has(appHost) &&
    baseDomain(corpEmailDomain) !== baseDomain(appHost)
  ) {
    addFinding(
      "EmailAndWebsiteDomainMismatch",
      15,
      `Recruiter email domain (${corpEmailDomain}) does not match the application link domain (${appHost}).`
    );
  }

  if (
    /\b(immediate\s+(join(ing)?|start|hiring)|no\s+interview|direct\s+joining|guaranteed\s+(job|placement|selection|income)|100%\s+(job|placement)|limited\s+(slots|seats)\s+left|offer\s+letter\s+(today|within\s+\d+\s+hours?)|urgent\s+bulk\s+hiring)\b/i.test(fullText)
  ) {
    addFinding(
      "UrgencyOrGuaranteedOffer",
      12,
      "Uses high-pressure urgency claims such as 'no interview', 'guaranteed job', or immediate offer-letter promises."
    );
  }

  if (
    (Number.isFinite(salary) && salary > 100000) ||
    /\b(earn|income|salary|make)\b.{0,25}\b(\d{4,6})\s*(per\s*day|\/day|daily|per\s*week|weekly)\b/i.test(fullText) ||
    /\b(copy[\s-]*paste|form\s*filling|captcha\s*(typing|entry)|typing\s*work)\b.{0,45}\b(earn|income|guaranteed|lakhs?|₹\s*\d+)\b/i.test(fullText)
  ) {
    addFinding(
      "UnrealisticCompensation",
      15,
      "Compensation structure or daily/typing income claim exceeds normal entry-level benchmarks."
    );
  }

  if (companyVerificationStatus && companyVerificationStatus !== "Verified") {
    addFinding(
      "UnverifiedCompanyProfile",
      15,
      `Company verification status is "${companyVerificationStatus}", not Verified on TrustHire.`
    );
  } else if (companyVerificationStatus === "Verified") {
    trustSignals.push("Company has completed TrustHire domain verification.");
  }

  if (!companyName || description.length < 70) {
    addFinding(
      "IncompleteCompanyOrRoleDetails",
      10,
      !companyName
        ? "Company name was not provided, making independent legitimacy checks harder."
        : "Job description is very brief and lacks concrete responsibilities, skills, or screening steps."
    );
  }

  const totalPoints = findings.reduce((sum, item) => sum + item.points, 0);
  const riskScore = Math.min(100, totalPoints);
  const riskLevel = riskScore >= 55 ? "High" : riskScore >= 25 ? "Medium" : "Low";
  const riskCategory =
    riskLevel === "High"
      ? "High Risk — Suspicious"
      : riskLevel === "Medium"
        ? "Medium Risk — Needs Caution"
        : "Low Risk — Appears Trustworthy";

  const recommendations = buildRecommendations({ findings, riskLevel, companyName, recruiterEmail, applicationUrl });

  return {
    riskScore,
    riskLevel,
    riskCategory,
    findings,
    trustSignals,
    recommendations
  };
}

function buildRecommendations({ findings, riskLevel, companyName, recruiterEmail, applicationUrl }) {
  const ruleSet = new Set(findings.map((f) => f.ruleName));
  const recs = [];

  if (ruleSet.has("RegistrationFeeRequested")) {
    recs.push("Do not pay any registration, laptop, training, or onboarding fee — legitimate employers do not charge candidates to apply or join.");
  }
  if (ruleSet.has("MessagingOnlyContact")) {
    recs.push("Avoid interviews conducted solely over WhatsApp or Telegram; request an invitation from an official corporate email and calendar link.");
  }
  if (ruleSet.has("SensitivePersonalDataRequest")) {
    recs.push("Never share Aadhaar, PAN, bank account numbers, OTPs, or card details before verifying the company and receiving a formal offer.");
  }
  if (ruleSet.has("FreePersonalEmailDomain") || ruleSet.has("EmailAndWebsiteDomainMismatch")) {
    recs.push(
      `Verify the recruiter identity (${recruiterEmail || "contact"}) directly through ${companyName || "the company"}'s official website or LinkedIn company page.`
    );
  }
  if (ruleSet.has("ShortenedApplicationUrl") || ruleSet.has("GenericFormApplication") || ruleSet.has("InsecureApplicationUrl")) {
    recs.push(
      `Avoid submitting personal resumes into unverified short links or generic forms (${applicationUrl || "link"}); navigate to the employer's HTTPS career portal directly.`
    );
  }

  if (riskLevel === "High") {
    recs.push("This listing shows multiple strong scam indicators. Treat it as suspicious and submit a report on TrustHire so admins can flag it.");
  } else if (riskLevel === "Medium") {
    recs.push("Independently verify the company registration and confirm interview rounds before sharing documents.");
  } else {
    recs.push("No major red flags were triggered, though automated checks are advisory — still confirm the role on the company's official career page.");
  }

  return [...new Set(recs)].slice(0, 5);
}
