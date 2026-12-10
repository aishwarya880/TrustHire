using System.Text.RegularExpressions;

namespace TrustHire.API.Services
{
    public sealed record RiskFindingDraft(string RuleName, int Points, string Explanation);

    public sealed record RiskEvaluationResult(
        int RiskScore,
        string RiskLevel,
        string RiskCategory,
        IReadOnlyList<RiskFindingDraft> Findings,
        IReadOnlyList<string> TrustSignals,
        IReadOnlyList<string> Recommendations);

    public static partial class RiskEngine
    {
        private static readonly HashSet<string> FreeEmailDomains = new(StringComparer.OrdinalIgnoreCase)
        {
            "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in",
            "hotmail.com", "outlook.com", "live.com", "msn.com", "rediffmail.com",
            "proton.me", "protonmail.com", "icloud.com", "aol.com", "yandex.com", "zoho.com"
        };

        private static readonly HashSet<string> UrlShortenerHosts = new(StringComparer.OrdinalIgnoreCase)
        {
            "bit.ly", "tinyurl.com", "rb.gy", "t.co", "goo.gl",
            "shorturl.at", "cutt.ly", "ow.ly", "is.gd", "tiny.cc"
        };

        private static readonly HashSet<string> GenericFormHosts = new(StringComparer.OrdinalIgnoreCase)
        {
            "forms.gle", "docs.google.com", "typeform.com", "jotform.com", "airtable.com"
        };

        private static readonly HashSet<string> SecondLevelTlds = new(StringComparer.OrdinalIgnoreCase)
        {
            "co.in", "co.uk", "com.au", "org.in", "edu.in", "ac.in", "net.in"
        };

        public static RiskEvaluationResult AnalyzeJobSubmission(
            string? jobTitle,
            string? companyName,
            string? recruiterEmail,
            string? applicationUrl,
            string? description,
            decimal? salary,
            bool hasRegistrationFee,
            string? companyVerificationStatus)
        {
            var title = (jobTitle ?? string.Empty).Trim();
            var company = (companyName ?? string.Empty).Trim();
            var email = (recruiterEmail ?? string.Empty).Trim();
            var appUrl = (applicationUrl ?? string.Empty).Trim();
            var desc = (description ?? string.Empty).Trim();
            var verStatus = (companyVerificationStatus ?? string.Empty).Trim();

            var fullText = $"{title}\n{company}\n{desc}";
            var findings = new List<RiskFindingDraft>();
            var trustSignals = new List<string>();

            if (hasRegistrationFee ||
                FeeKeywordsRegex().IsMatch(fullText) ||
                PaymentTransferRegex().IsMatch(fullText) ||
                UpfrontFeeRegex().IsMatch(fullText))
            {
                findings.Add(new RiskFindingDraft(
                    "RegistrationFeeRequested",
                    40,
                    "The listing or description requests an upfront fee, training deposit, or payment before onboarding."));
            }
            else
            {
                trustSignals.Add("No upfront registration or training fee phrase detected in description.");
            }

            if (MessagingAppRegex().IsMatch($"{fullText}\n{appUrl}") ||
                MessagingChatRegex().IsMatch(fullText))
            {
                findings.Add(new RiskFindingDraft(
                    "MessagingOnlyContact",
                    20,
                    "Requests communication via WhatsApp, Telegram, or informal messaging apps instead of an official hiring workflow."));
            }

            if (SensitiveDataRegex().IsMatch(fullText))
            {
                findings.Add(new RiskFindingDraft(
                    "SensitivePersonalDataRequest",
                    20,
                    "Requests sensitive identity or banking information (such as Aadhaar, PAN, bank details, or OTP) in the initial listing."));
            }

            var emails = new List<string>();
            if (!string.IsNullOrWhiteSpace(email))
            {
                emails.Add(email.ToLowerInvariant());
            }

            foreach (Match m in EmailExtractRegex().Matches(desc))
            {
                var found = m.Value.ToLowerInvariant();
                if (!emails.Contains(found, StringComparer.OrdinalIgnoreCase))
                {
                    emails.Add(found);
                }
            }

            var emailDomains = emails
                .Select(e => e.Contains('@') ? e[(e.IndexOf('@') + 1)..] : string.Empty)
                .Where(d => !string.IsNullOrWhiteSpace(d))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var freeDomain = emailDomains.FirstOrDefault(d => FreeEmailDomains.Contains(d));
            if (freeDomain != null)
            {
                findings.Add(new RiskFindingDraft(
                    "FreePersonalEmailDomain",
                    15,
                    $"Recruiter contact uses a free webmail provider (@{freeDomain}) rather than a verified corporate email domain."));
            }
            else if (emailDomains.Count > 0)
            {
                trustSignals.Add($"Uses a custom corporate email domain (@{emailDomains[0]}).");
            }

            var candidateUrls = new List<string>();
            if (!string.IsNullOrWhiteSpace(appUrl))
            {
                candidateUrls.Add(appUrl);
            }

            foreach (Match m in UrlExtractRegex().Matches(desc))
            {
                if (!candidateUrls.Contains(m.Value, StringComparer.OrdinalIgnoreCase))
                {
                    candidateUrls.Add(m.Value);
                }
            }

            var linkFlagged = false;
            foreach (var rawLink in candidateUrls)
            {
                var host = ExtractHostname(rawLink);
                if (string.IsNullOrEmpty(host))
                {
                    if (!linkFlagged)
                    {
                        findings.Add(new RiskFindingDraft(
                            "InvalidOrOpaqueLink",
                            15,
                            "Application link is malformed or cannot be verified against a company domain."));
                        linkFlagged = true;
                    }
                    continue;
                }

                var baseHost = BaseDomain(host);
                if (UrlShortenerHosts.Contains(host) || UrlShortenerHosts.Contains(baseHost))
                {
                    findings.Add(new RiskFindingDraft(
                        "ShortenedApplicationUrl",
                        15,
                        $"Uses a URL shortener ({host}) that hides the real application destination."));
                    linkFlagged = true;
                    break;
                }

                if (GenericFormHosts.Contains(host) || GenericFormHosts.Contains(baseHost))
                {
                    findings.Add(new RiskFindingDraft(
                        "GenericFormApplication",
                        12,
                        $"Uses an unverified public form host ({host}) instead of an official company career portal."));
                    linkFlagged = true;
                    break;
                }

                if (rawLink.StartsWith("http://", StringComparison.OrdinalIgnoreCase) &&
                    !host.Equals("localhost", StringComparison.OrdinalIgnoreCase) &&
                    host != "127.0.0.1")
                {
                    findings.Add(new RiskFindingDraft(
                        "InsecureApplicationUrl",
                        12,
                        $"Application URL uses unencrypted HTTP ({host}) instead of HTTPS."));
                    linkFlagged = true;
                    break;
                }
            }

            if (!linkFlagged && appUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            {
                var appHostDisplay = ExtractHostname(appUrl);
                if (!string.IsNullOrEmpty(appHostDisplay))
                {
                    trustSignals.Add($"Application link uses HTTPS ({appHostDisplay}).");
                }
            }

            var appHost = ExtractHostname(appUrl);
            var corpEmailDomain = emailDomains.FirstOrDefault(d => !FreeEmailDomains.Contains(d));
            if (!string.IsNullOrEmpty(corpEmailDomain) &&
                !string.IsNullOrEmpty(appHost) &&
                !UrlShortenerHosts.Contains(appHost) &&
                !GenericFormHosts.Contains(appHost) &&
                !BaseDomain(corpEmailDomain).Equals(BaseDomain(appHost), StringComparison.OrdinalIgnoreCase))
            {
                findings.Add(new RiskFindingDraft(
                    "EmailAndWebsiteDomainMismatch",
                    15,
                    $"Recruiter email domain ({corpEmailDomain}) does not match the application link domain ({appHost})."));
            }

            if (UrgencyRegex().IsMatch(fullText))
            {
                findings.Add(new RiskFindingDraft(
                    "UrgencyOrGuaranteedOffer",
                    12,
                    "Uses high-pressure urgency claims such as 'no interview', 'guaranteed job', or immediate offer-letter promises."));
            }

            if ((salary.HasValue && salary.Value > 100000m) ||
                DailyIncomeRegex().IsMatch(fullText) ||
                CopyPasteScamRegex().IsMatch(fullText))
            {
                findings.Add(new RiskFindingDraft(
                    "UnrealisticCompensation",
                    15,
                    "Compensation structure or daily/typing income claim exceeds normal entry-level benchmarks."));
            }

            if (!string.IsNullOrEmpty(verStatus))
            {
                if (!verStatus.Equals("Verified", StringComparison.OrdinalIgnoreCase))
                {
                    findings.Add(new RiskFindingDraft(
                        "UnverifiedCompanyProfile",
                        15,
                        $"Company verification status is \"{verStatus}\", not Verified on TrustHire."));
                }
                else
                {
                    trustSignals.Add("Company has completed TrustHire domain verification.");
                }
            }

            if (string.IsNullOrEmpty(company) || desc.Length < 70)
            {
                findings.Add(new RiskFindingDraft(
                    "IncompleteCompanyOrRoleDetails",
                    10,
                    string.IsNullOrEmpty(company)
                        ? "Company name was not provided, making independent legitimacy checks harder."
                        : "Job description is very brief and lacks concrete responsibilities, skills, or screening steps."));
            }

            var riskScore = Math.Min(100, findings.Sum(f => f.Points));
            var riskLevel = riskScore >= 55 ? "High" : riskScore >= 25 ? "Medium" : "Low";
            var riskCategory = riskLevel switch
            {
                "High" => "High Risk — Suspicious",
                "Medium" => "Medium Risk — Needs Caution",
                _ => "Low Risk — Appears Trustworthy"
            };

            var recommendations = BuildRecommendations(findings, riskLevel, company, email, appUrl);
            return new RiskEvaluationResult(riskScore, riskLevel, riskCategory, findings, trustSignals, recommendations);
        }

        private static string ExtractHostname(string? rawUrl)
        {
            if (string.IsNullOrWhiteSpace(rawUrl)) return string.Empty;
            if (!Uri.TryCreate(rawUrl.Trim(), UriKind.Absolute, out var uri)) return string.Empty;
            var host = uri.Host.ToLowerInvariant();
            return host.StartsWith("www.", StringComparison.Ordinal) ? host[4..] : host;
        }

        private static string BaseDomain(string host)
        {
            var parts = host.Split('.', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length <= 2) return string.Join('.', parts);
            var lastTwo = string.Join('.', parts[^2..]);
            return SecondLevelTlds.Contains(lastTwo) && parts.Length >= 3
                ? string.Join('.', parts[^3..])
                : lastTwo;
        }

        private static IReadOnlyList<string> BuildRecommendations(
            IReadOnlyList<RiskFindingDraft> findings,
            string riskLevel,
            string company,
            string recruiterEmail,
            string applicationUrl)
        {
            var rules = findings.Select(f => f.RuleName).ToHashSet(StringComparer.Ordinal);
            var recs = new List<string>();

            if (rules.Contains("RegistrationFeeRequested"))
                recs.Add("Do not pay any registration, laptop, training, or onboarding fee — legitimate employers do not charge candidates to apply or join.");
            if (rules.Contains("MessagingOnlyContact"))
                recs.Add("Avoid interviews conducted solely over WhatsApp or Telegram; request an invitation from an official corporate email and calendar link.");
            if (rules.Contains("SensitivePersonalDataRequest"))
                recs.Add("Never share Aadhaar, PAN, bank account numbers, OTPs, or card details before verifying the company and receiving a formal offer.");
            if (rules.Contains("FreePersonalEmailDomain") || rules.Contains("EmailAndWebsiteDomainMismatch"))
                recs.Add($"Verify the recruiter identity ({(string.IsNullOrEmpty(recruiterEmail) ? "contact" : recruiterEmail)}) directly through {(string.IsNullOrEmpty(company) ? "the company" : company)}'s official website or LinkedIn company page.");
            if (rules.Contains("ShortenedApplicationUrl") || rules.Contains("GenericFormApplication") || rules.Contains("InsecureApplicationUrl"))
                recs.Add($"Avoid submitting personal resumes into unverified short links or generic forms ({(string.IsNullOrEmpty(applicationUrl) ? "link" : applicationUrl)}); navigate to the employer's HTTPS career portal directly.");

            if (riskLevel == "High")
                recs.Add("This listing shows multiple strong scam indicators. Treat it as suspicious and submit a report on TrustHire so admins can flag it.");
            else if (riskLevel == "Medium")
                recs.Add("Independently verify the company registration and confirm interview rounds before sharing documents.");
            else
                recs.Add("No major red flags were triggered, though automated checks are advisory — still confirm the role on the company's official career page.");

            return recs.Distinct(StringComparer.Ordinal).Take(5).ToList();
        }

        [GeneratedRegex(@"\b(registration|onboarding|training|security|equipment|laptop|kit|processing|documentation|refundable|seat\s*booking)\s+(fee|fees|deposit|charges?|payment)\b", RegexOptions.IgnoreCase)]
        private static partial Regex FeeKeywordsRegex();

        [GeneratedRegex(@"\b(pay|send|transfer|deposit)\b.{0,35}\b(fee|deposit|upi|gpay|google\s*pay|phonepe|paytm|rs\.?|inr|₹|\$)\b", RegexOptions.IgnoreCase)]
        private static partial Regex PaymentTransferRegex();

        [GeneratedRegex(@"\bupfront\s+(fee|payment|cost|deposit)\b", RegexOptions.IgnoreCase)]
        private static partial Regex UpfrontFeeRegex();

        [GeneratedRegex(@"\b(whatsapp|wa\.me|telegram|t\.me|signal\s+app)\b", RegexOptions.IgnoreCase)]
        private static partial Regex MessagingAppRegex();

        [GeneratedRegex(@"\b(dm|message|ping|chat)\s+(us|me|hr|recruiter)\s+(on|via)\s+(whatsapp|telegram|instagram)\b", RegexOptions.IgnoreCase)]
        private static partial Regex MessagingChatRegex();

        [GeneratedRegex(@"\b(aadhaar|aadhar|pan\s*card|bank\s*(account|passbook|details)|ifsc|otp|cvv|debit\s*card|credit\s*card|passport\s*copy)\b", RegexOptions.IgnoreCase)]
        private static partial Regex SensitiveDataRegex();

        [GeneratedRegex(@"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")]
        private static partial Regex EmailExtractRegex();

        [GeneratedRegex(@"https?://[^\s<>""')]+", RegexOptions.IgnoreCase)]
        private static partial Regex UrlExtractRegex();

        [GeneratedRegex(@"\b(immediate\s+(join(ing)?|start|hiring)|no\s+interview|direct\s+joining|guaranteed\s+(job|placement|selection|income)|100%\s+(job|placement)|limited\s+(slots|seats)\s+left|offer\s+letter\s+(today|within\s+\d+\s+hours?)|urgent\s+bulk\s+hiring)\b", RegexOptions.IgnoreCase)]
        private static partial Regex UrgencyRegex();

        [GeneratedRegex(@"\b(earn|income|salary|make)\b.{0,25}\b(\d{4,6})\s*(per\s*day|/day|daily|per\s*week|weekly)\b", RegexOptions.IgnoreCase)]
        private static partial Regex DailyIncomeRegex();

        [GeneratedRegex(@"\b(copy[\s-]*paste|form\s*filling|captcha\s*(typing|entry)|typing\s*work)\b.{0,45}\b(earn|income|guaranteed|lakhs?|₹\s*\d+)\b", RegexOptions.IgnoreCase)]
        private static partial Regex CopyPasteScamRegex();
    }
}
