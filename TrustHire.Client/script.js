(() => {
  "use strict";

  const app = document.querySelector("#app");
  const main = document.querySelector("#main-content");
  const footer = document.querySelector("#site-footer");
  const nav = document.querySelector(".primary-nav");
  const menuToggle = document.querySelector(".menu-toggle");
  const toastRegion = document.querySelector(".toast-region");

  const jobs = [
    { id: "design-intern", title: "Product Design Intern", company: "Fieldnotes Studio", initials: "F", logo: "", location: "Hybrid · Bengaluru", type: "Internship", salary: "₹18,000 / month", category: "Design", verified: true, fee: false, description: "Work alongside a small product team to research, prototype, and refine thoughtful digital experiences. This is an illustrative sample listing." },
    { id: "research-assistant", title: "Research Assistant", company: "Common Ground Labs", initials: "C", logo: "logo-sage", location: "Remote · India", type: "Part-time", salary: "₹12,000 / month", category: "Research", verified: false, fee: false, description: "Support a multidisciplinary team with literature reviews, data organisation, and interview research. Company verification has not been confirmed." },
    { id: "marketing-trainee", title: "Marketing Trainee", company: "Open Orchard", initials: "O", logo: "logo-sand", location: "On-site · Pune", type: "Full-time", salary: "₹3.6–4.2 LPA", category: "Marketing", verified: true, fee: true, description: "Assist with campaign planning, content coordination, and audience research. The sample listing discloses a registration fee; review carefully and do not pay to apply." },
    { id: "frontend-intern", title: "Frontend Developer Intern", company: "Morrow Works", initials: "M", logo: "logo-sage", location: "Hybrid · Mumbai", type: "Internship", salary: "₹20,000 / month", category: "Engineering", verified: true, fee: false, description: "Contribute to accessible interface components and learn from a collaborative engineering team. This is an illustrative sample listing." },
    { id: "people-coordinator", title: "People Operations Intern", company: "Kindred Collective", initials: "K", logo: "logo-sand", location: "Remote · India", type: "Internship", salary: "Not specified", category: "People", verified: false, fee: false, description: "Help coordinate onboarding and employee experience projects. Company verification has not been confirmed." }
  ];

  function emptyStudentResource() {
    return { status: "idle", data: null, error: "" };
  }

  function createStudentData() {
    return {
      profile: emptyStudentResource(),
      jobs: emptyStudentResource(),
      bookmarks: emptyStudentResource(),
      applications: emptyStudentResource(),
      analyses: emptyStudentResource(),
      reports: emptyStudentResource()
    };
  }

  function emptyRecruiterResource() {
    return { status: "idle", data: null, error: "" };
  }

  function createRecruiterData() {
    return {
      profile: emptyRecruiterResource(),
      companies: emptyRecruiterResource(),
      jobs: emptyRecruiterResource(),
      companyDetails: new Map(),
      verification: new Map(),
      jobDetails: new Map(),
      applicants: new Map(),
      applicantDetails: new Map()
    };
  }

  function emptyAdminResource() {
    return { status: "idle", data: null, error: "" };
  }

  function emptyAdminPageResource() {
    return {
      status: "idle",
      data: null,
      error: "",
      page: 1,
      pageSize: 20,
      totalCount: null
    };
  }

  function createAdminData() {
    return {
      dashboard: emptyAdminResource(),
      users: emptyAdminPageResource(),
      companies: emptyAdminResource(),
      jobs: emptyAdminPageResource(),
      suspicious: emptyAdminPageResource(),
      reports: emptyAdminPageResource(),
      analysisResults: emptyAdminPageResource(),
      riskFindings: emptyAdminPageResource(),
      applications: emptyAdminPageResource(),
      userDetails: new Map(),
      companyDetails: new Map(),
      jobDetails: new Map(),
      reportDetails: new Map(),
      analysisDetails: new Map(),
      riskFindingDetails: new Map(),
      applicationDetails: new Map()
    };
  }

  function createAdminFilters() {
    const pageFilter = () => ({ page: 1, pageSize: 20 });
    return {
      users: { ...pageFilter(), role: "", search: "" },
      companies: { status: "" },
      jobs: { ...pageFilter(), status: "", search: "" },
      suspicious: { ...pageFilter(), status: "", search: "" },
      reports: { ...pageFilter(), jobId: "", status: "", search: "" },
      analysisResults: { ...pageFilter(), jobId: "", riskLevel: "" },
      riskFindings: { ...pageFilter(), analysisId: "", ruleName: "" },
      applications: { ...pageFilter(), jobId: "", studentUserId: "", status: "", search: "" }
    };
  }

  const state = {
    saved: new Set(),
    dashboardMobileOpen: false,
    authUser: null,
    studentData: createStudentData(),
    studentRequestVersion: 0,
    studentPendingActions: new Set(),
    latestStudentAnalysis: null,
    studentAnalyzeDraft: null,
    studentReportDraft: null,
    recruiterData: createRecruiterData(),
    recruiterRequestVersion: 0,
    recruiterPendingActions: new Set(),
    recruiterActionErrors: new Map(),
    activeRecruiterCompanyId: null,
    recruiterCompanyFormMode: "view",
    activeRecruiterJobId: null,
    editingRecruiterJobId: null,
    adminData: createAdminData(),
    adminFilters: createAdminFilters(),
    adminRequestVersion: 0,
    adminResourceVersions: new Map(),
    adminPendingActions: new Set(),
    adminActionErrors: new Map(),
    studentJobsSearch: "",
    jobSearch: "",
    jobCategory: "All categories",
    jobLocation: "All locations",
    jobSalary: "Any salary",
    activeDashboardTab: "overview"
  };

  const BRAND_BARS_SVG = `<svg viewBox="0 0 32 32" fill="none"><rect x="7" y="14" width="4" height="10" rx="2" fill="currentColor"/><rect x="14" y="8" width="4" height="16" rx="2" fill="currentColor"/><rect x="21" y="12" width="4" height="12" rx="2" fill="currentColor"/></svg>`;

  const footerMarkup = `
    <div class="footer-top">
      <div class="footer-brand">
        <a class="brand" href="#/" aria-label="TrustHire home"><span class="brand-mark" aria-hidden="true">${BRAND_BARS_SVG}</span><span>trust<span class="brand-heavy">hire</span><i>.</i></span></a>
        <p>A more thoughtful way to find your next opportunity. Explore carefully, ask questions, and put your safety first.</p>
      </div>
      <div class="footer-links">
        <div class="footer-col"><strong>Explore</strong><a href="#/jobs">Browse jobs</a><a href="#/#how-it-works">How it works</a><a href="#/#safety">Trust &amp; safety</a></div>
        <div class="footer-col"><strong>Get started</strong><a href="#/signup">Create an account</a><a href="#/login">Log in</a><a href="#/signup">For recruiters</a></div>
        <div class="footer-col"><strong>TrustHire</strong><a href="#/#about">About us</a><a href="#/#safety">Trust &amp; safety</a><a href="#/jobs">Explore opportunities</a></div>
      </div>
    </div>
    <div class="footer-bottom"><p>© ${new Date().getFullYear()} TrustHire. A safer search starts with good questions.</p><p>Never pay a fee to apply for a job.</p></div>`;

  const iconMark = (letter, extraClass = "") =>
    `<span class="company-logo ${extraClass}" aria-hidden="true">${escapeHTML(letter)}</span>`;

  const SVG_ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 8.2 7 9.5 4-1.3 7-5 7-9.5V6l-7-3Z"/><path d="m9.5 12.2 1.8 1.8 3.7-3.8"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    alert: '<path d="M12 4 3.5 19h17L12 4Z"/><path d="M12 10v4"/><circle cx="12" cy="16.8" r=".7" fill="currentColor" stroke="none"/>',
    check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
    heart: '<path d="M12 20s-7-4.5-8.5-9.2A4.8 4.8 0 0 1 12 6.8a4.8 4.8 0 0 1 8.5 4C19 15.5 12 20 12 20Z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    bell: '<path d="M6.5 15.5V10a5.5 5.5 0 1 1 11 0v5.5L19 17H5l1.5-1.5Z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',
    building: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 20v-4h4v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    flag: '<path d="M5 4v17"/><path d="M5 5h11l-2 4 2 4H5"/>',
    fileCheck: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/><path d="m9 15 2 2 4-4"/>',
    activity: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/>',
    sparkle: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z"/>',
    bolt: '<path d="M13 2 4.5 13.5H12l-1 8.5L19.5 10.5H12L13 2Z"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16 19h5a4.5 4.5 0 0 0-3.8-4.4"/>',
    handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2l-1-1"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2l-4-4a3 3 0 0 0-4.2 0l-1.5 1.5a2.1 2.1 0 0 1-3-3L9 5.8a4 4 0 0 1 5.6 0L20 11"/><path d="m4 12 4.5 4.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".8" fill="currentColor" stroke="none"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    star: '<path d="m12 3 2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-4 5.6-.8L12 3Z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    mapPin: '<path d="M12 21s6-5.6 6-10.5a6 6 0 1 0-12 0C6 15.4 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.2"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    bars: '<path d="M5 19v-5M10 19V9M15 19v-7M20 19V5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3v4M16 3v4M3.5 9.5h17"/>',
    bookmark: '<path d="M6 4h12v16l-6-4-6 4V4Z"/>',
    lightbulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.2 1.5 1.3 2.4h5c.1-.9.6-1.8 1.3-2.4A6 6 0 0 0 12 3Z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7 7.5 5.5L19.5 7"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-3.5M4 4v4h4M4 13a8 8 0 0 0 14.5 3.5M20 20v-4h-4"/>'
  };

  function svgIcon(name, className = "ui-icon") {
    const body = SVG_ICONS[name] || SVG_ICONS.info;
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function isHttpUrl(value) {
    return typeof value === "string" && /^https?:\/\/\S+$/i.test(value);
  }

  function currentRoute() {
    const raw = window.location.hash.replace(/^#/, "") || "/";
    const [path, anchor = ""] = raw.split("#");
    return { path: path || "/", anchor };
  }

  function navigate(path, options = {}) {
    const target = path.startsWith("#") ? path : `#${path}`;
    if (window.location.hash === target) {
      render();
      return;
    }
    if (options.replace) window.history.replaceState(null, "", target);
    else window.location.hash = target;
  }

  function toast(message) {
    const element = document.createElement("div");
    element.className = "toast";
    element.setAttribute("role", "status");
    element.textContent = message;
    toastRegion.append(element);
    window.setTimeout(() => element.remove(), 3900);
  }

  function closeMenus() {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    document.querySelector(".dashboard-sidebar")?.classList.remove("open");
  }

  function headerActive(path, anchor = "") {
    document.querySelectorAll(".primary-nav a").forEach((link) => {
      const active = link.dataset.nav === "home" ? path === "/" && !anchor :
        link.dataset.nav === "jobs" ? path.startsWith("/jobs") :
          Boolean(link.dataset.section && path === "/" && anchor === link.dataset.section);
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function roleFromValue(role) {
    const roles = { student: "Student", recruiter: "Recruiter", admin: "Admin" };
    return roles[String(role || "").toLowerCase()] || null;
  }

  function dashboardPath(role) {
    return `/dashboard/${role.toLowerCase()}/overview`;
  }

  function resetStudentData() {
    state.studentRequestVersion += 1;
    state.studentData = createStudentData();
    state.studentJobsSearch = "";
    state.studentPendingActions.clear();
    state.latestStudentAnalysis = null;
    state.studentAnalyzeDraft = null;
    state.studentReportDraft = null;
  }

  function resetRecruiterData() {
    state.recruiterRequestVersion += 1;
    state.recruiterData = createRecruiterData();
    state.recruiterPendingActions.clear();
    state.recruiterActionErrors.clear();
    state.activeRecruiterCompanyId = null;
    state.recruiterCompanyFormMode = "view";
    state.activeRecruiterJobId = null;
    state.editingRecruiterJobId = null;
  }

  function resetAdminData() {
    state.adminRequestVersion += 1;
    state.adminData = createAdminData();
    state.adminFilters = createAdminFilters();
    state.adminResourceVersions.clear();
    state.adminPendingActions.clear();
    state.adminActionErrors.clear();
  }

  function expireStudentSession() {
    window.TrustHireApi.clearAccessToken();
    state.authUser = null;
    resetStudentData();
    document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.remove());
    navigate("/login", { replace: true });
    render();
    toast("Your Student session has expired. Please sign in again.");
  }

  function expireRecruiterSession() {
    window.TrustHireApi.clearAccessToken();
    state.authUser = null;
    resetRecruiterData();
    document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.remove());
    navigate("/login", { replace: true });
    render();
    toast("Your Recruiter session has expired. Please sign in again.");
  }

  function expireAdminSession() {
    window.TrustHireApi.clearAccessToken();
    state.authUser = null;
    resetAdminData();
    document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.remove());
    navigate("/login", { replace: true });
    render();
    toast("Your Admin session has expired. Please sign in again.");
  }

  function isStudentJob(value) {
    return value && Number.isInteger(value.jobId) &&
      typeof value.jobTitle === "string" &&
      typeof value.description === "string" &&
      typeof value.hasRegistrationFee === "boolean" &&
      typeof value.jobStatus === "string";
  }

  function isStudentAnalysis(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.analysisId) &&
      (value.jobId === null || Number.isInteger(value.jobId)) &&
      Number.isInteger(value.riskScore) &&
      typeof value.riskLevel === "string" &&
      Array.isArray(value.findings) &&
      Array.isArray(value.recommendations);
  }

  function isStudentReport(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.reportId) &&
      (value.jobId === null || Number.isInteger(value.jobId)) &&
      typeof value.reason === "string" &&
      typeof value.status === "string";
  }

  function isStudentResourceResponse(key, value) {
    if (key === "profile") {
      return value && typeof value === "object" && !Array.isArray(value) &&
        typeof value.fullName === "string" && typeof value.email === "string";
    }
    if (key === "jobs") return Array.isArray(value) && value.every(isStudentJob);
    if (key === "bookmarks") {
      return Array.isArray(value) && value.every((bookmark) =>
        bookmark && isStudentJob(bookmark.job));
    }
    if (key === "analyses") return Array.isArray(value) && value.every(isStudentAnalysis);
    if (key === "reports") return Array.isArray(value) && value.every(isStudentReport);
    return Array.isArray(value) && value.every((application) =>
      application && Number.isInteger(application.applicationId) &&
      typeof application.status === "string" && isStudentJob(application.job));
  }

  function isRecruiterProfile(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.userId) && typeof value.fullName === "string" &&
      typeof value.email === "string" &&
      (value.createdAt === null || typeof value.createdAt === "string");
  }

  function isRecruiterCompany(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.companyId) && typeof value.companyName === "string" &&
      typeof value.verificationStatus === "string" &&
      (value.officialDomain === null || typeof value.officialDomain === "string") &&
      (value.websiteUrl === null || typeof value.websiteUrl === "string");
  }

  function isRecruiterVerification(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.companyId) && typeof value.companyName === "string" &&
      typeof value.verificationStatus === "string";
  }

  function isRecruiterJob(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.jobId) && Number.isInteger(value.companyId) &&
      typeof value.companyName === "string" && typeof value.jobTitle === "string" &&
      typeof value.description === "string" && typeof value.hasRegistrationFee === "boolean" &&
      typeof value.jobStatus === "string" &&
      (value.recruiterEmail === null || typeof value.recruiterEmail === "string") &&
      (value.applicationUrl === null || typeof value.applicationUrl === "string") &&
      (value.salary === null || (typeof value.salary === "number" && Number.isFinite(value.salary))) &&
      (value.createdAt === null || typeof value.createdAt === "string");
  }

  function isRecruiterApplicant(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.applicationId) && Number.isInteger(value.jobId) &&
      typeof value.jobTitle === "string" && typeof value.studentFullName === "string" &&
      typeof value.studentEmail === "string" && typeof value.appliedAt === "string" &&
      typeof value.status === "string";
  }

  function isRecruiterResourceResponse(key, value) {
    if (key === "profile") return isRecruiterProfile(value);
    if (key === "companies") return Array.isArray(value) && value.every(isRecruiterCompany);
    if (key === "jobs") return Array.isArray(value) && value.every(isRecruiterJob);
    if (key === "companyDetails") return isRecruiterCompany(value);
    if (key === "verification") return isRecruiterVerification(value);
    if (key === "jobDetails") return isRecruiterJob(value);
    if (key === "applicants") return Array.isArray(value) && value.every(isRecruiterApplicant);
    return isRecruiterApplicant(value);
  }

  async function loadRecruiterResource(key, requestVersion) {
    const endpoints = {
      profile: "/api/recruiter/profile",
      companies: "/api/recruiter/companies",
      jobs: "/api/recruiter/jobs"
    };

    try {
      const response = await window.TrustHireApi.get(endpoints[key]);
      if (requestVersion !== state.recruiterRequestVersion) return;
      if (!isRecruiterResourceResponse(key, response)) {
        throw new Error(`The Recruiter ${key} endpoint returned data in an unexpected format.`);
      }
      state.recruiterData[key] = { status: "loaded", data: response, error: "" };
    } catch (error) {
      if (requestVersion !== state.recruiterRequestVersion) return;
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      state.recruiterData[key] = {
        status: "error",
        data: null,
        error: error?.message || `Unable to load Recruiter ${key}.`
      };
    }

    if (requestVersion === state.recruiterRequestVersion && state.authUser?.role === "Recruiter") {
      render();
    }
  }

  function ensureRecruiterResource(key) {
    const resource = state.recruiterData[key];
    if (!resource || resource.status !== "idle" || state.authUser?.role !== "Recruiter") return;
    resource.status = "loading";
    loadRecruiterResource(key, state.recruiterRequestVersion);
  }

  function recruiterEndpointForMapResource(key, id) {
    const paths = {
      companyDetails: `/api/recruiter/companies/${id}`,
      verification: `/api/recruiter/companies/${id}/verification`,
      jobDetails: `/api/recruiter/jobs/${id}`,
      applicants: `/api/recruiter/jobs/${id}/applications`,
      applicantDetails: `/api/recruiter/applications/${id}`
    };
    return paths[key];
  }

  async function loadRecruiterMapResource(key, id, requestVersion) {
    try {
      const response = await window.TrustHireApi.get(recruiterEndpointForMapResource(key, id));
      if (requestVersion !== state.recruiterRequestVersion) return;
      if (!isRecruiterResourceResponse(key, response)) {
        throw new Error(`The Recruiter ${key} endpoint returned data in an unexpected format.`);
      }
      state.recruiterData[key].set(id, { status: "loaded", data: response, error: "" });
    } catch (error) {
      if (requestVersion !== state.recruiterRequestVersion) return;
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      state.recruiterData[key].set(id, {
        status: "error",
        data: null,
        error: error?.message || `Unable to load Recruiter ${key}.`
      });
    }

    if (requestVersion === state.recruiterRequestVersion && state.authUser?.role === "Recruiter") {
      render();
    }
  }

  function ensureRecruiterMapResource(key, id) {
    if (!Number.isInteger(id) || id < 1 || state.authUser?.role !== "Recruiter") return;
    const resources = state.recruiterData[key];
    let resource = resources.get(id);
    if (!resource) {
      resource = emptyRecruiterResource();
      resources.set(id, resource);
    }
    if (resource.status !== "idle") return;
    resource.status = "loading";
    loadRecruiterMapResource(key, id, state.recruiterRequestVersion);
  }

  function selectedRecruiterCompanyId() {
    const companies = state.recruiterData.companies;
    if (companies.status !== "loaded" || !companies.data.length) return null;
    const selected = companies.data.find((company) => company.companyId === state.activeRecruiterCompanyId);
    if (selected) return selected.companyId;
    state.activeRecruiterCompanyId = companies.data[0].companyId;
    return state.activeRecruiterCompanyId;
  }

  function selectedRecruiterJobId() {
    const jobs = state.recruiterData.jobs;
    if (jobs.status !== "loaded" || !jobs.data.length) return null;
    const selected = jobs.data.find((job) => job.jobId === state.activeRecruiterJobId);
    if (selected) return selected.jobId;
    state.activeRecruiterJobId = jobs.data[0].jobId;
    return state.activeRecruiterJobId;
  }

  function ensureRecruiterRouteResources(path, tab) {
    if (state.authUser?.role !== "Recruiter" || !path.startsWith("/dashboard/recruiter")) return;
    ensureRecruiterResource("profile");
    if (["overview", "jobs", "post-job", "applicants"].includes(tab)) ensureRecruiterResource("jobs");
    if (["overview", "jobs", "post-job", "company"].includes(tab)) ensureRecruiterResource("companies");

    if (tab === "company" && state.recruiterData.companies.status === "loaded") {
      const companyId = selectedRecruiterCompanyId();
      if (companyId) {
        ensureRecruiterMapResource("companyDetails", companyId);
        ensureRecruiterMapResource("verification", companyId);
      }
    }
    if (tab === "post-job" && state.editingRecruiterJobId) {
      ensureRecruiterMapResource("jobDetails", state.editingRecruiterJobId);
    }
    if (tab === "applicants" && state.recruiterData.jobs.status === "loaded") {
      const jobId = selectedRecruiterJobId();
      if (jobId) ensureRecruiterMapResource("applicants", jobId);
    }
  }

  function isAdminUser(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.userId) && typeof value.fullName === "string" &&
      typeof value.email === "string" && typeof value.role === "string" &&
      typeof value.isActive === "boolean" &&
      (value.createdAt === null || typeof value.createdAt === "string");
  }

  function isAdminCompany(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.companyId) && typeof value.companyName === "string" &&
      typeof value.verificationStatus === "string" &&
      (value.officialDomain === null || typeof value.officialDomain === "string") &&
      (value.websiteUrl === null || typeof value.websiteUrl === "string");
  }

  function isAdminJobCompany(value) {
    return value === null || (value && typeof value === "object" &&
      Number.isInteger(value.companyId) && typeof value.companyName === "string" &&
      typeof value.verificationStatus === "string");
  }

  function isAdminJob(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.jobId) &&
      (value.userId === null || Number.isInteger(value.userId)) &&
      (value.companyId === null || Number.isInteger(value.companyId)) &&
      typeof value.jobTitle === "string" && typeof value.description === "string" &&
      (value.recruiterEmail === null || typeof value.recruiterEmail === "string") &&
      (value.applicationUrl === null || typeof value.applicationUrl === "string") &&
      isAdminJobCompany(value.company) &&
      (value.salary === null || (typeof value.salary === "number" && Number.isFinite(value.salary))) &&
      typeof value.hasRegistrationFee === "boolean" &&
      typeof value.hasRegistrationFeeWarning === "boolean" &&
      typeof value.isSuspicious === "boolean" &&
      Array.isArray(value.suspiciousReasons) &&
      value.suspiciousReasons.every((reason) => typeof reason === "string") &&
      (value.createdAt === null || typeof value.createdAt === "string") &&
      typeof value.jobStatus === "string";
  }

  function isAdminReport(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.reportId) &&
      (value.jobId === null || Number.isInteger(value.jobId)) &&
      Number.isInteger(value.userId) && typeof value.reason === "string" &&
      (value.description === null || typeof value.description === "string") &&
      typeof value.status === "string" &&
      (value.createdAt === null || typeof value.createdAt === "string");
  }

  function isAdminAnalysis(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.analysisId) &&
      (value.jobId === null || Number.isInteger(value.jobId)) &&
      Number.isInteger(value.riskScore) && typeof value.riskLevel === "string" &&
      (value.analyzedAt === null || typeof value.analyzedAt === "string");
  }

  function isAdminRiskFinding(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.findingId) && Number.isInteger(value.analysisId) &&
      typeof value.ruleName === "string" && Number.isInteger(value.points) &&
      typeof value.explanation === "string";
  }

  function isAdminApplication(value) {
    return value && typeof value === "object" && !Array.isArray(value) &&
      Number.isInteger(value.applicationId) && Number.isInteger(value.jobId) &&
      typeof value.jobTitle === "string" && Number.isInteger(value.studentUserId) &&
      typeof value.appliedAt === "string" && typeof value.status === "string";
  }

  function isAdminResponse(key, value) {
    if (key === "dashboard") {
      return value && Number.isInteger(value.totalJobs) &&
        Number.isInteger(value.totalCompanies) &&
        Number.isInteger(value.verifiedCompanies) &&
        Number.isInteger(value.pendingCompanies) &&
        Number.isInteger(value.suspiciousJobs);
    }
    if (key === "users" || key === "userDetails") {
      return key === "users" ? Array.isArray(value) && value.every(isAdminUser) : isAdminUser(value);
    }
    if (key === "companies" || key === "companyDetails") {
      return key === "companies" ? Array.isArray(value) && value.every(isAdminCompany) : isAdminCompany(value);
    }
    if (key === "jobs" || key === "suspicious" || key === "jobDetails") {
      return key === "jobDetails" ? isAdminJob(value) : Array.isArray(value) && value.every(isAdminJob);
    }
    if (key === "reports" || key === "reportDetails") {
      return key === "reportDetails" ? isAdminReport(value) : Array.isArray(value) && value.every(isAdminReport);
    }
    if (key === "analysisResults" || key === "analysisDetails") {
      return key === "analysisDetails" ? isAdminAnalysis(value) : Array.isArray(value) && value.every(isAdminAnalysis);
    }
    if (key === "riskFindings" || key === "riskFindingDetails") {
      return key === "riskFindingDetails" ? isAdminRiskFinding(value) : Array.isArray(value) && value.every(isAdminRiskFinding);
    }
    if (key === "applications" || key === "applicationDetails") {
      return key === "applicationDetails" ? isAdminApplication(value) : Array.isArray(value) && value.every(isAdminApplication);
    }
    return false;
  }

  function adminQueryString(filters) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) query.set(key, String(value));
    });
    const serialized = query.toString();
    return serialized ? `?${serialized}` : "";
  }

  function adminPageEndpoint(key) {
    const endpoints = {
      users: "/api/admin/users",
      jobs: "/api/admin/jobs",
      suspicious: "/api/admin/jobs/suspicious",
      reports: "/api/admin/reports",
      analysisResults: "/api/admin/analysis-results",
      riskFindings: "/api/admin/risk-findings",
      applications: "/api/admin/applications"
    };
    return `${endpoints[key]}${adminQueryString(state.adminFilters[key])}`;
  }

  function parseAdminPaginationHeader(headers, name) {
    const raw = headers?.get?.(name);
    if (raw === null || raw === undefined || !/^\d+$/.test(raw)) return null;
    const value = Number(raw);
    return Number.isSafeInteger(value) ? value : null;
  }

  function beginAdminResourceRequest(key) {
    const version = (state.adminResourceVersions.get(key) || 0) + 1;
    state.adminResourceVersions.set(key, version);
    return version;
  }

  function isCurrentAdminResourceRequest(key, requestVersion, resourceVersion) {
    return requestVersion === state.adminRequestVersion &&
      resourceVersion === state.adminResourceVersions.get(key);
  }

  async function loadAdminPage(key, requestVersion, resourceVersion) {
    const requestedPage = state.adminFilters[key].page;
    const requestedPageSize = state.adminFilters[key].pageSize;
    try {
      const response = await window.TrustHireApi.getWithMetadata(adminPageEndpoint(key));
      if (!isCurrentAdminResourceRequest(key, requestVersion, resourceVersion)) return;
      if (!response || !isAdminResponse(key, response.data)) {
        throw new Error(`The Admin ${key} endpoint returned data in an unexpected format.`);
      }
      const page = parseAdminPaginationHeader(response.headers, "X-Page") ?? requestedPage;
      const pageSize = parseAdminPaginationHeader(response.headers, "X-Page-Size") ?? requestedPageSize;
      const totalCount = parseAdminPaginationHeader(response.headers, "X-Total-Count");
      state.adminData[key] = {
        status: "loaded",
        data: response.data,
        error: "",
        page,
        pageSize,
        totalCount
      };
      state.adminFilters[key].page = page;
      state.adminFilters[key].pageSize = pageSize;
    } catch (error) {
      if (!isCurrentAdminResourceRequest(key, requestVersion, resourceVersion)) return;
      if (error?.status === 401) {
        expireAdminSession();
        return;
      }
      state.adminData[key] = { ...emptyAdminPageResource(), status: "error", error: error?.message || `Unable to load Admin ${key}.` };
    }

    if (isCurrentAdminResourceRequest(key, requestVersion, resourceVersion) &&
        state.authUser?.role === "Admin") render();
  }

  function ensureAdminPage(key) {
    const resource = state.adminData[key];
    if (!resource || resource.status !== "idle" || state.authUser?.role !== "Admin") return;
    resource.status = "loading";
    loadAdminPage(key, state.adminRequestVersion, beginAdminResourceRequest(key));
  }

  async function loadAdminDashboard(requestVersion, resourceVersion) {
    try {
      const countOptions = { page: 1, pageSize: 1 };
      const [dashboard, users, recruiters, pendingJobs] = await Promise.all([
        window.TrustHireApi.get("/api/admin/dashboard"),
        window.TrustHireApi.getWithMetadata(`/api/admin/users${adminQueryString(countOptions)}`),
        window.TrustHireApi.getWithMetadata(`/api/admin/users${adminQueryString({ ...countOptions, role: "Recruiter" })}`),
        window.TrustHireApi.getWithMetadata(`/api/admin/jobs${adminQueryString({ ...countOptions, status: "Pending" })}`)
      ]);
      if (!isCurrentAdminResourceRequest("dashboard", requestVersion, resourceVersion)) return;
      if (!isAdminResponse("dashboard", dashboard) ||
          !isAdminResponse("users", users?.data) ||
          !isAdminResponse("users", recruiters?.data) ||
          !isAdminResponse("jobs", pendingJobs?.data)) {
        throw new Error("The Admin dashboard endpoint returned data in an unexpected format.");
      }
      state.adminData.dashboard = {
        status: "loaded",
        data: {
          ...dashboard,
          totalUsers: parseAdminPaginationHeader(users.headers, "X-Total-Count"),
          totalRecruiters: parseAdminPaginationHeader(recruiters.headers, "X-Total-Count"),
          pendingJobs: parseAdminPaginationHeader(pendingJobs.headers, "X-Total-Count")
        },
        error: ""
      };
    } catch (error) {
      if (!isCurrentAdminResourceRequest("dashboard", requestVersion, resourceVersion)) return;
      if (error?.status === 401) {
        expireAdminSession();
        return;
      }
      state.adminData.dashboard = { status: "error", data: null, error: error?.message || "Unable to load Admin dashboard statistics." };
    }
    if (isCurrentAdminResourceRequest("dashboard", requestVersion, resourceVersion) &&
        state.authUser?.role === "Admin") render();
  }

  function ensureAdminDashboard() {
    const resource = state.adminData.dashboard;
    if (resource.status !== "idle" || state.authUser?.role !== "Admin") return;
    resource.status = "loading";
    loadAdminDashboard(state.adminRequestVersion, beginAdminResourceRequest("dashboard"));
  }

  async function loadAdminCompanies(requestVersion, resourceVersion) {
    const query = adminQueryString(state.adminFilters.companies);
    try {
      const companies = await window.TrustHireApi.get(`/api/admin/companies${query}`);
      if (!isCurrentAdminResourceRequest("companies", requestVersion, resourceVersion)) return;
      if (!isAdminResponse("companies", companies)) {
        throw new Error("The Admin companies endpoint returned data in an unexpected format.");
      }
      state.adminData.companies = { status: "loaded", data: companies, error: "" };
    } catch (error) {
      if (!isCurrentAdminResourceRequest("companies", requestVersion, resourceVersion)) return;
      if (error?.status === 401) {
        expireAdminSession();
        return;
      }
      state.adminData.companies = { status: "error", data: null, error: error?.message || "Unable to load companies." };
    }
    if (isCurrentAdminResourceRequest("companies", requestVersion, resourceVersion) &&
        state.authUser?.role === "Admin") render();
  }

  function ensureAdminCompanies() {
    if (state.adminData.companies.status !== "idle" || state.authUser?.role !== "Admin") return;
    state.adminData.companies.status = "loading";
    loadAdminCompanies(state.adminRequestVersion, beginAdminResourceRequest("companies"));
  }

  function adminDetailEndpoint(type, id) {
    const endpoints = {
      user: `/api/admin/users/${id}`,
      company: `/api/admin/companies/${id}`,
      job: `/api/admin/jobs/${id}`,
      report: `/api/admin/reports/${id}`,
      analysis: `/api/admin/analysis-results/${id}`,
      finding: `/api/admin/risk-findings/${id}`,
      application: `/api/admin/applications/${id}`
    };
    return endpoints[type];
  }

  function adminDetailResourceKey(type) {
    const keys = {
      user: "userDetails",
      company: "companyDetails",
      job: "jobDetails",
      report: "reportDetails",
      analysis: "analysisDetails",
      finding: "riskFindingDetails",
      application: "applicationDetails"
    };
    return keys[type];
  }

  async function showAdminDetail(type, id) {
    if (!Number.isInteger(id) || id < 1 || !adminDetailEndpoint(type, id)) return;
    document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.remove());
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="admin-detail-title"><button class="modal-close" type="button" data-close-modal aria-label="Close record details">×</button><div data-admin-detail-content><div class="empty-state" role="status"><strong>Loading record details…</strong>Please wait.</div></div></section>`;
    document.body.append(modal);
    modal.querySelector(".modal-close").focus();
    const requestVersion = state.adminRequestVersion;
    const resourceKey = adminDetailResourceKey(type);
    try {
      const response = await window.TrustHireApi.get(adminDetailEndpoint(type, id));
      if (requestVersion !== state.adminRequestVersion || !modal.isConnected) return;
      if (!isAdminResponse(resourceKey, response)) {
        throw new Error(`The Admin ${type} details endpoint returned data in an unexpected format.`);
      }
      state.adminData[resourceKey].set(id, { status: "loaded", data: response, error: "" });
      modal.querySelector("[data-admin-detail-content]").innerHTML = adminDetailMarkup(type, response);
    } catch (error) {
      if (requestVersion !== state.adminRequestVersion || !modal.isConnected) return;
      if (error?.status === 401) {
        expireAdminSession();
        return;
      }
      modal.querySelector("[data-admin-detail-content]").innerHTML =
        `<div class="empty-state" role="alert"><strong>Unable to load record details.</strong>${escapeHTML(error?.message || "Please try again.")}<br><button class="button button-secondary button-small" type="button" data-admin-detail-retry="${escapeHTML(type)}" data-admin-id="${id}">Try again</button></div>`;
    }
  }

  function ensureAdminRouteResources(path, tab) {
    if (state.authUser?.role !== "Admin" || !path.startsWith("/dashboard/admin")) return;
    if (tab === "overview") ensureAdminDashboard();
    else if (tab === "users") ensureAdminPage("users");
    else if (tab === "companies") ensureAdminCompanies();
    else if (tab === "listings") ensureAdminPage("jobs");
    else if (tab === "suspicious") ensureAdminPage("suspicious");
    else if (tab === "reports") ensureAdminPage("reports");
    else if (tab === "analysis") ensureAdminPage("analysisResults");
    else if (tab === "risks") ensureAdminPage("riskFindings");
    else if (tab === "applications") ensureAdminPage("applications");
  }

  function retryAdminResource(key) {
    if (key === "dashboard") {
      state.adminData.dashboard = emptyAdminResource();
      ensureAdminDashboard();
    } else if (key === "companies") {
      state.adminData.companies = emptyAdminResource();
      ensureAdminCompanies();
    } else if (Object.prototype.hasOwnProperty.call(state.adminData, key)) {
      state.adminData[key] = emptyAdminPageResource();
      ensureAdminPage(key);
    }
    render();
  }

  function changeAdminPage(key, requestedPage) {
    const resource = state.adminData[key];
    if (!resource || resource.status !== "loaded" || !Number.isInteger(requestedPage) ||
        requestedPage < 1 || state.authUser?.role !== "Admin") return;
    state.adminFilters[key].page = requestedPage;
    state.adminData[key] = emptyAdminPageResource();
    ensureAdminPage(key);
    render();
  }

  function applyAdminFilters(form) {
    const key = form.dataset.adminFilter;
    const allowedKeys = {
      users: ["role", "search"],
      companies: ["status"],
      jobs: ["status", "search"],
      suspicious: ["status", "search"],
      reports: ["jobId", "status", "search"],
      analysisResults: ["jobId", "riskLevel"],
      riskFindings: ["analysisId", "ruleName"],
      applications: ["jobId", "studentUserId", "status", "search"]
    };
    if (!Object.prototype.hasOwnProperty.call(allowedKeys, key) ||
        !Object.prototype.hasOwnProperty.call(state.adminFilters, key)) return;
    const values = new FormData(form);
    const nextFilters = { ...state.adminFilters[key], page: 1 };
    for (const field of allowedKeys[key]) {
      const value = String(values.get(field) || "").trim();
      if (["jobId", "analysisId", "studentUserId"].includes(field) && value !== "") {
        const numeric = Number(value);
        if (!Number.isSafeInteger(numeric) || numeric < 1 || numeric > 2147483647) {
          form.querySelector(`[name="${field}"]`)?.focus();
          toast("Enter a valid positive ID to filter this list.");
          return;
        }
        nextFilters[field] = numeric;
      } else {
        nextFilters[field] = value;
      }
    }

    state.adminFilters[key] = nextFilters;
    if (key === "companies") {
      state.adminData.companies = emptyAdminResource();
      ensureAdminCompanies();
    } else {
      state.adminData[key] = emptyAdminPageResource();
      ensureAdminPage(key);
    }
    render();
  }

  async function performAdminAction(action, id) {
    const actions = {
      "suspend-user": {
        path: `/api/admin/users/${id}/suspend`,
        prompt: "Suspend this user? They will lose access until an administrator activates the account.",
        resource: "users",
        message: "User suspended."
      },
      "activate-user": {
        path: `/api/admin/users/${id}/activate`,
        prompt: "Activate this user account?",
        resource: "users",
        message: "User activated."
      },
      "verify-company": {
        path: `/api/admin/companies/${id}/verify`,
        prompt: "Confirm company verification? Only proceed after reviewing the available evidence.",
        resource: "companies",
        message: "Company verification status updated."
      },
      "reject-company": {
        path: `/api/admin/companies/${id}/reject`,
        prompt: "Reject this company's pending verification request?",
        resource: "companies",
        message: "Company verification request rejected."
      },
      "approve-job": {
        path: `/api/admin/jobs/${id}/approve`,
        prompt: "Approve this job listing? Confirm that its details meet TrustHire review requirements.",
        resource: "jobs",
        message: "Job listing approved."
      },
      "reject-job": {
        path: `/api/admin/jobs/${id}/reject`,
        prompt: "Reject this job listing?",
        resource: "jobs",
        message: "Job listing rejected."
      }
    };
    const config = actions[action];
    if (!config || !Number.isInteger(id) || id < 1 || state.authUser?.role !== "Admin") return;
    const actionKey = `${action}:${id}`;
    if (state.adminPendingActions.has(actionKey) || !window.confirm(config.prompt)) return;

    state.adminPendingActions.add(actionKey);
    state.adminActionErrors.delete(actionKey);
    render();
    try {
      await window.TrustHireApi.put(config.path);
      state.adminData[config.resource] = config.resource === "companies"
        ? emptyAdminResource()
        : emptyAdminPageResource();
      state.adminData.dashboard = emptyAdminResource();
      toast(config.message);
    } catch (error) {
      if (error?.status === 401) {
        expireAdminSession();
        return;
      }
      state.adminActionErrors.set(actionKey, error?.message || "Unable to complete this Admin action.");
    } finally {
      state.adminPendingActions.delete(actionKey);
      if (state.authUser?.role === "Admin") render();
    }
  }

  async function loadStudentResource(key, requestVersion) {
    const endpoints = {
      profile: "/api/student/profile",
      jobs: "/api/student/jobs",
      bookmarks: "/api/student/bookmarks",
      applications: "/api/student/applications",
      analyses: "/api/student/analyses",
      reports: "/api/student/reports"
    };

    try {
      const response = await window.TrustHireApi.get(endpoints[key]);
      if (requestVersion !== state.studentRequestVersion) return;
      if (!isStudentResourceResponse(key, response)) {
        throw new Error(`The Student ${key} endpoint returned data in an unexpected format.`);
      }
      state.studentData[key] = { status: "loaded", data: response, error: "" };
    } catch (error) {
      if (requestVersion !== state.studentRequestVersion) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      state.studentData[key] = {
        status: "error",
        data: null,
        error: error?.message || `Unable to load Student ${key}.`
      };
    }

    if (requestVersion === state.studentRequestVersion && state.authUser?.role === "Student") {
      render();
    }
  }

  function ensureStudentResource(key) {
    const resource = state.studentData[key];
    if (!resource || resource.status !== "idle" || state.authUser?.role !== "Student") return;
    resource.status = "loading";
    loadStudentResource(key, state.studentRequestVersion);
  }

  function ensureStudentResources(keys) {
    keys.forEach(ensureStudentResource);
  }

  function studentResourcesForRoute(path, tab) {
    if (path === "/") return [];
    if (path === "/jobs") return ["jobs", "bookmarks", "applications"];
    if (path === "/dashboard/student/overview") {
      return ["profile", "jobs", "bookmarks", "applications", "analyses", "reports"];
    }
    if (path === "/dashboard/student/saved") return ["bookmarks", "applications"];
    if (path === "/dashboard/student/applications") return ["applications"];
    if (path === "/dashboard/student/analyze") return ["analyses", "reports"];
    if (path === "/dashboard/student/report") return ["reports", "jobs"];
    if (path === "/dashboard/student/profile") return ["profile"];
    if (path.startsWith("/dashboard/student")) {
      if (tab === "saved") return ["bookmarks", "applications"];
      if (tab === "applications") return ["applications"];
      if (tab === "analyze") return ["analyses", "reports"];
      if (tab === "report") return ["reports", "jobs"];
      if (tab === "profile") return ["profile"];
      return ["profile", "jobs", "bookmarks", "applications", "analyses", "reports"];
    }
    return [];
  }

  function updateHeaderActions() {
    const actions = document.querySelector(".header-actions");
    if (!state.authUser) {
      actions.innerHTML = `<a class="button button-quiet button-small" href="#/login">Log in</a><a class="button button-primary button-small" href="#/signup">Get started <span aria-hidden="true">↗</span></a>`;
      return;
    }

    actions.innerHTML = `<a class="button button-quiet button-small" href="#${dashboardPath(state.authUser.role)}">Dashboard</a><button class="button button-primary button-small" type="button" data-logout>Log out</button>`;
  }

  function render() {
    closeMenus();
    const { path, anchor } = currentRoute();

    if (path === "/jobs" || path.startsWith("/dashboard/")) {
      const requestedRole = path === "/jobs" ? "Student" : roleFromValue(path.split("/")[2]);
      if (!state.authUser) {
        navigate("/login", { replace: true });
        render();
        toast(path === "/jobs" ? "Please log in as a Student to browse approved jobs." : "Please log in to access your dashboard.");
        return;
      }
      if (!requestedRole || requestedRole !== state.authUser.role) {
        navigate(dashboardPath(state.authUser.role), { replace: true });
        render();
        toast(path === "/jobs"
          ? "Approved job listings are available to Student accounts."
          : "That dashboard is not available for your account. Showing your workspace instead.");
        return;
      }
    }

    headerActive(path, anchor);
    updateHeaderActions();
    document.body.classList.toggle("dashboard-view", path.startsWith("/dashboard/"));
    document.body.classList.toggle("jobs-view", path === "/jobs");

    const studentTab = path.startsWith("/dashboard/student/")
      ? path.split("/")[3] || "overview"
      : "overview";
    if (state.authUser?.role === "Student") {
      ensureStudentResources(studentResourcesForRoute(path, studentTab));
    }
    if (state.authUser?.role === "Recruiter") {
      const recruiterTab = path.startsWith("/dashboard/recruiter/")
        ? path.split("/")[3] || "overview"
        : "overview";
      ensureRecruiterRouteResources(path, recruiterTab);
    }
    if (state.authUser?.role === "Admin") {
      const adminTab = path.startsWith("/dashboard/admin/")
        ? path.split("/")[3] || "overview"
        : "overview";
      ensureAdminRouteResources(path, adminTab);
    }

    if (path === "/") {
      main.innerHTML = landingPage();
      footer.className = "site-footer";
      footer.innerHTML = footerMarkup;
    } else if (path === "/login" || path === "/signup") {
      window.TrustHireApi.warmUp?.();
      main.innerHTML = authPage(path === "/signup" ? "signup" : "login");
      footer.className = "site-footer auth-footer";
      footer.innerHTML = `<div class="footer-bottom"><p>© ${new Date().getFullYear()} TrustHire</p><p>Never pay a fee to apply for a job.</p></div>`;
    } else if (path === "/jobs") {
      main.innerHTML = jobsPage();
      renderStudentJobs();
      footer.className = "site-footer";
      footer.innerHTML = footerMarkup;
    } else if (path.startsWith("/dashboard/")) {
      const [, , role, tab = "overview"] = path.split("/");
      if (["student", "recruiter", "admin"].includes(role)) {
        state.activeDashboardTab = tab;
        main.innerHTML = dashboardPage(role, tab);
        footer.className = "site-footer dashboard-footer";
        footer.innerHTML = role === "student"
          ? `<div class="footer-bottom"><p>TrustHire Student workspace</p><p>Connected data · Other features remain preview-only.</p></div>`
          : role === "recruiter"
            ? `<div class="footer-bottom"><p>TrustHire Recruiter workspace</p><p>Recruiter services connected · Notifications remain illustrative.</p></div>`
            : role === "admin"
              ? `<div class="footer-bottom"><p>TrustHire Admin workspace</p><p>Administrative data and review actions are API-connected.</p></div>`
          : `<div class="footer-bottom"><p>TrustHire dashboard · Illustrative content only</p><p>Dashboard services are not connected.</p></div>`;
      } else {
        renderNotFound();
      }

    } else {
      renderNotFound();
    }

    if (anchor) {
      requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth" }));
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    refreshOpenStudentJobDetails();
  }

  function landingPage() {
    const miniAvatars = `<span class="mini-avatar-stack" aria-hidden="true"><img src="assets/avatar-1.jpg" alt=""><img src="assets/avatar-2.jpg" alt=""><span class="mini-avatar-badge">${svgIcon("check")}</span></span>`;
    const categories = [
      ["Technology", "engineering", "cat-blue", "layers"],
      ["Design", "design", "cat-sand", "sparkle"],
      ["Marketing", "marketing", "cat-peach", "flag"],
      ["Operations", "operations", "cat-sage", "briefcase"],
      ["Finance", "analyst", "cat-mint", "activity"],
      ["Remote", "remote", "cat-sky", "home"]
    ];
    return `
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="hero-pill"><b aria-hidden="true">${svgIcon("shield")}</b> Verified companies · 100% free platform</span>
            <h1 id="hero-title">Find opportunities.<br>Build your future.<br><em class="brush-underline">Stay protected.<svg viewBox="0 0 280 14" fill="none" preserveAspectRatio="none" aria-hidden="true"><path d="M3 10C72 3.5 198 2.5 277 8.5" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg></em></h1>
            <p>Discover genuine career opportunities with TrustHire. We help students connect with verified recruiters and make safer career decisions.</p>
            <form class="hero-search-bar" data-hero-search role="search">
              <label class="hero-search-field"><span class="sr-only">Search job title or company</span><span class="hero-search-icon" aria-hidden="true">${svgIcon("search")}</span><input type="search" name="q" value="${escapeHTML(state.studentJobsSearch)}" placeholder="Job title, company, or keyword"></label>
              <button class="button button-primary hero-search-btn" type="submit">Explore jobs <span aria-hidden="true">→</span></button>
            </form>
            <div class="hero-actions">
              <a class="button button-secondary button-pill hero-join-btn" href="#/signup">Join TrustHire <span aria-hidden="true">→</span></a>
              <div class="hero-note-pill">
                <div class="avatar-stack" aria-hidden="true"><img src="assets/avatar-1.jpg" alt=""><img src="assets/avatar-2.jpg" alt=""><span class="avatar-badge">${svgIcon("check")}</span></div>
                <span><em>Built for a safer student hiring</em></span>
              </div>
            </div>
          </div>
          <div class="hero-art" role="img" aria-label="Smiling Indian graduate holding a laptop surrounded by TrustHire verification signals">
            <div class="hero-blob" aria-hidden="true"></div>
            <span class="hero-sparkle one" aria-hidden="true">✦</span>
            <span class="hero-sparkle two" aria-hidden="true">✦</span>
            <div class="hero-visual-frame">
              <img class="hero-illustration" src="assets/hero-portrait.jpg" alt="Young woman working at a modern office desk with a laptop and notebook" width="460" height="460">
            </div>
            <div class="floating-card trusted">
              <span class="floating-check" aria-hidden="true">${svgIcon("briefcase")}</span>
              <div><strong>Verified Companies</strong><small>Checked before approval</small>${miniAvatars}</div>
            </div>
            <div class="floating-card growth">
              <span class="floating-check" aria-hidden="true">${svgIcon("shield")}</span>
              <div><strong>₹0 Fee Policy</strong><small>Zero-fee screening</small><div class="mini-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div></div>
            </div>
            <div class="floating-card match">
              <span class="floating-check" aria-hidden="true">${svgIcon("user")}</span>
              <div><strong>Student-First</strong><small>Transparent disclosures</small>${miniAvatars}</div>
            </div>
          </div>
        </div>
        <div class="hero-trust-strip" aria-label="TrustHire guarantees">
          <div class="trust-strip-item"><span class="trust-strip-icon">${svgIcon("shield")}</span><span><strong>100% Verified</strong><small>Companies</small></span></div>
          <div class="trust-strip-item"><span class="trust-strip-icon">${svgIcon("users")}</span><span><strong>Student-First</strong><small>Approach</small></span></div>
          <div class="trust-strip-item"><span class="trust-strip-icon">${svgIcon("bolt")}</span><span><strong>Safe &amp; Secure</strong><small>Platform</small></span></div>
          <div class="trust-strip-item"><span class="trust-strip-icon">${svgIcon("handshake")}</span><span><strong>Career Growth</strong><small>Support</small></span></div>
        </div>
        <svg class="hero-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44C340 8 710 66 1120 34C1280 21 1380 12 1440 16V70H0Z" fill="#a26c3b" opacity=".28"/><path d="M0 54C380 22 860 72 1440 28V70H0Z" fill="#8e5a2b" opacity=".92"/></svg>
      </section>
      <section class="section" id="how-it-works">
        <div class="section-heading"><span class="eyebrow">A clearer path forward</span><h2>Good opportunities.<br>Better informed choices.</h2><p>Job searching is a big step. TrustHire puts useful information and practical safety reminders along the way.</p></div>
        <div class="steps-grid">
          <article class="step-card"><div class="step-head"><span class="step-number">STEP 01</span><div class="step-icon" aria-hidden="true">${svgIcon("search")}</div></div><div class="step-media"><img src="assets/step-1.jpg" alt="Traveler looking across mapped career routes" loading="lazy"></div><h3>Explore thoughtfully</h3><p>Find roles that fit your interests, location, and the kind of career you want to build.</p></article>
          <article class="step-card"><div class="step-head"><span class="step-number">STEP 02</span><div class="step-icon" aria-hidden="true">${svgIcon("shield")}</div></div><div class="step-media"><img src="assets/step-2.jpg" alt="Hands inspecting verified reviews and ratings on a smartphone" loading="lazy"></div><h3>Look for the details</h3><p>Review company verification signals and read fee disclosures before deciding what feels right.</p></article>
          <article class="step-card"><div class="step-head"><span class="step-number">STEP 03</span><div class="step-icon" aria-hidden="true">${svgIcon("arrowUpRight")}</div></div><div class="step-media"><img src="assets/step-3.jpg" alt="Candidate carrying a briefcase toward a job signpost" loading="lazy"></div><h3>Make your next move</h3><p>Connect with recruiters and pursue opportunities at your pace, with questions ready.</p></article>
        </div>
      </section>
      <section class="section section-soft" id="opportunities">
        <div class="section-topline"><div><span class="eyebrow">A place to begin</span><h2>Explore career paths</h2></div><p>Approved listings are available to authenticated Students. Review the company status and fee disclosure on each opportunity.</p></div>
        <div class="hero-categories" aria-label="Popular categories">
          <div class="categories-row">
            ${categories.map(([label, query, tone, icon]) => `<button class="category-chip" type="button" data-hero-category="${escapeHTML(query)}"><span class="category-icon ${tone}" aria-hidden="true">${svgIcon(icon)}</span><span><strong>${label}</strong><small>Explore roles</small></span></button>`).join("")}
          </div>
        </div>
      </section>
      <section class="section" id="safety">
        <div class="trust-panel">
          <div class="trust-visual">
            <img class="trust-illustration" src="assets/safety-shield.jpg" alt="Magnifying glass over hiring documents highlighting Hire Me" width="460" height="460" loading="lazy">
            <span class="trust-chip one"><b>${svgIcon("shield")}</b> Verification is a signal</span>
            <span class="trust-chip two"><b>${svgIcon("alert")}</b> Pause at fee requests</span>
          </div>
          <div class="trust-copy"><span class="eyebrow">Your safety comes first</span><h2>Trust is earned.<br>Not assumed.</h2><p>TrustHire is designed to make important information easier to notice. A label is a signal—not a guarantee—and you should always verify details independently.</p>
            <ul class="trust-list"><li><b>${svgIcon("check")}</b><span><strong>Verification status, clearly shown.</strong> A company is never called genuine without a completed verification.</span></li><li><b>${svgIcon("alert")}</b><span><strong>Registration fees deserve caution.</strong> Legitimate employers do not ask candidates to pay to apply or secure a job.</span></li><li><b>${svgIcon("arrowUpRight")}</b><span><strong>Ask questions and take your time.</strong> Don't share sensitive information or money under pressure.</span></li></ul>
            <a class="button button-primary" href="#/jobs">Browse opportunities <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>
      <section class="section section-soft" id="about">
        <div class="section-heading"><span class="eyebrow">Made for the next generation</span><h2>A little more confidence<br>for the road ahead.</h2><p>Students deserve a job search that respects their time, ambition, and safety. These are the principles guiding TrustHire.</p></div>
        <div class="quote-grid">
          <article class="quote-card"><div class="quote-stars">CORE PRINCIPLE</div><blockquote>“Good opportunities should be easier to evaluate, and job seekers should never feel rushed into a decision.”</blockquote><div class="quote-person"><img class="quote-avatar-img" src="assets/avatar-2.jpg" alt="" loading="lazy"><span><strong>Student-first by design</strong><small>A principle behind TrustHire</small></span></div></article>
          <article class="quote-card"><div class="quote-stars">CORE PRINCIPLE</div><blockquote>“Trust signals should help people ask better questions—not replace their own judgment.”</blockquote><div class="quote-person"><img class="quote-avatar-img" src="assets/avatar-1.jpg" alt="" loading="lazy"><span><strong>Built around transparency</strong><small>A TrustHire commitment</small></span></div></article>
        </div>
      </section>
      <section class="cta-band"><div><h2>Your future is worth a careful first step.</h2><p>Explore opportunities and make room for the questions that matter.</p></div><a class="button" href="#/signup">Get started <span aria-hidden="true">↗</span></a></section>`;
  }

  function jobCard(job, featured = false) {
    return `<article class="job-card" data-job-card="${escapeHTML(job.id)}">
      <div class="job-card-head">${iconMark(job.initials, job.logo)}<button class="bookmark-button ${state.saved.has(job.id) ? "saved" : ""}" type="button" data-save="${escapeHTML(job.id)}" aria-label="${state.saved.has(job.id) ? "Remove saved job" : "Save job"}" aria-pressed="${state.saved.has(job.id)}">${state.saved.has(job.id) ? "♥" : "♡"}</button></div>
      <h3>${escapeHTML(job.title)}</h3><p class="company-name">${escapeHTML(job.company)}</p>
      <div class="job-meta"><span>${escapeHTML(job.location)}</span><span>${escapeHTML(job.type)}</span></div>
      <div class="job-card-foot"><div><strong>${escapeHTML(job.salary)}</strong><br>      <span class="verification ${job.verified ? "" : "unverified"}"><i class="status-dot"></i>${job.verified ? "Sample status: verified" : "Sample: unverified"}</span></div><button class="button button-link button-small" type="button" data-job-details="${escapeHTML(job.id)}">View details →</button></div>
      ${job.fee ? `<p class="job-warning" role="note">Warning: This job requires a registration fee. Exercise caution before proceeding.</p>` : ""}
      ${featured ? `<span class="sr-only">Illustrative sample listing.</span>` : ""}
    </article>`;
  }

  function authPage(mode) {
    const signup = mode === "signup";
    return `<section class="auth-shell" aria-label="${signup ? "Create your account" : "Log in"}">
      <aside class="auth-aside"><div class="auth-aside-content"><span class="eyebrow">${signup ? "Your next step starts here" : "Welcome back"}</span><h1>${signup ? "Make room for what’s next." : "Your future is still unfolding."}</h1><p>${signup ? "Create a TrustHire account to explore opportunities with more clarity and care." : "Sign in to continue exploring career opportunities with care."}</p>${signup ? `<div class="auth-visual-frame auth-brand-frame" role="img" aria-label="TrustHire white logo on #806044 brown background"><div class="auth-brand-showcase"><span class="auth-brand-emblem" aria-hidden="true">${BRAND_BARS_SVG}</span><span class="auth-brand-wordmark">trust<strong>hire</strong><i>.</i></span></div></div>` : `<div class="auth-visual-frame"><img class="auth-illustration auth-illustration-portrait" src="assets/login-team.jpg" alt="Presenter sharing company growth metrics with a team" loading="lazy"></div>`}</div><div class="auth-aside-note"><b>${svgIcon("shield")}</b><span>Trust is earned. Always review the details.</span></div></aside>
      <div class="auth-main"><div class="auth-form-wrap">
        <span class="eyebrow">${signup ? "Join TrustHire" : "Your account"}</span>
        <h2>${signup ? "Create your account" : "Welcome back"}</h2>
        <p class="auth-intro">${signup ? "It takes a moment to get started." : "Enter your details to continue."}</p>
        <div class="preview-notice" role="note"><b>Private session</b><span>Access tokens stay in memory and are cleared when you log out or close this page.</span></div>
        <form class="auth-form" data-auth-form="${mode}" novalidate>
          ${signup ? `<div class="field"><label for="full-name">Full name</label><input id="full-name" name="name" autocomplete="name" required minlength="2" maxlength="100" placeholder="Your full name"></div>` : ""}
          <div class="field"><label for="auth-email">Email address</label><input id="auth-email" name="email" type="email" autocomplete="email" required maxlength="150" placeholder="you@example.com"></div>
          <div class="field"><label for="auth-password">Password</label><div class="input-wrap"><input id="auth-password" name="password" type="password" autocomplete="${signup ? "new-password" : "current-password"}" required minlength="${signup ? "12" : "1"}" maxlength="128" placeholder="${signup ? "12–128 characters" : "Enter your password"}"><button class="toggle-password" type="button" data-toggle-password="auth-password" aria-label="Show password">Show</button></div></div>
          ${signup ? `<div class="field"><label for="confirm-password">Confirm password</label><div class="input-wrap"><input id="confirm-password" name="confirmPassword" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="Enter your password again"><button class="toggle-password" type="button" data-toggle-password="confirm-password" aria-label="Show confirm password">Show</button></div></div>
            <fieldset style="border:0;padding:0;margin:0"><legend class="field-label">I’m joining as</legend><div class="role-options"><div class="role-option"><input id="role-student" name="role" type="radio" value="student" checked><label for="role-student"><strong>Student</strong><small>Explore opportunities</small></label></div><div class="role-option"><input id="role-recruiter" name="role" type="radio" value="recruiter"><label for="role-recruiter"><strong>Recruiter</strong><small>Share job opportunities</small></label></div></div></fieldset>`
          : `<div class="form-options"><span class="text-link">Session-only sign in</span><button class="text-link" type="button" data-forgot-password>Forgot password?</button></div>`}
          <button class="button button-primary auth-submit" type="submit">${signup ? "Create account" : "Log in"} <span aria-hidden="true">→</span></button>
          <p class="form-message" role="alert"></p>
        </form>
        <p class="auth-switch">${signup ? "Already have an account?" : "New to TrustHire?"} <a href="${signup ? "#/login" : "#/signup"}">${signup ? "Log in" : "Create an account"}</a></p>
        ${signup ? `<p class="form-disclaimer">Admin privileges cannot be requested or assigned from public signup. Account roles must be confirmed by the connected service.</p>` : ""}
      </div></div></section>`;
  }

  function jobsPage() {
    return `<section class="page-shell jobs-page" aria-labelledby="jobs-title">
      <div class="jobs-hero">
        <div class="jobs-hero-copy">
          <span class="jobs-hero-pill"><span class="jobs-pill-icon" aria-hidden="true">${svgIcon("star")}</span> Find Your Next Step</span>
          <h1 id="jobs-title">Approved opportunities.<br><span>Build your future.</span></h1>
          <p>These listings are returned by TrustHire’s authenticated Student service. Review verification and fee information carefully.</p>
          <div class="jobs-hero-badges" aria-label="Platform highlights">
            <span><b>${svgIcon("shield")}</b><span>Verified Companies</span></span>
            <span><b>${svgIcon("lock")}</b><span>Safe &amp; Secure</span></span>
            <span><b>${svgIcon("bolt")}</b><span>Real Opportunities</span></span>
          </div>
        </div>
        <div class="jobs-hero-visual">
          <span class="jobs-hero-circle" aria-hidden="true"></span>
          <svg class="jobs-hero-burst" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M16 4v9M6 12l7 5M4 23h9" stroke="#7c5634" stroke-width="2.4" stroke-linecap="round"/></svg>
          <div class="jobs-hero-frame"><img src="assets/jobs-hero-desk.jpg" alt="Sunlit workspace desk with laptop, plant, and TrustHire mug" width="640" height="400"></div>
        </div>
      </div>
      <form class="jobs-search-pill" id="student-job-filters" role="search">
        <label class="jobs-search-field"><span class="sr-only">Search approved jobs</span><span class="jobs-search-icon" aria-hidden="true">${svgIcon("search")}</span><input type="search" name="q" value="${escapeHTML(state.studentJobsSearch)}" placeholder="Search for job title, company, or location..."></label>
        <button class="button button-primary jobs-search-btn" type="submit">${svgIcon("search")} Search</button>
      </form>
      <div id="student-jobs-actions-status" aria-live="polite"></div>
      <p class="jobs-count-row" id="student-jobs-count" aria-live="polite"></p>
      <div class="jobs-layout">
        <div class="jobs-results" id="student-jobs-results"></div>
        <aside class="safety-card jobs-safety-card">
          <div class="jobs-safety-media"><img class="safety-thumb browse-jobs-thumb" src="assets/browse-opportunities.jpg" alt="Magnifying glass over newspaper job listings" loading="lazy"></div>
          <a class="jobs-safety-foot" href="#/#safety">
            <span class="jobs-safety-bolt" aria-hidden="true">${svgIcon("bolt")}</span>
            <span class="jobs-safety-copy"><strong>Take a moment to check</strong><small>Stay informed. Avoid fake job offers.</small></span>
            <span class="jobs-safety-arrow" aria-hidden="true">${svgIcon("arrowRight")}</span>
          </a>
        </aside>
      </div>
    </section>`;
  }

  function studentResourceMessage(key, label) {
    const resource = state.studentData[key];
    if (resource.status === "loading" || resource.status === "idle") {
      return `<div class="empty-state" role="status"><strong>Loading ${escapeHTML(label)}…</strong>Please wait while TrustHire retrieves your account data.</div>`;
    }
    if (resource.status === "error") {
      return `<div class="empty-state" role="alert"><strong>Unable to load ${escapeHTML(label)}.</strong>${escapeHTML(resource.error)}<br><button class="button button-secondary button-small" type="button" data-student-retry="${escapeHTML(key)}">Try again</button></div>`;
    }
    return "";
  }

  function studentSalaryLabel(salary) {
    if (salary === null || salary === undefined) return "Salary not listed";
    const amount = Number(salary);
    const value = Number.isFinite(amount)
      ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)
      : String(salary);
    return `Salary: ₹${escapeHTML(value)} / mo`;
  }

  function truncateJobText(text, maxLen = 155) {
    const clean = String(text || "").trim();
    if (clean.length <= maxLen) return clean;
    return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
  }

  function renderJobTagRow(label, raw, tone = "") {
    if (!raw) return "";
    const items = String(raw).split(",").map((s) => s.trim()).filter(Boolean);
    if (!items.length) return "";
    const cls = tone ? ` ${tone}` : "";
    return `<div class="job-tag-row"><span class="job-tag-label">${escapeHTML(label)}:</span>${items.map((item) => `<span class="job-tag${cls}">${escapeHTML(item)}</span>`).join("")}</div>`;
  }

  function jobSearchBlob(job) {
    return [
      `#${job.jobId}`,
      job.jobId,
      job.jobTitle,
      job.companyName || "",
      job.domain || "",
      job.technologies || "",
      job.skills || "",
      job.location || "",
      job.experienceLevel || "",
      job.recruiterEmail || "",
      job.description || "",
      job.salary ?? ""
    ].join(" ").toLowerCase();
  }

  function studentVerificationLabel(job) {
    const status = typeof job.companyVerificationStatus === "string"
      ? job.companyVerificationStatus.trim()
      : "";
    if (!status) {
      return `<span class="verification unverified"><i class="status-dot"></i>Company verification status unavailable</span>`;
    }
    const verified = status.toLowerCase() === "verified";
    return `<span class="verification ${verified ? "" : "unverified"}"><i class="status-dot"></i>Company verification: ${escapeHTML(status)}</span>`;
  }

  function studentHasBookmark(jobId) {
    return state.studentData.bookmarks.status === "loaded" &&
      state.studentData.bookmarks.data.some((bookmark) => bookmark.job.jobId === jobId);
  }

  function studentHasApplied(jobId) {
    return state.studentData.applications.status === "loaded" &&
      state.studentData.applications.data.some((application) => application.job.jobId === jobId);
  }

  function studentBookmarkButton(jobId) {
    const actionKey = `bookmark:${jobId}`;
    const pending = state.studentPendingActions.has(actionKey);
    const ready = state.studentData.bookmarks.status === "loaded";
    const saved = studentHasBookmark(jobId);
    const label = pending ? (saved ? "Removing…" : "Saving…") : saved ? "Saved" : "Save job";
    return `<button class="bookmark-button ${saved ? "saved" : ""}" type="button" data-student-bookmark="${jobId}" aria-label="${saved ? "Remove saved job" : "Save job"}" aria-pressed="${saved}" ${pending || !ready ? "disabled" : ""}>${saved ? "♥" : "♡"}<span class="sr-only"> ${label}</span></button>`;
  }

  function studentApplyButton(jobId) {
    const actionKey = `apply:${jobId}`;
    const pending = state.studentPendingActions.has(actionKey);
    const ready = state.studentData.applications.status === "loaded";
    const applied = studentHasApplied(jobId);
    const label = pending ? "Applying…" : applied ? "Applied" : !ready ? "Loading status…" : "Apply";
    return `<button class="button ${applied ? "button-secondary" : "button-primary"} button-small" type="button" data-student-apply="${jobId}" ${pending || applied || !ready ? "disabled" : ""}>${label}</button>`;
  }

  function studentJobCard(job, options = {}) {
    const jobId = job.jobId;
    const title = job.jobTitle || "Untitled position";
    const company = job.companyName || "Company information unavailable";
    const letter = company === "Company information unavailable" ? title.slice(0, 1) : company.slice(0, 1);
    const showApply = options.showApply !== false;
    const verificationStatus = typeof job.companyVerificationStatus === "string"
      ? job.companyVerificationStatus.trim()
      : "";
    const isVerified = verificationStatus.toLowerCase() === "verified";
    const salaryDisplay = job.salary !== null && job.salary !== undefined
      ? `₹ ${Number.isFinite(Number(job.salary)) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(job.salary)) : escapeHTML(String(job.salary))} / mo`
      : "Salary not listed";
    const metaParts = [
      `<span>${svgIcon("briefcase")} Job ID: #${escapeHTML(jobId)}</span>`,
      job.domain ? `<span>${svgIcon("building")} ${escapeHTML(job.domain)}</span>` : "",
      job.location ? `<span>${svgIcon("mapPin")} ${escapeHTML(job.location)}</span>` : "",
      job.experienceLevel ? `<span>${svgIcon("user")} ${escapeHTML(job.experienceLevel)}</span>` : "",
      `<span>${escapeHTML(salaryDisplay)}</span>`
    ].filter(Boolean).join("");
    const verifiedBadge = isVerified
      ? `<span class="job-verified-pill verified">${svgIcon("check")} Verified Company</span>`
      : `<span class="job-verified-pill unverified">${svgIcon("alert")} ${escapeHTML(verificationStatus || "Unverified")}</span>`;
    const statusLower = String(job.jobStatus || "Approved").toLowerCase();
    return `<article class="job-result" data-student-job="${jobId}">
      <div class="job-result-top">
        <div class="job-result-title">${iconMark(letter)}<div><h2>${escapeHTML(title)}</h2><p class="job-company-line">${escapeHTML(company)}${isVerified ? ` <span class="company-verified-tick" title="Verified company">${svgIcon("check")}</span>` : ""}</p></div></div>
        <div class="job-result-top-actions">${verifiedBadge}${studentBookmarkButton(jobId)}</div>
      </div>
      <div class="job-meta">${metaParts}</div>
      <div class="job-status-row"><span class="job-status-pill ${escapeHTML(statusLower)}"><i class="status-dot"></i>${escapeHTML(job.jobStatus || "Approved")}</span></div>
      ${job.description ? `<p class="job-summary-snippet">${escapeHTML(truncateJobText(job.description, 175))}</p>` : ""}
      ${job.hasRegistrationFee ? `<p class="job-warning" role="note"><strong>Warning: This job requires a registration fee. Exercise caution before proceeding.</strong></p>` : ""}
      <div class="job-result-bottom">
        <div class="job-result-tags">${renderJobTagRow("Tech", job.technologies, "tech")}${renderJobTagRow("Skills", job.skills, "skill")}${job.recruiterEmail ? `<p class="job-recruiter-line">Recruiter: <strong>${escapeHTML(job.recruiterEmail)}</strong></p>` : ""}</div>
        <div class="job-card-actions"><button class="button button-quiet button-small" type="button" data-student-analyze-job="${jobId}">Check risk</button><button class="button button-quiet button-small" type="button" data-student-report-job="${jobId}">Report</button>${showApply ? studentApplyButton(jobId) : ""}<button class="button button-primary button-pill button-small" type="button" data-student-job-details="${jobId}">View Details <span aria-hidden="true">→</span></button></div>
      </div>
    </article>`;
  }

  function renderStudentJobs() {
    const results = document.querySelector("#student-jobs-results");
    if (!results) return;
    const resource = state.studentData.jobs;
    const count = document.querySelector("#student-jobs-count");
    const actionsStatus = document.querySelector("#student-jobs-actions-status");
    if (actionsStatus) {
      const notices = ["bookmarks", "applications"]
        .filter((key) => state.studentData[key].status === "loading" || state.studentData[key].status === "error")
        .map((key) => state.studentData[key].status === "loading"
          ? `<p class="filter-count" role="status">Loading ${key}…</p>`
          : `<div class="preview-banner" role="alert"><span>ⓘ</span><span>${escapeHTML(state.studentData[key].error)} <button class="button button-secondary button-small" type="button" data-student-retry="${key}">Retry ${key}</button></span></div>`);
      actionsStatus.innerHTML = notices.join("");
    }
    if (resource.status === "loading" || resource.status === "idle") {
      count.textContent = "Loading approved listings…";
      results.innerHTML = `<div class="empty-state" role="status"><strong>Loading approved opportunities…</strong>Please wait.</div>`;
      return;
    }
    if (resource.status === "error") {
      count.textContent = "";
      results.innerHTML = studentResourceMessage("jobs", "approved opportunities");
      return;
    }

    const query = state.studentJobsSearch.trim().toLowerCase();
    const matched = resource.data.filter((job) => jobSearchBlob(job).includes(query));
    count.innerHTML = `${svgIcon("grid")}<span>${matched.length} approved ${matched.length === 1 ? "listing" : "listings"}</span>`;
    results.innerHTML = matched.length
      ? matched.map((job) => studentJobCard(job)).join("")
      : `<div class="empty-state"><strong>${resource.data.length ? "No approved jobs match your search." : "No approved listings are available right now."}</strong>${resource.data.length ? "Try another search term." : "Please check again later."}</div>`;
  }

  function formatStudentDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
  }

  function dashboardNavLink(role, tab, label, icon) {
    const active = state.activeDashboardTab === tab;
    return `<a href="#/dashboard/${role}/${tab}" class="${active ? "active" : ""}" ${active ? 'aria-current="page"' : ""}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</a>`;
  }

  function dashboardPage(role, tab) {
    const roleName = role === "student" ? "Student" : role === "recruiter" ? "Recruiter" : "Administrator";
    const dashboardNotice = role === "student"
      ? "Approved jobs, risk analyses, suspicious job reports, saved opportunities, and applications are connected to TrustHire. Notifications remain illustrative."
      : role === "recruiter"
        ? "Your profile, companies, job listings, and applicant records are loaded from TrustHire. Notifications remain illustrative."
        : "Platform statistics, review queues, and read-only oversight data are loaded through the authorized Admin API.";
    const navItems = role === "student"
      ? [["overview", "Overview", svgIcon("home")], ["analyze", "Risk analyzer", svgIcon("shield")], ["report", "Report suspicious", svgIcon("flag")], ["saved", "Saved jobs", svgIcon("heart")], ["applications", "Applications", svgIcon("briefcase")], ["profile", "My profile", svgIcon("user")], ["notifications", "Notifications", svgIcon("bell")]]
      : role === "recruiter"
        ? [["overview", "Overview", svgIcon("home")], ["jobs", "Manage jobs", svgIcon("briefcase")], ["post-job", "Post a job", svgIcon("plus")], ["applicants", "Applicants", svgIcon("user")], ["company", "Company profile", svgIcon("building")], ["profile", "My profile", svgIcon("user")], ["notifications", "Notifications", svgIcon("bell")]]
        : [["overview", "Overview", svgIcon("home")], ["users", "Manage users", svgIcon("user")], ["companies", "Companies", svgIcon("building")], ["listings", "Review listings", svgIcon("fileCheck")], ["suspicious", "Suspicious jobs", svgIcon("flag")], ["reports", "Reports", svgIcon("alert")], ["analysis", "Analysis results", svgIcon("activity")], ["risks", "Risk findings", svgIcon("layers")], ["applications", "Applications", svgIcon("briefcase")]];

    return `<div class="dashboard-shell">
      <aside class="dashboard-sidebar" aria-label="${roleName} dashboard navigation">
        <div class="dash-user"><span class="dash-avatar${role === "admin" ? "" : " has-photo"}">${role === "admin" ? `<span class="brand-mark" aria-hidden="true">${BRAND_BARS_SVG}</span>` : `<img class="dash-avatar-img" src="assets/profile-avatar.jpg" alt="${escapeHTML(state.authUser.fullName)}">`}</span><span class="dash-user-meta"><strong>${escapeHTML(state.authUser.fullName.split(/\s+/)[0])}</strong><small>${escapeHTML(roleName)}</small><span class="dash-verified-chip">${svgIcon("check")} Verified</span></span></div>
        <span class="sidebar-label">Main navigation</span><nav class="sidebar-nav" aria-label="Dashboard sections">${navItems.map(([key, label, icon]) => dashboardNavLink(role, key, label, icon)).join("")}</nav>
        <span class="sidebar-label">Explore</span><nav class="sidebar-nav"><a href="#/jobs"><span class="nav-icon" aria-hidden="true">${svgIcon("search")}</span>Explore jobs</a><a href="#/"><span class="nav-icon" aria-hidden="true">${svgIcon("arrowUpRight")}</span>Back to home</a></nav>
        <div class="sidebar-bottom"><a class="text-link" href="#/" data-logout>Log out →</a></div>
      </aside>
      <section class="dashboard-main"><div class="dashboard-main-inner">
        <div class="dashboard-topbar"><div><span class="eyebrow">${roleName} workspace</span><h1>${dashboardHeading(role, tab)}</h1><p>${dashboardSubheading(role, tab)}</p></div><div class="dash-top-actions"><button class="icon-button mobile-dashboard-menu" type="button" aria-label="Open dashboard menu" aria-expanded="false">${svgIcon("menu")}</button><button class="icon-button" type="button" data-notifications aria-label="Preview notifications">${svgIcon("bell")}<span class="notification-dot"></span></button>${role === "recruiter" && tab === "overview" ? `<a class="button button-primary button-small" href="#/dashboard/recruiter/post-job">+ Post a job</a>` : ""}${role === "student" && tab === "overview" ? `<a class="button button-primary button-small dash-cta-btn" href="#/dashboard/student/analyze">${svgIcon("shield")} Check Job Risk</a>` : ""}</div></div>
        <div class="preview-banner" role="note"><span class="preview-banner-icon" aria-hidden="true">${svgIcon("shield")}</span><span><strong>${role === "student" || role === "recruiter" || role === "admin" ? `${roleName} services connected.` : "Preview only."}</strong> ${dashboardNotice}</span></div>
        ${dashboardContent(role, tab)}
      </div></section>
    </div>`;
  }

  function dashboardHeading(role, tab) {
    const firstName = escapeHTML(state.authUser.fullName.split(/\s+/)[0]);
    const headings = {
      student: { overview: `Welcome back, <span class="dash-name-accent">${firstName}.</span><svg class="dash-title-burst" viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M8 22 14 7M14 23l11-9M16 26h10" stroke="#7c4f28" stroke-width="2.2" stroke-linecap="round"/></svg>`, analyze: "Job & internship risk analyzer", report: "Report a suspicious opportunity", saved: "Your saved jobs", applications: "Application tracker", profile: "Your profile", notifications: "Notifications" },
      recruiter: { overview: "Your hiring, at a glance.", jobs: "Manage your listings", "post-job": "Share an opportunity", applicants: "Applicant overview", company: "Company profile", profile: "Your profile", notifications: "Notifications" },
      admin: { overview: "Platform overview", users: "Manage users", companies: "Company review", listings: "Review job listings", suspicious: "Suspicious jobs", reports: "Reports", analysis: "Analysis results", risks: "Risk findings", applications: "Application oversight" }
    };
    return headings[role]?.[tab] || "Dashboard";
  }

  function dashboardSubheading(role, tab) {
    if (role === "student") {
      if (tab === "analyze") return "Submit a job or internship description, inspect suspicious indicators, and review your risk score.";
      if (tab === "report") return "Flag suspicious recruiters or listings with supporting evidence for admin review.";
      return "You’re all set! Explore genuine opportunities and take the next step in your career.";
    }
    if (role === "recruiter") return tab === "post-job" ? "Create or update a listing using your verified company account." : "Your recruiter account data is connected to TrustHire.";
    return "Admin workspace · Authorized review and oversight tools.";
  }

  function dashboardContent(role, tab) {
    if (role === "student") return studentContent(tab);
    if (role === "recruiter") return recruiterContent(tab);
    return adminContent(tab);
  }

  function stats(items) {
    const fallbackIcons = ["briefcase", "shield", "flag", "heart"];
    return `<div class="dashboard-stats">${items.map(([label, value, note, iconName], index) => {
      const icon = iconName || fallbackIcons[index % fallbackIcons.length];
      return `<article class="dashboard-stat"><span class="dashboard-stat-icon" aria-hidden="true">${svgIcon(icon)}</span><div class="dashboard-stat-copy"><span>${label}</span><strong>${value}</strong><small>${note}</small></div></article>`;
    }).join("")}</div>`;
  }

  function riskTone(level) {
    const normalized = String(level || "").toLowerCase();
    if (normalized === "high") return "high";
    if (normalized === "medium") return "medium";
    return "low";
  }

  function studentRiskBadge(analysis) {
    const tone = riskTone(analysis.riskLevel);
    const label = analysis.riskCategory || `${analysis.riskLevel} Risk`;
    return `<span class="risk-badge ${tone}">${escapeHTML(label)} (${escapeHTML(analysis.riskScore)}/100)</span>`;
  }

  function studentRiskReportCard(analysis, options = {}) {
    if (!analysis) return "";
    const tone = riskTone(analysis.riskLevel);
    const score = Math.max(0, Math.min(100, Number(analysis.riskScore) || 0));
    const findingsMarkup = analysis.findings.length
      ? `<ul class="risk-findings-list">${analysis.findings.map((finding) => `<li class="risk-finding-item"><div><strong>${escapeHTML(finding.ruleName)}</strong><span>${escapeHTML(finding.explanation)}</span></div><span class="risk-points-pill">+${escapeHTML(finding.points)} pts</span></li>`).join("")}</ul>`
      : `<div class="empty-state"><strong>No suspicious patterns detected.</strong>No automated red-flag indicators were triggered in the submitted listing details.</div>`;
    const trustSignals = Array.isArray(analysis.trustSignals) && analysis.trustSignals.length
      ? `<h4 class="risk-section-title">Positive trust signals</h4><ul class="risk-rec-list">${analysis.trustSignals.map((signal) => `<li class="risk-trust-item">${escapeHTML(signal)}</li>`).join("")}</ul>`
      : "";
    const recommendations = Array.isArray(analysis.recommendations) && analysis.recommendations.length
      ? `<h4 class="risk-section-title">Safety recommendations</h4><ul class="risk-rec-list">${analysis.recommendations.map((rec) => `<li class="risk-rec-item">${escapeHTML(rec)}</li>`).join("")}</ul>`
      : "";

    return `<section class="risk-report-card" aria-label="Risk Analysis Report">
      <div class="risk-report-header">
        <div>
          <span class="eyebrow">Risk analysis report · #${escapeHTML(analysis.analysisId)}</span>
          <h3 style="margin:6px 0 3px;font-size:18px;letter-spacing:-.5px">${escapeHTML(analysis.jobTitle || "Submitted Opportunity")}</h3>
          <p class="filter-count" style="margin:0">${escapeHTML(analysis.companyName || "Company not specified")}${analysis.recruiterEmail ? ` · ${escapeHTML(analysis.recruiterEmail)}` : ""}${analysis.analyzedAt ? ` · Analyzed ${escapeHTML(formatStudentDate(analysis.analyzedAt))}` : ""}</p>
        </div>
        ${studentRiskBadge(analysis)}
      </div>
      <div class="risk-score-box" style="margin-top:14px">
        <span class="risk-score-value">${escapeHTML(score)}</span>
        <span class="risk-score-max">/ 100 Risk Score</span>
      </div>
      <div class="risk-meter" role="progressbar" aria-valuenow="${score}" aria-valuemin="0" aria-valuemax="100" aria-label="Risk score ${score} out of 100">
        <div class="risk-meter-fill ${tone}" style="width:${Math.max(4, score)}%"></div>
      </div>
      <h4 class="risk-section-title">Suspicious indicators & reasons behind the score</h4>
      ${findingsMarkup}
      ${trustSignals}
      ${recommendations}
      ${options.hideReportAction ? "" : `<div class="recruiter-inline-actions" style="margin-top:16px"><button class="button button-danger button-small" type="button" data-student-report-analysis="${analysis.analysisId}">Report this suspicious opportunity</button></div>`}
    </section>`;
  }

  function studentAnalyzeContent() {
    const analyses = state.studentData.analyses;
    const draft = state.studentAnalyzeDraft || {};
    const pending = state.studentPendingActions.has("analyze");
    const activeReport = state.latestStudentAnalysis || (analyses.status === "loaded" && analyses.data[0]) || null;

    const historyMarkup = analyses.status !== "loaded"
      ? studentResourceMessage("analyses", "previous risk analyses")
      : analyses.data.length
        ? `<div class="listing-stack">${analyses.data.map((item) => `<article class="listing-row"><span><strong>${escapeHTML(item.jobTitle || "Submitted Opportunity")} · Score ${escapeHTML(item.riskScore)}/100</strong><small>${escapeHTML(item.companyName || "External submission")}${item.recruiterEmail ? ` · ${escapeHTML(item.recruiterEmail)}` : ""} · ${item.findings.length} ${item.findings.length === 1 ? "indicator" : "indicators"} · ${escapeHTML(formatStudentDate(item.analyzedAt))}</small></span><span class="table-actions">${studentRiskBadge(item)}<button class="button button-secondary button-small" type="button" data-student-view-analysis="${item.analysisId}">View report</button><button class="button button-danger button-small" type="button" data-student-report-analysis="${item.analysisId}">Report</button></span></article>`).join("")}</div>`
        : `<div class="empty-state"><strong>No analyses yet.</strong>Submit a job or internship description above to generate your first Risk Analysis Report.</div>`;

    return `<div class="dash-panel">
        <div class="panel-heading"><h2>Submit a job or internship to analyze</h2><span class="status-badge">Detection Engine</span></div>
        <p class="filter-count">Paste a job description, company name, recruiter email, and application link. TrustHire checks upfront fees, WhatsApp/Telegram contact traps, free email domains, shortened links, and unrealistic salary claims.</p>
        <div class="analyzer-sample-bar">
          <span class="filter-count">Quick test:</span>
          <button class="button button-secondary button-small" type="button" data-analyze-sample="suspicious">Load suspicious sample</button>
          <button class="button button-secondary button-small" type="button" data-analyze-sample="safe">Load trustworthy sample</button>
        </div>
        <form class="dashboard-form" id="student-analyze-form" novalidate>
          <div class="field"><label for="analyze-job-title">Job or internship title</label><input id="analyze-job-title" name="jobTitle" type="text" maxlength="150" value="${escapeHTML(draft.jobTitle || "")}" placeholder="e.g. Remote Data Entry Intern"></div>
          <div class="field"><label for="analyze-company-name">Company name</label><input id="analyze-company-name" name="companyName" type="text" maxlength="150" value="${escapeHTML(draft.companyName || "")}" placeholder="e.g. Apex Career Hub"></div>
          <div class="field"><label for="analyze-recruiter-email">Recruiter email</label><input id="analyze-recruiter-email" name="recruiterEmail" type="email" maxlength="150" value="${escapeHTML(draft.recruiterEmail || "")}" placeholder="e.g. hr@company.com"></div>
          <div class="field"><label for="analyze-app-url">Application link</label><input id="analyze-app-url" name="applicationUrl" type="url" maxlength="2048" value="${escapeHTML(draft.applicationUrl || "")}" placeholder="https://example.com/apply"></div>
          <div class="field full"><label for="analyze-description">Job or internship description</label><textarea id="analyze-description" name="description" required placeholder="Paste the full message, email, WhatsApp forward, or job posting text here...">${escapeHTML(draft.description || "")}</textarea></div>
          <div class="field"><label for="analyze-salary">Mentioned salary in INR/month (optional)</label><input id="analyze-salary" name="salary" type="number" min="0" step="any" value="${draft.salary ?? ""}" placeholder="e.g. 35000"></div>
          <div class="field" style="align-self:end"><label class="check-label"><input type="checkbox" name="hasRegistrationFee" ${draft.hasRegistrationFee ? "checked" : ""}> Asks for a registration or training fee</label></div>
          <p class="form-message field full" role="alert"></p>
          <div class="form-actions"><button class="button button-primary" type="submit" ${pending ? "disabled" : ""}>${pending ? "Analyzing…" : "Analyze opportunity →"}</button></div>
        </form>
        ${activeReport ? studentRiskReportCard(activeReport) : ""}
      </div>
      <div class="dash-panel">
        <div class="panel-heading"><h2>Previously analyzed opportunities</h2><span class="status-badge">${analyses.status === "loaded" ? `${analyses.data.length} saved` : "—"}</span></div>
        ${historyMarkup}
      </div>`;
  }

  function studentReportContent() {
    const reports = state.studentData.reports;
    const jobsResource = state.studentData.jobs;
    const draft = state.studentReportDraft || {};
    const pending = state.studentPendingActions.has("report");
    const reasonOptions = [
      "Upfront registration or training fee",
      "Fake recruiter or company impersonation",
      "WhatsApp / Telegram informal hiring request",
      "Sensitive Aadhaar / PAN / bank info requested",
      "Unrealistic pay or copy-paste scam",
      "Suspicious or shortened application link",
      "Other suspicious activity"
    ];
    const jobSelectOptions = jobsResource.status === "loaded" && jobsResource.data.length
      ? `<option value="">External or unlisted opportunity (not on TrustHire)</option>${jobsResource.data.map((j) => `<option value="${j.jobId}" ${Number(draft.jobId) === j.jobId ? "selected" : ""}>Job #${j.jobId} · ${escapeHTML(j.jobTitle)} (${escapeHTML(j.companyName || "Unknown")})</option>`).join("")}`
      : `<option value="">External or unlisted opportunity</option>`;

    const historyMarkup = reports.status !== "loaded"
      ? studentResourceMessage("reports", "reported opportunities")
      : reports.data.length
        ? `<div class="listing-stack">${reports.data.map((rep) => `<article class="listing-row"><span><strong>${escapeHTML(rep.jobTitle || rep.companyName || (rep.jobId ? `Job #${rep.jobId}` : "Reported opportunity"))} · ${escapeHTML(rep.reason)}</strong><small>${escapeHTML(rep.companyName || "Company not listed")}${rep.recruiterEmail ? ` · ${escapeHTML(rep.recruiterEmail)}` : ""}${rep.jobId ? ` · Job #${rep.jobId}` : " · External report"} · Reported ${escapeHTML(formatStudentDate(rep.createdAt))}</small>${rep.supportingEvidence || rep.description ? `<small>${escapeHTML(truncateJobText(rep.supportingEvidence || rep.description, 150))}</small>` : ""}</span><span class="table-actions"><span class="status-badge pending">${escapeHTML(rep.status)}</span></span></article>`).join("")}</div>`
        : `<div class="empty-state"><strong>No reports submitted yet.</strong>Reports you file for suspicious recruiters or job listings will appear here.</div>`;

    return `<div class="dash-panel">
        <div class="panel-heading"><h2>Report a suspicious job or recruiter</h2><span class="status-badge pending">Safety Desk</span></div>
        <p class="filter-count">Report any platform listing or external job/recruiter asking for fees, sensitive documents, or suspicious communication. Admins review all submitted evidence.</p>
        <form class="dashboard-form" id="student-report-form" novalidate>
          ${draft.analysisId ? `<input type="hidden" name="analysisId" value="${escapeHTML(draft.analysisId)}">` : ""}
          <div class="field full"><label for="report-job-select">TrustHire job listing (optional)</label><select id="report-job-select" name="jobId">${jobSelectOptions}</select></div>
          <div class="field"><label for="report-job-title">Job or internship title</label><input id="report-job-title" name="jobTitle" type="text" maxlength="150" value="${escapeHTML(draft.jobTitle || "")}" placeholder="e.g. Remote Onboarding Executive"></div>
          <div class="field"><label for="report-company-name">Company name</label><input id="report-company-name" name="companyName" type="text" maxlength="150" value="${escapeHTML(draft.companyName || "")}" placeholder="e.g. Apex Career Hub"></div>
          <div class="field"><label for="report-recruiter-email">Recruiter email ID</label><input id="report-recruiter-email" name="recruiterEmail" type="email" maxlength="150" value="${escapeHTML(draft.recruiterEmail || "")}" placeholder="suspicious-hr@gmail.com"></div>
          <div class="field"><label for="report-app-url">Application link</label><input id="report-app-url" name="applicationUrl" type="url" maxlength="2048" value="${escapeHTML(draft.applicationUrl || "")}" placeholder="https://example.com/apply"></div>
          <div class="field full"><label for="report-reason">Reason for reporting</label><select id="report-reason" name="reason" required>${reasonOptions.map((r) => `<option value="${escapeHTML(r)}" ${draft.reason === r ? "selected" : ""}>${escapeHTML(r)}</option>`).join("")}</select></div>
          <div class="field full"><label for="report-evidence">Supporting information & evidence</label><textarea id="report-evidence" name="supportingEvidence" required placeholder="Describe what happened (e.g., asked for ₹999 UPI training deposit on WhatsApp, sent fake offer letter)...">${escapeHTML(draft.supportingEvidence || "")}</textarea></div>
          <p class="form-message field full" role="alert"></p>
          <div class="form-actions"><button class="button button-danger" type="submit" ${pending ? "disabled" : ""}>${pending ? "Submitting…" : "Submit suspicious report"}</button><a class="button button-secondary" href="#/dashboard/student/analyze">Back to risk analyzer</a></div>
        </form>
      </div>
      <div class="dash-panel">
        <div class="panel-heading"><h2>Your reported opportunities</h2><span class="status-badge">${reports.status === "loaded" ? `${reports.data.length} submitted` : "—"}</span></div>
        ${historyMarkup}
      </div>`;
  }

  function studentContent(tab) {
    if (tab === "analyze") return studentAnalyzeContent();
    if (tab === "report") return studentReportContent();
    if (tab === "saved") {
      const bookmarks = state.studentData.bookmarks;
      if (bookmarks.status !== "loaded") return studentResourceMessage("bookmarks", "saved jobs");
      return `<div class="panel-heading"><h2>Jobs you bookmarked</h2><a href="#/jobs">Find more jobs →</a></div>${bookmarks.data.length ? `<div class="jobs-results">${bookmarks.data.map((bookmark) => studentJobCard(bookmark.job, { showApply: true })).join("")}</div>` : `<div class="empty-state empty-state-illustrated"><img class="empty-illustration" src="assets/workspace-empty.jpg" alt="" loading="lazy"><strong>No saved listings yet.</strong>Save an approved listing to see it here.<br><a class="button button-secondary button-small" href="#/jobs" style="margin-top:14px">Explore approved jobs</a></div>`}`;
    }
    if (tab === "applications") return studentApplicationsContent();
    if (tab === "profile") return studentProfileContent();
    if (tab === "notifications") return notificationPanel("These sample messages demonstrate how application updates and safety reminders could appear. No real notifications are connected.");
    const jobsResource = state.studentData.jobs;
    const bookmarksResource = state.studentData.bookmarks;
    const applicationsResource = state.studentData.applications;
    const analysesResource = state.studentData.analyses;
    const reportsResource = state.studentData.reports;
    const resourceCount = (resource) => resource.status === "loaded" ? String(resource.data.length) : "—";
    const profileResource = state.studentData.profile;
    const profileMarkup = profileResource.status === "loaded"
      ? `<div class="dash-profile-card-row"><img class="dash-profile-photo" src="assets/profile-avatar.jpg" alt="${escapeHTML(profileResource.data.fullName)}"><div class="dash-profile-summary"><strong>${escapeHTML(profileResource.data.fullName)}</strong><small>${svgIcon("mail")} ${escapeHTML(profileResource.data.email)}</small></div></div>`
      : studentResourceMessage("profile", "profile information");
    const recentAnalysesMarkup = analysesResource.status !== "loaded"
      ? studentResourceMessage("analyses", "analyzed jobs")
      : analysesResource.data.length
        ? `<div class="listing-stack">${analysesResource.data.slice(0, 3).map((item) => `<div class="listing-row analysis-dash-row"><span class="analysis-row-main"><span class="analysis-row-icon" aria-hidden="true">${svgIcon("building")}</span><span><strong>${escapeHTML(item.jobTitle || "Submitted opportunity")} — ${escapeHTML(item.companyName || "External check")} (${escapeHTML(item.riskScore)}/100)</strong><small><span class="analysis-meta-item">${svgIcon("check")} Verified check</span><span class="analysis-meta-item">${svgIcon("calendar")} ${escapeHTML(formatStudentDate(item.analyzedAt))}</span></small></span></span><span class="table-actions">${studentRiskBadge(item)}<button class="button button-secondary button-small" type="button" data-student-view-analysis="${item.analysisId}">Report</button></span></div>`).join("")}</div>`
        : `<div class="empty-state"><strong>No analyses yet.</strong>Paste a job description in <a href="#/dashboard/student/analyze">Risk analyzer</a> to inspect risk indicators.</div>`;
    const recentReportsMarkup = reportsResource.status !== "loaded"
      ? studentResourceMessage("reports", "reported opportunities")
      : reportsResource.data.length
        ? `<div class="listing-stack">${reportsResource.data.slice(0, 3).map((rep) => `<div class="application-row"><span><strong>${escapeHTML(rep.jobTitle || rep.companyName || "Reported job")}</strong><small>${escapeHTML(rep.reason)} · ${escapeHTML(formatStudentDate(rep.createdAt))}</small></span><span class="status-badge pending">${escapeHTML(rep.status)}</span></div>`).join("")}</div>`
        : `<div class="empty-state dash-empty-shield"><span class="empty-shield-icon" aria-hidden="true">${svgIcon("shield")}</span><strong>No suspicious jobs reported yet</strong><span>Keep exploring safely!</span><a class="text-link" href="#/dashboard/student/report" style="margin-top:8px">Report suspicious →</a></div>`;
    const recentSavedMarkup = bookmarksResource.status !== "loaded"
      ? studentResourceMessage("bookmarks", "saved opportunities")
      : bookmarksResource.data.length
        ? `<div class="listing-stack">${bookmarksResource.data.slice(0, 3).map((b) => `<div class="application-row"><span><strong>${escapeHTML(b.job.jobTitle)}</strong><small>${escapeHTML(b.job.companyName || "Company unavailable")}</small></span><button class="button button-secondary button-small" type="button" data-student-job-details="${b.job.jobId}">View</button></div>`).join("")}</div>`
        : `<div class="empty-state"><strong>No saved opportunities yet.</strong>Bookmark jobs while browsing.</div>`;
    const jobsMarkup = jobsResource.status !== "loaded"
      ? studentResourceMessage("jobs", "approved opportunities")
      : jobsResource.data.length
        ? `<div class="jobs-results">${jobsResource.data.slice(0, 2).map((job) => studentJobCard(job)).join("")}</div>`
        : `<div class="empty-state"><strong>No approved listings are available right now.</strong>Please check again later.</div>`;

    return `${stats([["Approved listings", resourceCount(jobsResource), "↑ From TrustHire", "briefcase"], ["Analyzed jobs", resourceCount(analysesResource), "↑ With risk scores", "bookmark"], ["Reported jobs", resourceCount(reportsResource), "Safety reports", "heart"], ["Saved opportunities", resourceCount(bookmarksResource), "Bookmarked by you", "star"]])}
      <div class="dashboard-columns"><div>
        <div class="dash-panel"><div class="panel-heading"><h2><span class="panel-heading-icon" aria-hidden="true">${svgIcon("bars")}</span> Previously analyzed jobs &amp; risk scores</h2><a href="#/dashboard/student/analyze">View all →</a></div>${recentAnalysesMarkup}</div>
        <div class="stay-safe-banner"><span class="stay-safe-icon" aria-hidden="true">${svgIcon("lightbulb")}</span><div class="stay-safe-copy"><strong>Stay Safe, Stay Informed</strong><small>Always verify companies, avoid upfront fees, and report suspicious job postings.</small></div><a class="button button-primary button-small" href="#/#safety">Learn More <span aria-hidden="true">→</span></a></div>
        <div class="dash-panel"><div class="panel-heading"><h2>Approved opportunities</h2><a href="#/jobs">Browse all →</a></div>${jobsMarkup}</div>
      </div>
      <div>
        <div class="dash-panel"><div class="panel-heading"><h2>Your profile</h2><a href="#/dashboard/student/profile">Edit profile →</a></div>${profileMarkup}</div>
        <div class="dash-panel"><div class="panel-heading"><h3>Reported opportunities</h3><a href="#/dashboard/student/report">View all →</a></div>${recentReportsMarkup}</div>
        <div class="dash-panel"><div class="panel-heading"><h3>Saved opportunities</h3><a href="#/dashboard/student/saved">View all →</a></div>${recentSavedMarkup}</div>
        <div class="safety-card"><img class="safety-thumb" src="assets/workspace-empty.jpg" alt="" loading="lazy"><h3>Before you apply</h3><p>Use the Risk analyzer to inspect job descriptions, recruiter emails, and application links before sharing documents or attending interviews.</p><a class="button button-primary button-small" href="#/dashboard/student/analyze">Open risk analyzer →</a></div>
      </div></div>`;
  }

  function studentApplicationsContent() {
    const resource = state.studentData.applications;
    if (resource.status !== "loaded") return studentResourceMessage("applications", "application history");
    if (!resource.data.length) {
      return `<div class="dash-panel"><div class="panel-heading"><h2>Application activity</h2></div><div class="empty-state"><strong>No applications yet.</strong>Applications you submit will appear here with their current status.</div></div>`;
    }

    return `<div class="dash-panel"><div class="panel-heading"><h2>Application activity</h2><span class="status-badge">${resource.data.length} total</span></div><div class="listing-stack">${resource.data.map((application) => `<div class="listing-row"><span><strong>${escapeHTML(application.job.jobTitle)}</strong><small>${escapeHTML(application.job.companyName || "Company information unavailable")} · Applied ${escapeHTML(formatStudentDate(application.appliedAt))}</small></span><span class="table-actions"><span class="status-badge">${escapeHTML(application.status)}</span><button class="button button-secondary button-small" type="button" data-student-job-details="${application.job.jobId}">View job</button></span></div>`).join("")}</div></div>`;
  }

  function studentProfileContent() {
    const resource = state.studentData.profile;
    if (resource.status !== "loaded") return studentResourceMessage("profile", "profile information");
    const profile = resource.data;
    return `<div class="dash-panel"><div class="panel-heading"><h2>Profile information</h2><span class="status-badge">Student account</span></div>
      <div class="profile-avatar-banner"><img class="profile-avatar-photo" src="assets/profile-avatar.jpg" alt="${escapeHTML(profile.fullName)}"><div><strong>${escapeHTML(profile.fullName)}</strong><small>${escapeHTML(profile.email)}</small></div></div>
      <p class="filter-count">You can update your name here. Email changes are not supported by this profile endpoint.</p>
      <form class="dashboard-form" data-student-profile novalidate>
        <div class="field full"><label for="student-profile-name">Full name</label><input id="student-profile-name" name="fullName" type="text" required minlength="2" maxlength="100" value="${escapeHTML(profile.fullName)}"></div>
        <div class="field full"><label for="student-profile-email">Email address</label><input id="student-profile-email" type="email" value="${escapeHTML(profile.email)}" readonly></div>
        ${profile.createdAt ? `<p class="filter-count field full">Member since ${escapeHTML(formatStudentDate(profile.createdAt))}</p>` : ""}
        <p class="form-message field full" role="alert"></p>
        <div class="form-actions"><button class="button button-primary" type="submit">Save profile</button></div>
      </form>
    </div>`;
  }

  function refreshStudentActionControls(jobId) {
    document.querySelectorAll(`[data-student-bookmark="${jobId}"]`).forEach((button) => {
      button.outerHTML = studentBookmarkButton(jobId);
    });
    document.querySelectorAll(`[data-student-apply="${jobId}"]`).forEach((button) => {
      button.outerHTML = studentApplyButton(jobId);
    });
  }

  function updateStudentBookmark(bookmark) {
    const resource = state.studentData.bookmarks;
    const jobId = bookmark.job.jobId;
    resource.data = [
      bookmark,
      ...resource.data.filter((item) => item.job.jobId !== jobId)
    ];
  }

  async function toggleStudentBookmark(jobId) {
    const resource = state.studentData.bookmarks;
    const actionKey = `bookmark:${jobId}`;
    if (state.authUser?.role !== "Student" || resource.status !== "loaded" ||
        state.studentPendingActions.has(actionKey)) return;

    const removing = studentHasBookmark(jobId);
    const requestVersion = state.studentRequestVersion;
    state.studentPendingActions.add(actionKey);
    refreshStudentActionControls(jobId);

    try {
      if (removing) {
        await window.TrustHireApi.delete(`/api/student/bookmarks/${jobId}`);
        resource.data = resource.data.filter((bookmark) => bookmark.job.jobId !== jobId);
        toast("Removed from your saved jobs.");
      } else {
        const bookmark = await window.TrustHireApi.post(`/api/student/bookmarks/${jobId}`);
        if (!bookmark || !isStudentJob(bookmark.job) || bookmark.job.jobId !== jobId) {
          throw new Error("The bookmark endpoint returned data in an unexpected format.");
        }
        updateStudentBookmark(bookmark);
        toast("Added to your saved jobs.");
      }
    } catch (error) {
      if (requestVersion !== state.studentRequestVersion) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      toast(error?.message || "Unable to update your saved jobs. Please try again.");
    } finally {
      if (requestVersion === state.studentRequestVersion) {
        state.studentPendingActions.delete(actionKey);
        render();
        refreshStudentActionControls(jobId);
      }
    }
  }

  function updateStudentApplication(application) {
    const resource = state.studentData.applications;
    const existingIndex = resource.data.findIndex((item) =>
      item.applicationId === application.applicationId ||
      item.job.jobId === application.job.jobId);
    if (existingIndex < 0) {
      resource.data = [application, ...resource.data];
      return;
    }
    resource.data = resource.data.map((item, index) => index === existingIndex ? application : item);
  }

  async function applyToStudentJob(jobId) {
    const resource = state.studentData.applications;
    const actionKey = `apply:${jobId}`;
    if (state.authUser?.role !== "Student" || resource.status !== "loaded" ||
        studentHasApplied(jobId) || state.studentPendingActions.has(actionKey)) return;

    const requestVersion = state.studentRequestVersion;
    state.studentPendingActions.add(actionKey);
    refreshStudentActionControls(jobId);

    try {
      const application = await window.TrustHireApi.post(`/api/student/applications/${jobId}`);
      if (!application || !Number.isInteger(application.applicationId) ||
          typeof application.status !== "string" || !isStudentJob(application.job) ||
          application.job.jobId !== jobId) {
        throw new Error("The application endpoint returned data in an unexpected format.");
      }
      updateStudentApplication(application);
      toast(`Application submitted. Status: ${application.status}.`);
    } catch (error) {
      if (requestVersion !== state.studentRequestVersion) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      if (error?.status === 409) {
        const existing = error.body?.application || error.body?.Application;
        if (existing && Number.isInteger(existing.applicationId) &&
            typeof existing.status === "string" && isStudentJob(existing.job)) {
          updateStudentApplication(existing);
        }
      }
      toast(error?.message || "Unable to submit your application. Please try again.");
    } finally {
      if (requestVersion === state.studentRequestVersion) {
        state.studentPendingActions.delete(actionKey);
        render();
        refreshStudentActionControls(jobId);
      }
    }
  }

  async function saveStudentProfile(form) {
    const fullName = String(new FormData(form).get("fullName") || "").trim();
    const message = form.querySelector(".form-message");
    const submitButton = form.querySelector('[type="submit"]');
    const originalButtonText = submitButton.textContent;
    if (fullName.length < 2 || fullName.length > 100) {
      message.textContent = "Enter your name using 2 to 100 characters.";
      message.classList.add("visible");
      message.classList.remove("info");
      message.setAttribute("role", "alert");
      form.querySelector("#student-profile-name").focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Saving…";
    const requestVersion = state.studentRequestVersion;
    try {
      const profile = await window.TrustHireApi.put("/api/student/profile", { fullName });
      if (!isStudentResourceResponse("profile", profile)) {
        throw new Error("The profile endpoint returned data in an unexpected format.");
      }
      if (requestVersion !== state.studentRequestVersion) return;
      state.studentData.profile = { status: "loaded", data: profile, error: "" };
      state.authUser.fullName = profile.fullName;
      state.authUser.email = profile.email;
      render();
      toast("Your profile was updated.");
    } catch (error) {
      if (requestVersion !== state.studentRequestVersion) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      message.textContent = error?.message || "Unable to update your profile. Please try again.";
      message.classList.add("visible");
      message.classList.remove("info");
      message.setAttribute("role", "alert");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  }

  function showStudentAnalysisModal(analysisId) {
    const list = state.studentData.analyses.status === "loaded" ? state.studentData.analyses.data : [];
    const item = list.find((a) => a.analysisId === Number(analysisId)) ||
      (state.latestStudentAnalysis?.analysisId === Number(analysisId) ? state.latestStudentAnalysis : null);
    if (!item) return;
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.remove());
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="student-analysis-modal-title">
      <button class="modal-close" type="button" data-close-modal aria-label="Close analysis report">×</button>
      <div id="student-analysis-modal-title">${studentRiskReportCard(item)}</div>
    </section>`;
    document.body.append(modal);
    modal.querySelector(".modal-close").focus();
    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest("[data-close-modal]")) modal.remove();
    });
  }

  function prefillAnalyzeSample(kind) {
    if (kind === "suspicious") {
      state.studentAnalyzeDraft = {
        jobTitle: "Remote Data Entry & Onboarding Executive",
        companyName: "QuickEarn Solutions",
        recruiterEmail: "quickhiring2026@gmail.com",
        applicationUrl: "https://bit.ly/quick-join-2026",
        salary: "85000",
        hasRegistrationFee: true,
        description:
          "Urgent bulk hiring! Direct joining with no interview required. Earn 5000 per day copy-paste work from home. Contact HR immediately on WhatsApp or Telegram. Refundable security deposit and registration fee of Rs 999 via UPI is required before onboarding along with Aadhaar and bank account details."
      };
    } else {
      state.studentAnalyzeDraft = {
        jobTitle: "Software Engineer Intern",
        companyName: "PayVeda FinTech Pvt. Ltd.",
        recruiterEmail: "talent@payveda.in",
        applicationUrl: "https://payveda.in/careers/intern",
        salary: "35000",
        hasRegistrationFee: false,
        description:
          "Collaborate with backend engineers on Java Spring Boot APIs, PostgreSQL schema design, and automated JUnit testing. Selection involves a technical assignment followed by two video interviews with the engineering team."
      };
    }
    state.latestStudentAnalysis = null;
    render();
  }

  async function submitStudentAnalysis(form) {
    const formData = new FormData(form);
    const jobTitle = String(formData.get("jobTitle") || "").trim();
    const companyName = String(formData.get("companyName") || "").trim();
    const recruiterEmail = String(formData.get("recruiterEmail") || "").trim();
    const applicationUrl = String(formData.get("applicationUrl") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const salaryRaw = String(formData.get("salary") || "").trim();
    const hasRegistrationFee = formData.get("hasRegistrationFee") === "on";

    state.studentAnalyzeDraft = {
      jobTitle,
      companyName,
      recruiterEmail,
      applicationUrl,
      salary: salaryRaw,
      hasRegistrationFee,
      description
    };

    const message = form.querySelector(".form-message");
    if (!description || description.length < 15) {
      message.textContent = "Paste a job or internship description (at least 15 characters).";
      message.classList.add("visible");
      message.classList.remove("info");
      form.querySelector("#analyze-description")?.focus();
      return;
    }
    if (applicationUrl && !isHttpUrl(applicationUrl)) {
      message.textContent = "Enter a valid HTTP or HTTPS application link.";
      message.classList.add("visible");
      message.classList.remove("info");
      form.querySelector("#analyze-app-url")?.focus();
      return;
    }

    if (state.studentPendingActions.has("analyze")) return;
    state.studentPendingActions.add("analyze");
    const submitBtn = form.querySelector('[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "Analyzing…";
    const requestVersion = state.studentRequestVersion;

    try {
      const payload = {
        jobTitle: jobTitle || null,
        companyName: companyName || null,
        recruiterEmail: recruiterEmail || null,
        applicationUrl: applicationUrl || null,
        description,
        salary: salaryRaw ? Number(salaryRaw) : null,
        hasRegistrationFee
      };
      const report = await window.TrustHireApi.post("/api/student/analyze", payload);
      if (!isStudentAnalysis(report)) {
        throw new Error("The risk analysis endpoint returned an unexpected format.");
      }
      if (requestVersion !== state.studentRequestVersion) return;
      state.latestStudentAnalysis = report;
      if (state.studentData.analyses.status === "loaded") {
        state.studentData.analyses.data = [
          report,
          ...state.studentData.analyses.data.filter((item) => item.analysisId !== report.analysisId)
        ];
      } else {
        state.studentData.analyses = { status: "loaded", data: [report], error: "" };
      }
      state.studentPendingActions.delete("analyze");
      render();
      toast(`Risk analysis complete: ${report.riskScore}/100 (${report.riskLevel} Risk).`);
    } catch (error) {
      if (requestVersion !== state.studentRequestVersion) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      message.textContent = error?.message || "Unable to analyze this opportunity.";
      message.classList.add("visible");
      message.classList.remove("info");
    } finally {
      state.studentPendingActions.delete("analyze");
      if (submitBtn.isConnected) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Analyze opportunity →";
      }
    }
  }

  async function runQuickJobRiskCheck(jobId) {
    const numericId = Number(jobId);
    if (!Number.isInteger(numericId) || numericId < 1 || state.authUser?.role !== "Student") return;
    if (state.studentPendingActions.has(`analyze:${numericId}`)) return;
    state.studentPendingActions.add(`analyze:${numericId}`);
    const requestVersion = state.studentRequestVersion;
    try {
      const report = await window.TrustHireApi.post("/api/student/analyze", { jobId: numericId });
      if (!isStudentAnalysis(report)) {
        throw new Error("The risk analysis endpoint returned an unexpected format.");
      }
      if (requestVersion !== state.studentRequestVersion) return;
      state.latestStudentAnalysis = report;
      if (state.studentData.analyses.status === "loaded") {
        state.studentData.analyses.data = [
          report,
          ...state.studentData.analyses.data.filter((item) => item.analysisId !== report.analysisId)
        ];
      } else {
        state.studentData.analyses = { status: "loaded", data: [report], error: "" };
      }
      showStudentAnalysisModal(report.analysisId);
      toast(`Job #${numericId} analyzed: ${report.riskScore}/100 (${report.riskLevel} Risk).`);
    } catch (error) {
      if (requestVersion !== state.studentRequestVersion) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      toast(error?.message || "Unable to analyze this listing.");
    } finally {
      state.studentPendingActions.delete(`analyze:${numericId}`);
    }
  }

  function startReportFromAnalysis(analysisId) {
    const list = state.studentData.analyses.status === "loaded" ? state.studentData.analyses.data : [];
    const item = list.find((a) => a.analysisId === Number(analysisId)) ||
      (state.latestStudentAnalysis?.analysisId === Number(analysisId) ? state.latestStudentAnalysis : null);
    if (!item) return;
    const summaryReasons = item.findings.map((f) => `${f.ruleName} (+${f.points}): ${f.explanation}`).join("\n");
    state.studentReportDraft = {
      analysisId: item.analysisId,
      jobId: item.jobId || "",
      jobTitle: item.jobTitle || "",
      companyName: item.companyName || "",
      recruiterEmail: item.recruiterEmail || "",
      applicationUrl: item.applicationUrl || "",
      reason: item.findings[0]?.ruleName?.includes("Fee")
        ? "Upfront registration or training fee"
        : item.findings[0]?.ruleName?.includes("Messaging")
          ? "WhatsApp / Telegram informal hiring request"
          : "Other suspicious activity",
      supportingEvidence: summaryReasons
        ? `Risk Score ${item.riskScore}/100 (${item.riskCategory}). Triggered indicators:\n${summaryReasons}`
        : `Analyzed opportunity (Risk Score ${item.riskScore}/100).`
    };
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.remove());
    navigate("/dashboard/student/report");
  }

  function startReportFromJob(jobId) {
    const jobs = state.studentData.jobs.status === "loaded" ? state.studentData.jobs.data : [];
    const job = jobs.find((j) => j.jobId === Number(jobId));
    state.studentReportDraft = job
      ? {
          jobId: job.jobId,
          jobTitle: job.jobTitle,
          companyName: job.companyName || "",
          recruiterEmail: job.recruiterEmail || "",
          applicationUrl: job.applicationUrl || "",
          reason: job.hasRegistrationFee ? "Upfront registration or training fee" : "Other suspicious activity",
          supportingEvidence: ""
        }
      : { jobId: Number(jobId) || "" };
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.remove());
    navigate("/dashboard/student/report");
  }

  async function submitStudentReport(form) {
    const formData = new FormData(form);
    const jobIdRaw = String(formData.get("jobId") || "").trim();
    const analysisIdRaw = String(formData.get("analysisId") || "").trim();
    const jobTitle = String(formData.get("jobTitle") || "").trim();
    const companyName = String(formData.get("companyName") || "").trim();
    const recruiterEmail = String(formData.get("recruiterEmail") || "").trim();
    const applicationUrl = String(formData.get("applicationUrl") || "").trim();
    const reason = String(formData.get("reason") || "").trim();
    const supportingEvidence = String(formData.get("supportingEvidence") || "").trim();

    state.studentReportDraft = {
      jobId: jobIdRaw,
      analysisId: analysisIdRaw,
      jobTitle,
      companyName,
      recruiterEmail,
      applicationUrl,
      reason,
      supportingEvidence
    };

    const message = form.querySelector(".form-message");
    if (!reason) {
      message.textContent = "Choose a reason for your report.";
      message.classList.add("visible");
      message.classList.remove("info");
      return;
    }
    if (!jobIdRaw && !companyName && !recruiterEmail && !applicationUrl && !jobTitle) {
      message.textContent = "Provide a job listing ID, company name, recruiter email, or application link.";
      message.classList.add("visible");
      message.classList.remove("info");
      return;
    }
    if (!supportingEvidence) {
      message.textContent = "Provide supporting details about what made this opportunity suspicious.";
      message.classList.add("visible");
      message.classList.remove("info");
      form.querySelector("#report-evidence")?.focus();
      return;
    }
    if (applicationUrl && !isHttpUrl(applicationUrl)) {
      message.textContent = "Enter a valid HTTP or HTTPS application link.";
      message.classList.add("visible");
      message.classList.remove("info");
      return;
    }

    if (state.studentPendingActions.has("report")) return;
    state.studentPendingActions.add("report");
    const submitBtn = form.querySelector('[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting…";
    const requestVersion = state.studentRequestVersion;

    try {
      const payload = {
        jobId: jobIdRaw ? Number(jobIdRaw) : null,
        analysisId: analysisIdRaw ? Number(analysisIdRaw) : null,
        jobTitle: jobTitle || null,
        companyName: companyName || null,
        recruiterEmail: recruiterEmail || null,
        applicationUrl: applicationUrl || null,
        reason,
        supportingEvidence,
        description: supportingEvidence
      };
      const created = await window.TrustHireApi.post("/api/student/reports", payload);
      if (!isStudentReport(created)) {
        throw new Error("The report endpoint returned an unexpected format.");
      }
      if (requestVersion !== state.studentRequestVersion) return;
      state.studentReportDraft = null;
      if (state.studentData.reports.status === "loaded") {
        state.studentData.reports.data = [created, ...state.studentData.reports.data];
      } else {
        state.studentData.reports = { status: "loaded", data: [created], error: "" };
      }
      state.studentPendingActions.delete("report");
      render();
      toast("Report submitted. Thank you for helping keep TrustHire safe.");
    } catch (error) {
      if (requestVersion !== state.studentRequestVersion) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      message.textContent = error?.message || "Unable to submit your report.";
      message.classList.add("visible");
      message.classList.remove("info");
    } finally {
      state.studentPendingActions.delete("report");
      if (submitBtn.isConnected) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit suspicious report";
      }
    }
  }

  function studentJobDetailsMarkup(job) {
    const tile = (label, value) => `<div class="info-tile"><span>${label}</span><strong>${value}</strong></div>`;
    return `<span class="eyebrow">Approved opportunity · Job #${escapeHTML(job.jobId)}</span>
      <h2 id="student-job-modal-title">${escapeHTML(job.jobTitle)}</h2>
      <p>${escapeHTML(job.companyName || "Company information unavailable")}${job.domain ? ` · ${escapeHTML(job.domain)}` : ""}</p>
      ${studentVerificationLabel(job)}
      ${job.hasRegistrationFee ? `<div class="modal-warning"><strong>Warning: This job requires a registration fee. Exercise caution before proceeding.</strong> Verify the opportunity independently before proceeding.</div>` : ""}
      <div class="profile-grid" style="margin-top:16px">
        ${tile("Job ID", `#${escapeHTML(job.jobId)}`)}
        ${tile("Domain", escapeHTML(job.domain || "General"))}
        ${tile("Location", escapeHTML(job.location || "Flexible"))}
        ${tile("Experience / Fresher", escapeHTML(job.experienceLevel || "Not specified"))}
        ${tile("Salary", job.salary === null || job.salary === undefined ? "Not listed" : `₹${escapeHTML(new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(job.salary)))} / mo`)}
        ${tile("Recruiter email", escapeHTML(job.recruiterEmail || "Not provided"))}
        ${tile("Job status", escapeHTML(job.jobStatus))}
        ${tile("Application link", isHttpUrl(job.applicationUrl) ? `<a href="${escapeHTML(job.applicationUrl)}" target="_blank" rel="noopener noreferrer">Open career link</a>` : escapeHTML(job.applicationUrl || "Apply via TrustHire"))}
      </div>
      ${renderJobTagRow("Technologies", job.technologies, "tech")}
      ${renderJobTagRow("Skills", job.skills, "skill")}
      <div class="job-detail-section"><h3>About this role</h3><p>${escapeHTML(job.description)}</p></div>
      <div id="student-job-action-status">${state.studentData.applications.status === "error" ? `<div class="preview-banner" role="alert"><span>ⓘ</span><span>${escapeHTML(state.studentData.applications.error)} <button class="button button-secondary button-small" type="button" data-student-retry="applications">Retry applications</button></span></div>` : ""}</div>
      <div style="display:flex;gap:9px;margin-top:20px;flex-wrap:wrap">${studentBookmarkButton(job.jobId)}${studentApplyButton(job.jobId)}<button class="button button-secondary button-small" type="button" data-student-analyze-job="${job.jobId}">Check risk</button><button class="button button-danger button-small" type="button" data-student-report-job="${job.jobId}">Report suspicious</button></div>`;
  }

  function refreshOpenStudentJobDetails() {
    document.querySelectorAll(".modal-backdrop").forEach((modal) => {
      if (!modal.studentJob) return;
      const content = modal.querySelector("[data-student-job-detail-content]");
      if (content) content.innerHTML = studentJobDetailsMarkup(modal.studentJob);
    });
  }

  function showStudentJobDetails(jobId) {
    const numericJobId = Number(jobId);
    if (!Number.isInteger(numericJobId) || numericJobId < 1 ||
        state.authUser?.role !== "Student") return;
    ensureStudentResources(["bookmarks", "applications"]);
    document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.remove());

    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="student-job-modal-title">
      <button class="modal-close" type="button" data-close-modal aria-label="Close job details">×</button>
      <div data-student-job-detail-content><div class="empty-state" role="status"><strong>Loading job details…</strong>Please wait while TrustHire retrieves this approved listing.</div></div>
    </section>`;
    document.body.append(modal);
    modal.querySelector(".modal-close").focus();
    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest("[data-close-modal]")) modal.remove();
    });

    const requestVersion = state.studentRequestVersion;
    window.TrustHireApi.get(`/api/student/jobs/${numericJobId}`).then((job) => {
      if (requestVersion !== state.studentRequestVersion || !modal.isConnected) return;
      if (!isStudentJob(job) || job.jobId !== numericJobId) {
        throw new Error("The job details endpoint returned data in an unexpected format.");
      }
      modal.studentJob = job;
      modal.querySelector("[data-student-job-detail-content]").innerHTML = studentJobDetailsMarkup(job);
    }).catch((error) => {
      if (requestVersion !== state.studentRequestVersion || !modal.isConnected) return;
      if (error?.status === 401) {
        expireStudentSession();
        return;
      }
      modal.querySelector("[data-student-job-detail-content]").innerHTML =
        `<div class="empty-state" role="alert"><strong>Unable to load job details.</strong>${escapeHTML(error?.message || "Please try again.")}<br><button class="button button-secondary button-small" type="button" data-student-detail-retry="${numericJobId}">Try again</button></div>`;
    });
  }

  function notificationPanel(message) {
    return `<div class="dash-panel"><div class="panel-heading"><h2>Recent updates</h2><span class="status-badge pending">Preview</span></div><p class="filter-count" style="margin-bottom:10px">${escapeHTML(message)}</p><div class="notification-row"><span class="notification-icon">!</span><p>Remember: take care with requests for money or sensitive information.<small>Safety reminder · Preview</small></p></div><div class="notification-row"><span class="notification-icon">↗</span><p>Live updates will appear here after API integration.<small>System · Preview</small></p></div></div>`;
  }

  function recruiterStatusBadge(status) {
    const normalized = String(status || "").toLowerCase();
    const modifier = normalized.includes("reject") || normalized.includes("withdraw")
      ? " rejected"
      : normalized.includes("pending") || normalized.includes("unverified")
        ? " pending"
        : "";
    return `<span class="status-badge${modifier}">${escapeHTML(status || "Status unavailable")}</span>`;
  }

  function recruiterResourceMessage(resource, label, retryKey, resourceId = null) {
    if (resource?.status === "loading" || resource?.status === "idle") {
      return `<div class="empty-state" role="status"><strong>Loading ${escapeHTML(label)}…</strong>Please wait.</div>`;
    }
    if (resource?.status === "error") {
      const idAttribute = resourceId === null ? "" : ` data-resource-id="${resourceId}"`;
      return `<div class="empty-state" role="alert"><strong>Unable to load ${escapeHTML(label)}.</strong>${escapeHTML(resource.error)}<br><button class="button button-secondary button-small" type="button" data-recruiter-retry="${escapeHTML(retryKey)}"${idAttribute}>Try again</button></div>`;
    }
    return "";
  }

  function recruiterCompanyStatusForJob(job) {
    const companies = state.recruiterData.companies;
    if (companies.status !== "loaded") return "Company status unavailable";
    const company = companies.data.find((item) => item.companyId === job.companyId);
    return company?.verificationStatus || "Company status unavailable";
  }

  function recruiterJobRow(job) {
    const companyStatus = recruiterCompanyStatusForJob(job);
    const withdrawn = job.jobStatus.toLowerCase() === "withdrawn";
    const actionError = state.recruiterActionErrors.get(`withdraw:${job.jobId}`);
    const detailsLine = [
      `Job #${job.jobId}`,
      job.domain || "",
      job.location || "",
      job.experienceLevel || "",
      job.salary !== null && job.salary !== undefined ? `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(job.salary))}/mo` : ""
    ].filter(Boolean).join(" · ");
    return `<article class="listing-row recruiter-listing" data-recruiter-job="${job.jobId}">
      <div class="recruiter-listing-copy"><strong>${escapeHTML(job.jobTitle)}</strong><small>${escapeHTML(job.companyName)} · Verification: ${escapeHTML(companyStatus)} · ${escapeHTML(job.recruiterEmail || "Recruiter email unavailable")}</small><small>${escapeHTML(detailsLine)}</small>${renderJobTagRow("Tech", job.technologies, "tech")}${renderJobTagRow("Skills", job.skills, "skill")}</div>
      <div class="recruiter-listing-actions"><span>${recruiterStatusBadge(job.jobStatus)}</span><button class="button button-secondary button-small" type="button" data-recruiter-job-details="${job.jobId}">Details</button><button class="button button-secondary button-small" type="button" data-edit-recruiter-job="${job.jobId}">Edit</button><button class="button button-secondary button-small" type="button" data-recruiter-job-applicants="${job.jobId}">Applicants</button>${withdrawn ? `<button class="button button-secondary button-small" type="button" disabled>Withdrawn</button>` : `<button class="button button-danger button-small" type="button" data-withdraw-recruiter-job="${job.jobId}" ${state.recruiterPendingActions.has(`withdraw:${job.jobId}`) ? "disabled" : ""}>${state.recruiterPendingActions.has(`withdraw:${job.jobId}`) ? "Withdrawing…" : "Withdraw listing"}</button>`}</div>
      ${job.hasRegistrationFee ? `<p class="job-warning" role="note">Warning: This job requires a registration fee. Exercise caution before proceeding.</p>` : ""}
      ${actionError ? `<p class="form-message field full visible" role="alert">${escapeHTML(actionError)}</p>` : ""}
    </article>`;
  }

  function recruiterProfileContent() {
    const resource = state.recruiterData.profile;
    if (resource.status !== "loaded") return recruiterResourceMessage(resource, "profile", "profile");
    const profile = resource.data;
    return `<div class="dash-panel"><div class="panel-heading"><h2>Profile information</h2><span class="status-badge">Recruiter account</span></div>
      <p class="filter-count">Update your name here. Email changes are not supported by this profile endpoint.</p>
      <form class="dashboard-form" id="recruiter-profile-form" novalidate>
        <div class="field full"><label for="recruiter-profile-name">Full name</label><input id="recruiter-profile-name" name="fullName" type="text" required minlength="2" maxlength="100" value="${escapeHTML(profile.fullName)}"></div>
        <div class="field full"><label for="recruiter-profile-email">Email address</label><input id="recruiter-profile-email" type="email" value="${escapeHTML(profile.email)}" readonly></div>
        ${profile.createdAt ? `<p class="filter-count field full">Member since ${escapeHTML(formatStudentDate(profile.createdAt))}</p>` : ""}
        <p class="form-message field full" role="alert"></p>
        <div class="form-actions"><button class="button button-primary" type="submit" ${state.recruiterPendingActions.has("profile") ? "disabled" : ""}>${state.recruiterPendingActions.has("profile") ? "Saving…" : "Save profile"}</button></div>
      </form>
    </div>`;
  }

  function recruiterCompanyForm(company, mode) {
    const updating = mode === "update";
    return `<div class="dash-panel"><div class="panel-heading"><h2>${updating ? "Update company details" : "Add a company"}</h2>${updating ? recruiterStatusBadge(company.verificationStatus) : ""}</div>
      <form class="dashboard-form" id="recruiter-company-form" data-company-mode="${updating ? "update" : "create"}" data-company-id="${updating ? company.companyId : ""}" novalidate>
        <div class="field full"><label for="recruiter-company-name">Company name</label><input id="recruiter-company-name" name="companyName" required minlength="2" maxlength="150" value="${escapeHTML(updating ? company.companyName : "")}" autocomplete="organization"></div>
        <div class="field"><label for="recruiter-company-domain">Official domain</label><input id="recruiter-company-domain" name="officialDomain" maxlength="255" value="${escapeHTML(updating ? company.officialDomain || "" : "")}" placeholder="example.com"></div>
        <div class="field"><label for="recruiter-company-website">Website URL</label><input id="recruiter-company-website" name="websiteUrl" type="url" maxlength="500" value="${escapeHTML(updating ? company.websiteUrl || "" : "")}" placeholder="https://example.com"></div>
        <p class="form-message field full" role="alert"></p>
        <div class="form-actions"><button class="button button-primary" type="submit" ${state.recruiterPendingActions.has("company:save") ? "disabled" : ""}>${state.recruiterPendingActions.has("company:save") ? "Saving…" : updating ? "Save company changes" : "Create company"}</button><button class="button button-secondary" type="button" data-company-form-cancel>Cancel</button></div>
      </form>
    </div>`;
  }

  function recruiterCompanyContent() {
    const companiesResource = state.recruiterData.companies;
    if (companiesResource.status !== "loaded") {
      return recruiterResourceMessage(companiesResource, "companies", "companies");
    }

    const companyId = selectedRecruiterCompanyId();
    const companiesList = companiesResource.data.length
      ? `<div class="recruiter-company-list">${companiesResource.data.map((company) => `<button class="recruiter-company-choice ${company.companyId === companyId ? "active" : ""}" type="button" data-select-recruiter-company="${company.companyId}" aria-pressed="${company.companyId === companyId}"><span><strong>${escapeHTML(company.companyName)}</strong><small>Company #${company.companyId}</small></span>${recruiterStatusBadge(company.verificationStatus)}</button>`).join("")}</div>`
      : `<div class="empty-state"><strong>No companies added yet.</strong>Create a company profile before posting a job.</div>`;
    const addCompanyButton = state.recruiterCompanyFormMode === "create" ? "" :
      `<button class="button button-secondary button-small" type="button" data-company-form-mode="create">+ Add company</button>`;

    if (!companyId) {
      return `${companiesList}${recruiterCompanyForm(null, "create")}`;
    }

    const details = state.recruiterData.companyDetails.get(companyId);
    const verification = state.recruiterData.verification.get(companyId);
    const isCreating = state.recruiterCompanyFormMode === "create";
    const isEditing = state.recruiterCompanyFormMode === "edit";
    let companyPanel = "";
    if (isCreating) {
      companyPanel = recruiterCompanyForm(null, "create");
    } else if (isEditing) {
      companyPanel = details?.status === "loaded"
        ? recruiterCompanyForm(details.data, "update")
        : recruiterResourceMessage(details, "company details", "companyDetails", companyId);
    } else if (!details || details.status !== "loaded") {
      companyPanel = recruiterResourceMessage(details, "company details", "companyDetails", companyId);
    } else {
      const company = details.data;
      const statusResource = verification?.status === "loaded"
        ? `<p class="recruiter-verification-note"><strong>TrustHire verification status:</strong> ${recruiterStatusBadge(verification.data.verificationStatus)} <span>A verification status is a signal, not a guarantee of genuineness.</span></p>`
        : recruiterResourceMessage(verification, "verification status", "verification", companyId);
      const actionError = state.recruiterActionErrors.get(`verify-company:${companyId}`);
      const pending = state.recruiterPendingActions.has(`verify-company:${companyId}`);
      const verified = verification?.status === "loaded" &&
        verification.data.verificationStatus === "Verified";
      companyPanel = `<div class="dash-panel"><div class="panel-heading"><h2>${escapeHTML(company.companyName)}</h2>${recruiterStatusBadge(company.verificationStatus)}</div>
        ${statusResource}
        <div class="profile-grid"><div class="info-tile"><span>Official domain</span><strong>${escapeHTML(company.officialDomain || "Not provided")}</strong></div><div class="info-tile"><span>Website</span><strong>${isHttpUrl(company.websiteUrl) ? `<a href="${escapeHTML(company.websiteUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(company.websiteUrl)}</a>` : escapeHTML(company.websiteUrl || "Not provided")}</strong></div></div>
        ${actionError ? `<p class="form-message visible" role="alert">${escapeHTML(actionError)}</p>` : ""}
        <div class="recruiter-inline-actions"><button class="button button-secondary button-small" type="button" data-company-form-mode="edit">Edit company details</button>${verified ? `<span class="filter-count">Verified status recorded by TrustHire.</span>` : `<button class="button button-primary button-small" type="button" data-submit-company-verification="${companyId}" ${pending || verification?.status !== "loaded" ? "disabled" : ""}>${pending ? "Submitting…" : "Submit for verification"}</button>`}</div>
      </div>`;
    }

    return `<div class="dashboard-columns"><div class="dash-panel"><div class="panel-heading"><h2>Your companies</h2>${addCompanyButton}</div>${companiesList}</div><div>${companyPanel}</div></div>`;
  }

  function recruiterJobsContent() {
    const jobsResource = state.recruiterData.jobs;
    if (jobsResource.status !== "loaded") return recruiterResourceMessage(jobsResource, "job listings", "jobs");
    const companiesResource = state.recruiterData.companies;
    if (companiesResource.status === "loading" || companiesResource.status === "idle" || companiesResource.status === "error") {
      return `${recruiterResourceMessage(companiesResource, "company verification statuses", "companies")}`;
    }
    return `<div class="dash-panel"><div class="panel-heading"><h2>Your job listings</h2><a class="button button-primary button-small" href="#/dashboard/recruiter/post-job">+ Post a job</a></div>
      ${jobsResource.data.length
        ? `<div class="listing-stack">${jobsResource.data.map(recruiterJobRow).join("")}</div>`
        : `<div class="empty-state"><strong>No job listings yet.</strong>Choose a company and create your first listing.</div>`}
    </div>`;
  }

  function recruiterJobForm() {
    const companies = state.recruiterData.companies;
    if (companies.status !== "loaded") return recruiterResourceMessage(companies, "companies", "companies");
    if (!companies.data.length) {
      return `<div class="empty-state"><strong>Add a company first.</strong>Job listings must be linked to a company you own.<br><a class="button button-secondary button-small" href="#/dashboard/recruiter/company" style="margin-top:14px">Manage companies</a></div>`;
    }

    let job = null;
    let isEditing = Boolean(state.editingRecruiterJobId);
    if (isEditing) {
      const detail = state.recruiterData.jobDetails.get(state.editingRecruiterJobId);
      if (detail?.status !== "loaded") {
        return recruiterResourceMessage(detail, "job details", "jobDetails", state.editingRecruiterJobId);
      }
      job = detail.data;
    }

    const actionPending = state.recruiterPendingActions.has("job:save");
    const companyOptions = companies.data.map((company) => `<option value="${company.companyId}" ${company.companyId === (job?.companyId || companies.data[0].companyId) ? "selected" : ""}>${escapeHTML(company.companyName)} · ${escapeHTML(company.verificationStatus)}</option>`).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>${isEditing ? "Edit job listing" : "New job listing"}</h2>${isEditing ? recruiterStatusBadge(job.jobStatus) : ""}</div>
      <p class="filter-count">Choose a company you manage. Editing listing details may return the listing to Pending review.</p>
      <form class="dashboard-form" id="recruiter-job-form" data-job-id="${isEditing ? job.jobId : ""}" novalidate>
        <div class="field full"><label for="recruiter-job-company">Company</label><select id="recruiter-job-company" name="companyId" required>${companyOptions}</select></div>
        <div class="field"><label for="recruiter-job-title">Job title</label><input id="recruiter-job-title" name="jobTitle" type="text" required minlength="2" maxlength="150" value="${escapeHTML(job?.jobTitle || "")}"></div>
        <div class="field"><label for="recruiter-job-domain">Domain / Industry</label><input id="recruiter-job-domain" name="domain" type="text" maxlength="100" value="${escapeHTML(job?.domain || "")}" placeholder="e.g. FinTech, Healthcare AI, Cloud"></div>
        <div class="field"><label for="recruiter-job-location">Location</label><input id="recruiter-job-location" name="location" type="text" maxlength="150" value="${escapeHTML(job?.location || "")}" placeholder="e.g. Bengaluru, Karnataka (Hybrid)"></div>
        <div class="field"><label for="recruiter-job-experience">Experience / Fresher required</label><input id="recruiter-job-experience" name="experienceLevel" type="text" maxlength="120" value="${escapeHTML(job?.experienceLevel || "")}" placeholder="e.g. Fresher (0–1 yr) or Experienced (2–4 yrs)"></div>
        <div class="field"><label for="recruiter-job-tech">Technologies</label><input id="recruiter-job-tech" name="technologies" type="text" maxlength="300" value="${escapeHTML(job?.technologies || "")}" placeholder="Comma-separated, e.g. React, Node.js, PostgreSQL"></div>
        <div class="field"><label for="recruiter-job-skills">Key skills</label><input id="recruiter-job-skills" name="skills" type="text" maxlength="400" value="${escapeHTML(job?.skills || "")}" placeholder="Comma-separated, e.g. REST APIs, System Design"></div>
        <div class="field"><label for="recruiter-job-salary">Monthly salary in INR (optional)</label><input id="recruiter-job-salary" name="salary" type="number" min="0" max="9999999999.99" step="any" value="${job?.salary ?? ""}" placeholder="e.g. 65000"></div>
        <div class="field"><label for="recruiter-job-email">Recruiter email ID (optional)</label><input id="recruiter-job-email" name="recruiterEmail" type="email" maxlength="150" value="${escapeHTML(job?.recruiterEmail || state.authUser?.email || "")}" placeholder="talent@company.com"></div>
        <div class="field full"><label for="recruiter-job-url">Application URL (optional)</label><input id="recruiter-job-url" name="applicationUrl" type="url" maxlength="2048" value="${escapeHTML(job?.applicationUrl || "")}" placeholder="https://example.com/apply"></div>
        <div class="field full"><label for="recruiter-job-description">Job description</label><textarea id="recruiter-job-description" name="description" required>${escapeHTML(job?.description || "")}</textarea></div>
        <div class="field full"><label class="check-label"><input type="checkbox" name="hasRegistrationFee" ${job?.hasRegistrationFee ? "checked" : ""}> This job requires a registration fee</label></div>
        <div class="field full"><div class="warning-callout">Candidates should never be asked to pay to apply. Any declared fee will be clearly flagged to job seekers.</div></div>
        <p class="form-message field full" role="alert"></p>
        <div class="form-actions"><button class="button button-primary" type="submit" ${actionPending ? "disabled" : ""}>${actionPending ? "Saving…" : isEditing ? "Save job changes" : "Create job listing"}</button><a class="button button-secondary" href="#/dashboard/recruiter/jobs">Cancel</a></div>
      </form>
    </div>`;
  }

  function recruiterApplicationStatusOptions(status) {
    const transitions = {
      Submitted: ["Reviewing", "Rejected"],
      Reviewing: ["Shortlisted", "Rejected"],
      Shortlisted: ["Accepted", "Rejected"]
    };
    return [status, ...(transitions[status] || [])];
  }

  function recruiterApplicantList() {
    const jobs = state.recruiterData.jobs;
    if (jobs.status !== "loaded") return recruiterResourceMessage(jobs, "job listings", "jobs");
    if (!jobs.data.length) return `<div class="empty-state"><strong>No job listings to review.</strong>Applicants will appear here after candidates apply to your jobs.</div>`;
    const jobId = selectedRecruiterJobId();
    const selectedJob = jobs.data.find((job) => job.jobId === jobId);
    const resource = state.recruiterData.applicants.get(jobId);
    const jobOptions = jobs.data.map((job) => `<option value="${job.jobId}" ${job.jobId === jobId ? "selected" : ""}>${escapeHTML(job.jobTitle)} · ${escapeHTML(job.companyName)}</option>`).join("");
    const rows = resource?.status === "loaded"
      ? resource.data.length
        ? `<div class="listing-stack">${resource.data.map((applicant) => `<article class="listing-row"><span><strong>${escapeHTML(applicant.studentFullName)}</strong><small>${escapeHTML(applicant.studentEmail)} · ${escapeHTML(applicant.jobTitle)} · Applied ${escapeHTML(formatStudentDate(applicant.appliedAt))}</small></span><span class="table-actions">${recruiterStatusBadge(applicant.status)}<button class="button button-secondary button-small" type="button" data-recruiter-applicant-details="${applicant.applicationId}">View applicant</button></span></article>`).join("")}</div>`
        : `<div class="empty-state"><strong>No applicants yet.</strong>Applications for this listing will appear here.</div>`
      : recruiterResourceMessage(resource, "applicants", "applicants", jobId);
    return `<div class="dash-panel"><div class="panel-heading"><h2>Applicants</h2>${selectedJob ? recruiterStatusBadge(selectedJob.jobStatus) : ""}</div>
      <div class="field recruiter-applicant-filter"><label for="recruiter-applicant-job">Choose a job listing</label><select id="recruiter-applicant-job" data-recruiter-job-select>${jobOptions}</select></div>${rows}
    </div>`;
  }

  function recruiterOverviewContent() {
    const jobs = state.recruiterData.jobs;
    const companies = state.recruiterData.companies;
    if (jobs.status !== "loaded" || companies.status !== "loaded") {
      return `${jobs.status !== "loaded" ? recruiterResourceMessage(jobs, "job listings", "jobs") : ""}${companies.status !== "loaded" ? recruiterResourceMessage(companies, "companies", "companies") : ""}`;
    }
    const activeCount = jobs.data.filter((job) => job.jobStatus.toLowerCase() !== "withdrawn").length;
    const pendingCount = jobs.data.filter((job) => job.jobStatus.toLowerCase() === "pending").length;
    const verifiedCount = companies.data.filter((company) => company.verificationStatus.toLowerCase() === "verified").length;
    const recent = jobs.data.slice(0, 4);
    return `${stats([["Active listings", String(activeCount), "Not withdrawn"], ["Applicants", "—", "Select a listing to review"], ["Pending review", String(pendingCount), "Awaiting job review"], ["Verified companies", String(verifiedCount), `of ${companies.data.length} companies`]])}
      <div class="dashboard-columns"><div class="dash-panel"><div class="panel-heading"><h2>Recent job listings</h2><a href="#/dashboard/recruiter/jobs">Manage jobs →</a></div>${recent.length ? `<div class="listing-stack">${recent.map(recruiterJobRow).join("")}</div>` : `<div class="empty-state"><strong>No job listings yet.</strong><a href="#/dashboard/recruiter/post-job">Post your first job</a></div>`}</div>
      <div><div class="safety-card"><img class="safety-thumb" src="assets/workspace-empty.jpg" alt="" loading="lazy"><h3>Transparent listings build trust</h3><p>Provide clear role details and never ask candidates for money. Review your company’s actual verification status before posting.</p><a class="button button-primary button-small" href="#/dashboard/recruiter/post-job">Post a job →</a></div><div class="dash-panel"><div class="panel-heading"><h3>Your companies</h3><a href="#/dashboard/recruiter/company">Manage</a></div>${companies.data.length ? companies.data.map((company) => `<div class="metric-row"><span>${escapeHTML(company.companyName)}</span><strong>${escapeHTML(company.verificationStatus)}</strong></div>`).join("") : `<div class="empty-state"><strong>No companies added yet.</strong><a href="#/dashboard/recruiter/company">Add a company</a></div>`}</div></div></div>`;
  }

  function recruiterContent(tab) {
    if (tab === "profile") return recruiterProfileContent();
    if (tab === "company") return recruiterCompanyContent();
    if (tab === "jobs") return recruiterJobsContent();
    if (tab === "post-job") return recruiterJobForm();
    if (tab === "applicants") return recruiterApplicantList();
    if (tab === "notifications") return notificationPanel("Recruiter profile, company, job, and applicant services are connected. Notifications are still illustrative.");
    return recruiterOverviewContent();
  }

  function setRecruiterFormMessage(form, message, isInfo = false) {
    const element = form.querySelector(".form-message");
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("visible", Boolean(message));
    element.classList.toggle("info", isInfo);
    element.setAttribute("role", isInfo ? "status" : "alert");
  }

  function updateRecruiterCompanyInResources(company) {
    const companies = state.recruiterData.companies;
    if (companies.status === "loaded") {
      const index = companies.data.findIndex((item) => item.companyId === company.companyId);
      companies.data = index < 0
        ? [...companies.data, company].sort((a, b) => a.companyName.localeCompare(b.companyName))
        : companies.data.map((item) => item.companyId === company.companyId ? company : item);
    }
    state.recruiterData.companyDetails.set(company.companyId, {
      status: "loaded",
      data: company,
      error: ""
    });
    state.recruiterData.verification.set(company.companyId, {
      status: "loaded",
      data: {
        companyId: company.companyId,
        companyName: company.companyName,
        verificationStatus: company.verificationStatus
      },
      error: ""
    });
  }

  async function saveRecruiterProfile(form) {
    const fullName = String(new FormData(form).get("fullName") || "").trim();
    if (fullName.length < 2 || fullName.length > 100) {
      setRecruiterFormMessage(form, "Enter your name using 2 to 100 characters.");
      form.querySelector('[name="fullName"]')?.focus();
      return;
    }
    if (state.recruiterPendingActions.has("profile")) return;
    state.recruiterPendingActions.add("profile");
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Saving…";
    try {
      const response = await window.TrustHireApi.put("/api/recruiter/profile", { fullName });
      if (!isRecruiterProfile(response)) {
        throw new Error("The Recruiter profile endpoint returned data in an unexpected format.");
      }
      state.recruiterData.profile = { status: "loaded", data: response, error: "" };
      state.authUser.fullName = response.fullName;
      state.recruiterPendingActions.delete("profile");
      render();
      toast("Recruiter profile updated.");
    } catch (error) {
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      setRecruiterFormMessage(form, error?.message || "Unable to update your profile.");
    } finally {
      state.recruiterPendingActions.delete("profile");
      if (submitButton.isConnected) {
        submitButton.disabled = false;
        submitButton.textContent = "Save profile";
      }
    }
  }

  async function saveRecruiterCompany(form) {
    const data = new FormData(form);
    const companyName = String(data.get("companyName") || "").trim();
    const officialDomain = String(data.get("officialDomain") || "").trim();
    const websiteUrl = String(data.get("websiteUrl") || "").trim();
    const mode = form.dataset.companyMode;
    const companyId = Number(form.dataset.companyId);
    let validationError = "";
    if (companyName.length < 2 || companyName.length > 150) {
      validationError = "Company name must be between 2 and 150 characters.";
    } else if (officialDomain.length > 255) {
      validationError = "Official domain must be 255 characters or fewer.";
    } else if (websiteUrl.length > 500 || (websiteUrl && !isHttpUrl(websiteUrl))) {
      validationError = "Enter a valid website URL of no more than 500 characters.";
    } else if (!["create", "update"].includes(mode) || (mode === "update" && (!Number.isInteger(companyId) || companyId < 1))) {
      validationError = "Select a valid company to update.";
    }
    if (validationError) {
      setRecruiterFormMessage(form, validationError);
      form.querySelector(":invalid")?.focus();
      return;
    }
    if (state.recruiterPendingActions.has("company:save")) return;
    state.recruiterPendingActions.add("company:save");
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Saving…";
    const payload = {
      companyName,
      officialDomain: officialDomain || null,
      websiteUrl: websiteUrl || null
    };
    try {
      const response = mode === "update"
        ? await window.TrustHireApi.put(`/api/recruiter/companies/${companyId}`, payload)
        : await window.TrustHireApi.post("/api/recruiter/companies", payload);
      if (!isRecruiterCompany(response)) {
        throw new Error("The Recruiter company endpoint returned data in an unexpected format.");
      }
      updateRecruiterCompanyInResources(response);
      state.activeRecruiterCompanyId = response.companyId;
      state.recruiterCompanyFormMode = "view";
      state.recruiterPendingActions.delete("company:save");
      render();
      toast(mode === "update" ? "Company details updated." : "Company profile created.");
    } catch (error) {
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      setRecruiterFormMessage(form, error?.message || "Unable to save company details.");
    } finally {
      state.recruiterPendingActions.delete("company:save");
      if (submitButton.isConnected) {
        submitButton.disabled = false;
        submitButton.textContent = mode === "update" ? "Save company changes" : "Create company";
      }
    }
  }

  async function submitRecruiterCompanyVerification(companyId) {
    const actionKey = `verify-company:${companyId}`;
    if (state.recruiterPendingActions.has(actionKey)) return;
    state.recruiterPendingActions.add(actionKey);
    state.recruiterActionErrors.delete(actionKey);
    render();
    try {
      const response = await window.TrustHireApi.post(`/api/recruiter/companies/${companyId}/verification`);
      if (!isRecruiterVerification(response) || response.companyId !== companyId) {
        throw new Error("The company verification endpoint returned data in an unexpected format.");
      }
      state.recruiterData.verification.set(companyId, { status: "loaded", data: response, error: "" });
      const details = state.recruiterData.companyDetails.get(companyId);
      if (details?.status === "loaded") {
        updateRecruiterCompanyInResources({ ...details.data, verificationStatus: response.verificationStatus });
      }
      const companies = state.recruiterData.companies;
      if (companies.status === "loaded") {
        companies.data = companies.data.map((company) => company.companyId === companyId
          ? { ...company, verificationStatus: response.verificationStatus }
          : company);
      }
      toast(response.verificationStatus === "Pending"
        ? "Verification request submitted. The status remains pending review."
        : `Company verification status: ${response.verificationStatus}.`);
    } catch (error) {
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      state.recruiterActionErrors.set(actionKey, error?.message || "Unable to submit the verification request.");
      if (error?.status === 409) {
        state.recruiterData.verification.set(companyId, emptyRecruiterResource());
        ensureRecruiterMapResource("verification", companyId);
      }
      toast(error?.message || "Unable to submit the verification request.");
    } finally {
      state.recruiterPendingActions.delete(actionKey);
      render();
    }
  }

  async function saveRecruiterJob(form) {
    const data = new FormData(form);
    const companyId = Number(data.get("companyId"));
    const jobTitle = String(data.get("jobTitle") || "").trim();
    const domain = String(data.get("domain") || "").trim();
    const location = String(data.get("location") || "").trim();
    const experienceLevel = String(data.get("experienceLevel") || "").trim();
    const technologies = String(data.get("technologies") || "").trim();
    const skills = String(data.get("skills") || "").trim();
    const recruiterEmail = String(data.get("recruiterEmail") || "").trim();
    const description = String(data.get("description") || "").trim();
    const applicationUrl = String(data.get("applicationUrl") || "").trim();
    const salaryValue = String(data.get("salary") || "").trim();
    const jobId = Number(form.dataset.jobId);
    const isEditing = Number.isInteger(jobId) && jobId > 0;
    const allowedCompany = state.recruiterData.companies.status === "loaded" &&
      state.recruiterData.companies.data.some((company) => company.companyId === companyId);
    const salary = salaryValue ? Number(salaryValue) : null;
    let validationError = "";
    if (!allowedCompany) {
      validationError = "Choose a company that belongs to your account.";
    } else if (jobTitle.length < 2 || jobTitle.length > 150) {
      validationError = "Job title must be between 2 and 150 characters.";
    } else if (!description) {
      validationError = "Enter a job description.";
    } else if (applicationUrl.length > 2048 || (applicationUrl && !isHttpUrl(applicationUrl))) {
      validationError = "Enter a valid application URL of no more than 2048 characters.";
    } else if (salaryValue && (!Number.isFinite(salary) || salary < 0 || salary > 9999999999.99)) {
      validationError = "Salary must be between 0 and 9,999,999,999.99.";
    }
    if (validationError) {
      setRecruiterFormMessage(form, validationError);
      form.querySelector(":invalid")?.focus();
      return;
    }
    if (state.recruiterPendingActions.has("job:save")) return;
    state.recruiterPendingActions.add("job:save");
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Saving…";
    const payload = {
      companyId,
      jobTitle,
      domain: domain || null,
      location: location || null,
      experienceLevel: experienceLevel || null,
      technologies: technologies || null,
      skills: skills || null,
      recruiterEmail: recruiterEmail || null,
      description,
      applicationUrl: applicationUrl || null,
      salary,
      hasRegistrationFee: data.get("hasRegistrationFee") === "on"
    };
    try {
      const response = isEditing
        ? await window.TrustHireApi.put(`/api/recruiter/jobs/${jobId}`, payload)
        : await window.TrustHireApi.post("/api/recruiter/jobs", payload);
      if (!isRecruiterJob(response)) {
        throw new Error("The Recruiter job endpoint returned data in an unexpected format.");
      }
      state.recruiterPendingActions.delete("job:save");
      state.editingRecruiterJobId = null;
      state.activeRecruiterJobId = response.jobId;
      state.recruiterData.jobs = emptyRecruiterResource();
      navigate("/dashboard/recruiter/jobs");
      toast(isEditing ? "Job listing updated. Review status has been refreshed." : "Job listing created and sent for review.");
    } catch (error) {
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      setRecruiterFormMessage(form, error?.message || "Unable to save the job listing.");
    } finally {
      state.recruiterPendingActions.delete("job:save");
      if (submitButton.isConnected) {
        submitButton.disabled = false;
        submitButton.textContent = isEditing ? "Save job changes" : "Create job listing";
      }
    }
  }

  async function withdrawRecruiterJob(jobId) {
    const job = state.recruiterData.jobs.status === "loaded"
      ? state.recruiterData.jobs.data.find((item) => item.jobId === jobId)
      : null;
    if (!job || state.recruiterPendingActions.has(`withdraw:${jobId}`)) return;
    state.recruiterPendingActions.add(`withdraw:${jobId}`);
    state.recruiterActionErrors.delete(`withdraw:${jobId}`);
    document.querySelector(".modal-backdrop")?.remove();
    render();
    try {
      await window.TrustHireApi.delete(`/api/recruiter/jobs/${jobId}`);
      state.recruiterData.jobs = emptyRecruiterResource();
      ensureRecruiterResource("jobs");
      toast("Listing withdrawn. The job record and its applications were not deleted.");
    } catch (error) {
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      state.recruiterActionErrors.set(`withdraw:${jobId}`, error?.message || "Unable to withdraw this listing.");
      toast(error?.message || "Unable to withdraw this listing.");
    } finally {
      state.recruiterPendingActions.delete(`withdraw:${jobId}`);
      render();
    }
  }

  function showWithdrawRecruiterJobConfirmation(jobId) {
    const job = state.recruiterData.jobs.status === "loaded"
      ? state.recruiterData.jobs.data.find((item) => item.jobId === jobId)
      : null;
    if (!job) return;
    document.querySelectorAll(".modal-backdrop").forEach((existingModal) => existingModal.remove());
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="withdraw-job-title">
      <button class="modal-close" type="button" data-close-modal aria-label="Close withdrawal confirmation">×</button>
      <span class="eyebrow">Listing management</span><h2 id="withdraw-job-title">Withdraw this listing?</h2>
      <p><strong>${escapeHTML(job.jobTitle)}</strong> will be marked as withdrawn. This does not hard-delete the job record or its applications.</p>
      <div class="recruiter-inline-actions"><button class="button button-danger" type="button" data-confirm-withdraw="${jobId}">Withdraw listing</button><button class="button button-secondary" type="button" data-close-modal>Keep listing</button></div>
    </section>`;
    document.body.append(modal);
    modal.querySelector(".modal-close").focus();
  }

  function recruiterJobDetailsMarkup(job) {
    const companyStatus = recruiterCompanyStatusForJob(job);
    const tile = (label, value) => `<div class="info-tile"><span>${label}</span><strong>${value}</strong></div>`;
    return `<span class="eyebrow">Recruiter listing details · Job #${escapeHTML(job.jobId)}</span><h2 id="recruiter-job-modal-title">${escapeHTML(job.jobTitle)}</h2>
      <p>${escapeHTML(job.companyName)} · Company verification: ${escapeHTML(companyStatus)}</p>
      <div class="profile-grid">${tile("Job ID", `#${escapeHTML(job.jobId)}`)}${tile("Job status", escapeHTML(job.jobStatus))}${tile("Domain", escapeHTML(job.domain || "General"))}${tile("Location", escapeHTML(job.location || "Flexible"))}${tile("Experience / Fresher", escapeHTML(job.experienceLevel || "Not specified"))}${tile("Salary", job.salary === null ? "Not listed" : `₹${escapeHTML(new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(job.salary)))} / mo`)}${tile("Recruiter email", escapeHTML(job.recruiterEmail || "Not available"))}${tile("Application URL", isHttpUrl(job.applicationUrl) ? `<a href="${escapeHTML(job.applicationUrl)}" target="_blank" rel="noopener noreferrer">Open application page</a>` : escapeHTML(job.applicationUrl || "Not provided"))}</div>
      ${renderJobTagRow("Technologies", job.technologies, "tech")}
      ${renderJobTagRow("Skills", job.skills, "skill")}
      <div class="job-detail-section"><h3>Description</h3><p>${escapeHTML(job.description)}</p></div>${job.hasRegistrationFee ? `<div class="modal-warning"><strong>Registration fee disclosed.</strong> Candidates will see a caution warning on the listing.</div>` : `<p>No registration fee is declared for this listing.</p>`}
      <p class="filter-count">Created ${job.createdAt ? escapeHTML(formatStudentDate(job.createdAt)) : "Date unavailable"}</p>`;
  }

  async function showRecruiterJobDetails(jobId) {
    if (!Number.isInteger(jobId) || jobId < 1) return;
    document.querySelectorAll(".modal-backdrop").forEach((existingModal) => existingModal.remove());
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="recruiter-job-modal-title"><button class="modal-close" type="button" data-close-modal aria-label="Close job details">×</button><div data-recruiter-detail-content><div class="empty-state" role="status"><strong>Loading job details…</strong>Please wait.</div></div></section>`;
    document.body.append(modal);
    modal.querySelector(".modal-close").focus();
    const requestVersion = state.recruiterRequestVersion;
    try {
      const job = await window.TrustHireApi.get(`/api/recruiter/jobs/${jobId}`);
      if (requestVersion !== state.recruiterRequestVersion || !modal.isConnected) return;
      if (!isRecruiterJob(job) || job.jobId !== jobId) {
        throw new Error("The Recruiter job details endpoint returned data in an unexpected format.");
      }
      state.recruiterData.jobDetails.set(jobId, { status: "loaded", data: job, error: "" });
      modal.querySelector("[data-recruiter-detail-content]").innerHTML = recruiterJobDetailsMarkup(job);
    } catch (error) {
      if (requestVersion !== state.recruiterRequestVersion || !modal.isConnected) return;
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      modal.querySelector("[data-recruiter-detail-content]").innerHTML =
        `<div class="empty-state" role="alert"><strong>Unable to load job details.</strong>${escapeHTML(error?.message || "Please try again.")}<br><button class="button button-secondary button-small" type="button" data-retry-recruiter-job-details="${jobId}">Try again</button></div>`;
    }
  }

  function recruiterApplicantDetailsMarkup(applicant) {
    const options = recruiterApplicationStatusOptions(applicant.status);
    const pending = state.recruiterPendingActions.has(`application:${applicant.applicationId}`);
    const actionError = state.recruiterActionErrors.get(`application:${applicant.applicationId}`);
    return `<span class="eyebrow">Applicant details</span><h2 id="recruiter-applicant-modal-title">${escapeHTML(applicant.studentFullName)}</h2>
      <div class="profile-grid"><div class="info-tile"><span>Email</span><strong>${escapeHTML(applicant.studentEmail)}</strong></div><div class="info-tile"><span>Applied to</span><strong>${escapeHTML(applicant.jobTitle)}</strong></div><div class="info-tile"><span>Applied</span><strong>${escapeHTML(formatStudentDate(applicant.appliedAt))}</strong></div><div class="info-tile"><span>Current status</span><strong>${escapeHTML(applicant.status)}</strong></div></div>
      <form class="dashboard-form recruiter-status-form" id="recruiter-application-status-form" data-application-id="${applicant.applicationId}" novalidate>
        <div class="field full"><label for="recruiter-application-status">Update application status</label><select id="recruiter-application-status" name="status" ${options.length === 1 ? "disabled" : ""}>${options.map((status) => `<option value="${escapeHTML(status)}" ${status === applicant.status ? "selected" : ""}>${escapeHTML(status)}</option>`).join("")}</select></div>
        ${actionError ? `<p class="form-message field full visible" role="alert">${escapeHTML(actionError)}</p>` : `<p class="form-message field full" role="alert"></p>`}
        <div class="form-actions"><button class="button button-primary" type="submit" ${pending || options.length === 1 ? "disabled" : ""}>${pending ? "Updating…" : options.length === 1 ? "Final status" : "Save status"}</button></div>
      </form>`;
  }

  async function showRecruiterApplicantDetails(applicationId) {
    if (!Number.isInteger(applicationId) || applicationId < 1) return;
    document.querySelectorAll(".modal-backdrop").forEach((existingModal) => existingModal.remove());
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="recruiter-applicant-modal-title"><button class="modal-close" type="button" data-close-modal aria-label="Close applicant details">×</button><div data-recruiter-detail-content><div class="empty-state" role="status"><strong>Loading applicant details…</strong>Please wait.</div></div></section>`;
    document.body.append(modal);
    modal.querySelector(".modal-close").focus();
    const requestVersion = state.recruiterRequestVersion;
    try {
      const applicant = await window.TrustHireApi.get(`/api/recruiter/applications/${applicationId}`);
      if (requestVersion !== state.recruiterRequestVersion || !modal.isConnected) return;
      if (!isRecruiterApplicant(applicant) || applicant.applicationId !== applicationId) {
        throw new Error("The Recruiter applicant endpoint returned data in an unexpected format.");
      }
      state.recruiterData.applicantDetails.set(applicationId, { status: "loaded", data: applicant, error: "" });
      modal.querySelector("[data-recruiter-detail-content]").innerHTML = recruiterApplicantDetailsMarkup(applicant);
    } catch (error) {
      if (requestVersion !== state.recruiterRequestVersion || !modal.isConnected) return;
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      modal.querySelector("[data-recruiter-detail-content]").innerHTML =
        `<div class="empty-state" role="alert"><strong>Unable to load applicant details.</strong>${escapeHTML(error?.message || "Please try again.")}<br><button class="button button-secondary button-small" type="button" data-retry-recruiter-applicant-details="${applicationId}">Try again</button></div>`;
    }
  }

  function updateRecruiterApplicantInList(applicant) {
    const applicants = state.recruiterData.applicants.get(applicant.jobId);
    if (applicants?.status !== "loaded") return;
    applicants.data = applicants.data.map((item) =>
      item.applicationId === applicant.applicationId ? applicant : item);
  }

  async function updateRecruiterApplicationStatus(form) {
    const applicationId = Number(form.dataset.applicationId);
    const status = String(new FormData(form).get("status") || "");
    if (!Number.isInteger(applicationId) || applicationId < 1 || !status) {
      setRecruiterFormMessage(form, "Choose a supported application status.");
      return;
    }
    const actionKey = `application:${applicationId}`;
    if (state.recruiterPendingActions.has(actionKey)) return;
    state.recruiterPendingActions.add(actionKey);
    state.recruiterActionErrors.delete(actionKey);
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Updating…";
    try {
      const applicant = await window.TrustHireApi.put(
        `/api/recruiter/applications/${applicationId}/status`,
        { status }
      );
      if (!isRecruiterApplicant(applicant) || applicant.applicationId !== applicationId) {
        throw new Error("The application status endpoint returned data in an unexpected format.");
      }
      state.recruiterData.applicantDetails.set(applicationId, {
        status: "loaded",
        data: applicant,
        error: ""
      });
      updateRecruiterApplicantInList(applicant);
      state.recruiterPendingActions.delete(actionKey);
      render();
      const modal = document.querySelector(".modal-backdrop");
      if (modal) modal.querySelector("[data-recruiter-detail-content]").innerHTML = recruiterApplicantDetailsMarkup(applicant);
      toast(`Application status updated to ${applicant.status}.`);
    } catch (error) {
      if (error?.status === 401) {
        expireRecruiterSession();
        return;
      }
      state.recruiterActionErrors.set(actionKey, error?.message || "Unable to update the application status.");
      setRecruiterFormMessage(form, error?.message || "Unable to update the application status.");
    } finally {
      state.recruiterPendingActions.delete(actionKey);
      if (submitButton.isConnected && state.recruiterActionErrors.has(actionKey)) {
        submitButton.disabled = false;
        submitButton.textContent = "Save status";
      }
    }
  }

  function retryRecruiterResource(key, resourceId = null) {
    if (["profile", "companies", "jobs"].includes(key)) {
      state.recruiterData[key] = emptyRecruiterResource();
      ensureRecruiterResource(key);
    } else if (resourceId !== null && state.recruiterData[key] instanceof Map) {
      const id = Number(resourceId);
      if (!Number.isInteger(id) || id < 1) return;
      state.recruiterData[key].set(id, emptyRecruiterResource());
      ensureRecruiterMapResource(key, id);
    }
    render();
  }

  function adminResourceMessage(resource, label, retryKey) {
    if (resource?.status === "idle" || resource?.status === "loading") {
      return `<div class="empty-state" role="status"><strong>Loading ${escapeHTML(label)}…</strong>Please wait.</div>`;
    }
    if (resource?.status === "error") {
      return `<div class="empty-state" role="alert"><strong>Unable to load ${escapeHTML(label)}.</strong>${escapeHTML(resource.error)}<br><button class="button button-secondary button-small" type="button" data-admin-retry="${escapeHTML(retryKey)}">Try again</button></div>`;
    }
    return "";
  }

  function adminStatusBadge(status) {
    const normalized = String(status || "").toLowerCase();
    const modifier = normalized.includes("reject") || normalized.includes("suspend") ||
      normalized.includes("withdraw") ? " rejected" :
      normalized.includes("pending") || normalized.includes("inactive") ? " pending" : "";
    return `<span class="status-badge${modifier}">${escapeHTML(status || "Status unavailable")}</span>`;
  }

  function adminPaginationMarkup(key, resource) {
    const page = resource.page;
    const pageSize = resource.pageSize;
    const total = resource.totalCount;
    const totalPages = total === null ? null : Math.max(1, Math.ceil(total / pageSize));
    const hasPrevious = page > 1;
    const hasNext = totalPages === null
      ? resource.data.length === pageSize
      : page < totalPages;
    const start = resource.data.length ? (page - 1) * pageSize + 1 : 0;
    const end = (page - 1) * pageSize + resource.data.length;
    const summary = total === null
      ? `Page ${page} · ${resource.data.length} items shown`
      : `Showing ${start}–${end} of ${total} · Page ${page} of ${totalPages}`;
    return `<div class="admin-pagination"><span>${summary}</span><div><button class="button button-secondary button-small" type="button" data-admin-page="${key}" data-page="${page - 1}" ${hasPrevious ? "" : "disabled"}>Previous</button><button class="button button-secondary button-small" type="button" data-admin-page="${key}" data-page="${page + 1}" ${hasNext ? "" : "disabled"}>Next</button></div>${total === null ? `<small class="pagination-warning">Pagination total is unavailable. Check that CORS exposes X-Total-Count.</small>` : ""}</div>`;
  }

  function adminDate(value) {
    return value ? formatStudentDate(value) : "Not available";
  }

  function adminJobReviewActions(job) {
    const status = job.jobStatus.toLowerCase();
    const pending = state.adminPendingActions.has(`approve-job:${job.jobId}`) ||
      state.adminPendingActions.has(`reject-job:${job.jobId}`);
    const actions = [];
    if (status === "pending") {
      actions.push(`<button class="button button-primary button-small" type="button" data-admin-action="approve-job" data-admin-id="${job.jobId}" ${pending ? "disabled" : ""}>Approve</button>`);
      actions.push(`<button class="button button-danger button-small" type="button" data-admin-action="reject-job" data-admin-id="${job.jobId}" ${pending ? "disabled" : ""}>Reject</button>`);
    } else if (status === "approved") {
      actions.push(`<button class="button button-danger button-small" type="button" data-admin-action="reject-job" data-admin-id="${job.jobId}" ${pending ? "disabled" : ""}>Reject</button>`);
    }
    return actions.join("");
  }

  function adminJobRow(job) {
    const actionErrors = ["approve-job", "reject-job"]
      .map((action) => state.adminActionErrors.get(`${action}:${job.jobId}`))
      .filter(Boolean);
    const company = job.company;
    return `<article class="listing-row admin-record">
      <div class="admin-record-copy"><strong>${escapeHTML(job.jobTitle)}</strong><small>${escapeHTML(company?.companyName || "Company unavailable")} · Verification: ${escapeHTML(company?.verificationStatus || "Unavailable")}</small><small>Job #${job.jobId} · ${job.salary === null ? "Salary not listed" : `Salary: ${escapeHTML(job.salary)}`} · ${job.hasRegistrationFee ? "Registration fee disclosed" : "No fee declared"}</small></div>
      <div class="admin-record-actions">${adminStatusBadge(job.jobStatus)}${job.hasRegistrationFee || job.hasRegistrationFeeWarning ? `<span class="status-badge rejected">Fee warning</span>` : ""}${job.isSuspicious ? `<span class="status-badge rejected">Suspicious</span>` : ""}<button class="button button-secondary button-small" type="button" data-admin-detail="job" data-admin-id="${job.jobId}">Details</button>${adminJobReviewActions(job)}</div>
      ${job.suspiciousReasons.length ? `<p class="filter-count field full">${job.suspiciousReasons.map(escapeHTML).join(" · ")}</p>` : ""}
      ${job.hasRegistrationFee || job.hasRegistrationFeeWarning ? `<p class="job-warning" role="note">Warning: This job requires a registration fee. Exercise caution before proceeding.</p>` : ""}
      ${actionErrors.length ? `<p class="form-message field full visible" role="alert">${escapeHTML(actionErrors[0])}</p>` : ""}
    </article>`;
  }

  function adminUserContent() {
    const resource = state.adminData.users;
    if (resource.status !== "loaded") return adminResourceMessage(resource, "users", "users");
    const filters = state.adminFilters.users;
    const rows = resource.data.map((user) => {
      const action = user.isActive ? "suspend-user" : "activate-user";
      const isSelf = user.isActive && user.role === "Admin" && user.userId === state.authUser.userId;
      const actionError = state.adminActionErrors.get(`${action}:${user.userId}`);
      return `<tr><td><strong>${escapeHTML(user.fullName)}</strong><small>${escapeHTML(user.email)}</small></td><td>${escapeHTML(user.role)}</td><td>${adminStatusBadge(user.isActive ? "Active" : "Suspended")}</td><td>${user.createdAt ? escapeHTML(adminDate(user.createdAt)) : "—"}</td><td><span class="table-actions"><button class="button button-secondary button-small" type="button" data-admin-detail="user" data-admin-id="${user.userId}">Details</button><button class="button ${user.isActive ? "button-danger" : "button-primary"} button-small" type="button" data-admin-action="${action}" data-admin-id="${user.userId}" ${isSelf || state.adminPendingActions.has(`${action}:${user.userId}`) ? "disabled" : ""}>${state.adminPendingActions.has(`${action}:${user.userId}`) ? "Updating…" : user.isActive ? "Suspend" : "Activate"}</button></span>${actionError ? `<small class="admin-inline-error" role="alert">${escapeHTML(actionError)}</small>` : ""}</td></tr>`;
    }).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>User directory</h2><span class="status-badge">${resource.totalCount === null ? "Total unavailable" : `${resource.totalCount} users`}</span></div>
      <form class="admin-filter-form" data-admin-filter="users">
        <div class="field"><label for="admin-user-search">Search name or email</label><input id="admin-user-search" name="search" maxlength="150" value="${escapeHTML(filters.search)}" placeholder="Search users"></div>
        <div class="field"><label for="admin-user-role">Role</label><select id="admin-user-role" name="role"><option value="">All roles</option>${["Student", "Recruiter", "Admin"].map((role) => `<option value="${role}" ${filters.role === role ? "selected" : ""}>${role}</option>`).join("")}</select></div>
        <button class="button button-secondary button-small" type="submit">Apply filters</button>
      </form>
      ${resource.data.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>USER</th><th>ROLE</th><th>STATUS</th><th>CREATED</th><th>ACTIONS</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty-state"><strong>No users match these filters.</strong>Adjust your search or role filter and try again.</div>`}
      ${adminPaginationMarkup("users", resource)}
    </div>`;
  }

  function adminCompaniesContent() {
    const resource = state.adminData.companies;
    if (resource.status !== "loaded") return adminResourceMessage(resource, "companies", "companies");
    const status = state.adminFilters.companies.status;
    const rows = resource.data.map((company) => {
      const pending = company.verificationStatus === "Pending";
      const actionPending = state.adminPendingActions.has(`verify-company:${company.companyId}`) ||
        state.adminPendingActions.has(`reject-company:${company.companyId}`);
      const actionError = state.adminActionErrors.get(`verify-company:${company.companyId}`) ||
        state.adminActionErrors.get(`reject-company:${company.companyId}`);
      return `<article class="listing-row admin-record"><div class="admin-record-copy"><strong>${escapeHTML(company.companyName)}</strong><small>Company #${company.companyId} · Domain: ${escapeHTML(company.officialDomain || "Not provided")}</small><small>Website: ${escapeHTML(company.websiteUrl || "Not provided")}</small></div><div class="admin-record-actions">${adminStatusBadge(company.verificationStatus)}<button class="button button-secondary button-small" type="button" data-admin-detail="company" data-admin-id="${company.companyId}">Details</button>${pending ? `<button class="button button-primary button-small" type="button" data-admin-action="verify-company" data-admin-id="${company.companyId}" ${actionPending ? "disabled" : ""}>${state.adminPendingActions.has(`verify-company:${company.companyId}`) ? "Verifying…" : "Verify"}</button><button class="button button-danger button-small" type="button" data-admin-action="reject-company" data-admin-id="${company.companyId}" ${actionPending ? "disabled" : ""}>${state.adminPendingActions.has(`reject-company:${company.companyId}`) ? "Rejecting…" : "Reject"}</button>` : ""}</div>${actionError ? `<p class="form-message field full visible" role="alert">${escapeHTML(actionError)}</p>` : ""}</article>`;
    }).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>Company review queue</h2><span class="status-badge">${resource.data.length} companies</span></div>
      <form class="admin-filter-form" data-admin-filter="companies"><div class="field"><label for="admin-company-status">Verification status</label><select id="admin-company-status" name="status"><option value="">All statuses</option>${["Pending", "Verified", "Rejected"].map((value) => `<option value="${value}" ${status === value ? "selected" : ""}>${value}</option>`).join("")}</select></div><button class="button button-secondary button-small" type="submit">Apply filter</button></form>
      ${rows ? `<div class="listing-stack">${rows}</div>` : `<div class="empty-state"><strong>No companies match this status.</strong>Try another verification status.</div>`}
    </div>`;
  }

  function adminJobListContent(key, title, caption) {
    const resource = state.adminData[key];
    if (resource.status !== "loaded") return adminResourceMessage(resource, title.toLowerCase(), key);
    const filters = state.adminFilters[key];
    const rows = resource.data.map(adminJobRow).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>${title}</h2><span class="status-badge">${resource.totalCount === null ? `${resource.data.length} shown` : `${resource.totalCount} total`}</span></div>
      <p class="filter-count">${caption}</p>
      <form class="admin-filter-form" data-admin-filter="${key}">
        <div class="field"><label for="admin-${key}-search">Search job title</label><input id="admin-${key}-search" name="search" maxlength="150" value="${escapeHTML(filters.search)}" placeholder="Search listings"></div>
        <div class="field"><label for="admin-${key}-status">Job status</label><select id="admin-${key}-status" name="status"><option value="">All statuses</option>${["Pending", "Approved", "Rejected", "Withdrawn"].map((status) => `<option value="${status}" ${filters.status === status ? "selected" : ""}>${status}</option>`).join("")}</select></div>
        <button class="button button-secondary button-small" type="submit">Apply filters</button>
      </form>
      ${rows ? `<div class="listing-stack">${rows}</div>` : `<div class="empty-state"><strong>No listings match these filters.</strong>Try a different search or status.</div>`}
      ${adminPaginationMarkup(key, resource)}
    </div>`;
  }

  function adminReportsContent() {
    const resource = state.adminData.reports;
    if (resource.status !== "loaded") return adminResourceMessage(resource, "reports", "reports");
    const filters = state.adminFilters.reports;
    const rows = resource.data.map((report) => `<article class="listing-row admin-record"><div class="admin-record-copy"><strong>${escapeHTML(report.reason)}</strong><small>Report #${report.reportId} · ${report.jobId ? `Job #${report.jobId}` : escapeHTML(report.companyName || report.jobTitle || "External report")} · User #${report.userId}</small><small>${escapeHTML(adminDate(report.createdAt))}${report.recruiterEmail ? ` · ${escapeHTML(report.recruiterEmail)}` : ""}${report.description ? ` · ${escapeHTML(report.description)}` : ""}</small></div><div class="admin-record-actions">${adminStatusBadge(report.status)}<button class="button button-secondary button-small" type="button" data-admin-detail="report" data-admin-id="${report.reportId}">Details</button></div></article>`).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>Reports</h2><span class="status-badge">${resource.totalCount === null ? `${resource.data.length} shown` : `${resource.totalCount} total`}</span></div><p class="filter-count">Read-only report oversight. This dashboard does not change report status.</p>
      <form class="admin-filter-form" data-admin-filter="reports"><div class="field"><label for="admin-report-search">Search reason or description</label><input id="admin-report-search" name="search" maxlength="150" value="${escapeHTML(filters.search)}"></div><div class="field"><label for="admin-report-job">Job ID</label><input id="admin-report-job" name="jobId" type="number" min="1" max="2147483647" value="${escapeHTML(filters.jobId)}"></div><div class="field"><label for="admin-report-status">Status</label><input id="admin-report-status" name="status" maxlength="30" value="${escapeHTML(filters.status)}"></div><button class="button button-secondary button-small" type="submit">Apply filters</button></form>
      ${rows ? `<div class="listing-stack">${rows}</div>` : `<div class="empty-state"><strong>No reports match these filters.</strong>Adjust the filters or check again later.</div>`}${adminPaginationMarkup("reports", resource)}
    </div>`;
  }

  function adminAnalysisContent() {
    const resource = state.adminData.analysisResults;
    if (resource.status !== "loaded") return adminResourceMessage(resource, "analysis results", "analysisResults");
    const filters = state.adminFilters.analysisResults;
    const rows = resource.data.map((analysis) => `<article class="listing-row admin-record"><div class="admin-record-copy"><strong>Analysis #${analysis.analysisId} · ${analysis.jobId ? `Job #${analysis.jobId}` : escapeHTML(analysis.jobTitle || "External submission")}</strong><small>Risk score: ${analysis.riskScore} · Risk level: ${escapeHTML(analysis.riskLevel)}</small><small>Analyzed ${escapeHTML(adminDate(analysis.analyzedAt))}</small></div><div class="admin-record-actions"><button class="button button-secondary button-small" type="button" data-admin-detail="analysis" data-admin-id="${analysis.analysisId}">Details</button><button class="button button-secondary button-small" type="button" data-admin-analysis-findings="${analysis.analysisId}">View findings</button></div></article>`).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>Analysis results</h2><span class="status-badge">${resource.totalCount === null ? `${resource.data.length} shown` : `${resource.totalCount} total`}</span></div><p class="filter-count">Read-only risk analysis records.</p>
      <form class="admin-filter-form" data-admin-filter="analysisResults"><div class="field"><label for="admin-analysis-job">Job ID</label><input id="admin-analysis-job" name="jobId" type="number" min="1" max="2147483647" value="${escapeHTML(filters.jobId)}"></div><div class="field"><label for="admin-analysis-risk">Risk level</label><input id="admin-analysis-risk" name="riskLevel" maxlength="20" value="${escapeHTML(filters.riskLevel)}"></div><button class="button button-secondary button-small" type="submit">Apply filters</button></form>
      ${rows ? `<div class="listing-stack">${rows}</div>` : `<div class="empty-state"><strong>No analysis results found.</strong>Adjust the filters or check again later.</div>`}${adminPaginationMarkup("analysisResults", resource)}
    </div>`;
  }

  function adminRiskFindingsContent() {
    const resource = state.adminData.riskFindings;
    if (resource.status !== "loaded") return adminResourceMessage(resource, "risk findings", "riskFindings");
    const filters = state.adminFilters.riskFindings;
    const rows = resource.data.map((finding) => `<article class="listing-row admin-record"><div class="admin-record-copy"><strong>${escapeHTML(finding.ruleName)}</strong><small>Finding #${finding.findingId} · Analysis #${finding.analysisId} · ${finding.points} points</small><p>${escapeHTML(finding.explanation)}</p></div><div class="admin-record-actions"><button class="button button-secondary button-small" type="button" data-admin-detail="finding" data-admin-id="${finding.findingId}">Details</button></div></article>`).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>Risk findings</h2><span class="status-badge">${resource.totalCount === null ? `${resource.data.length} shown` : `${resource.totalCount} total`}</span></div><p class="filter-count">Read-only rule findings; review the associated analysis context.</p>
      <form class="admin-filter-form" data-admin-filter="riskFindings"><div class="field"><label for="admin-finding-analysis">Analysis ID</label><input id="admin-finding-analysis" name="analysisId" type="number" min="1" max="2147483647" value="${escapeHTML(filters.analysisId)}"></div><div class="field"><label for="admin-finding-rule">Rule name</label><input id="admin-finding-rule" name="ruleName" maxlength="100" value="${escapeHTML(filters.ruleName)}"></div><button class="button button-secondary button-small" type="submit">Apply filters</button></form>
      ${rows ? `<div class="listing-stack">${rows}</div>` : `<div class="empty-state"><strong>No risk findings found.</strong>Adjust the filters or check again later.</div>`}${adminPaginationMarkup("riskFindings", resource)}
    </div>`;
  }

  function adminApplicationsContent() {
    const resource = state.adminData.applications;
    if (resource.status !== "loaded") return adminResourceMessage(resource, "applications", "applications");
    const filters = state.adminFilters.applications;
    const rows = resource.data.map((application) => `<article class="listing-row admin-record"><div class="admin-record-copy"><strong>${escapeHTML(application.jobTitle)}</strong><small>Application #${application.applicationId} · Job #${application.jobId} · Student #${application.studentUserId}</small><small>Applied ${escapeHTML(adminDate(application.appliedAt))}</small></div><div class="admin-record-actions">${adminStatusBadge(application.status)}<button class="button button-secondary button-small" type="button" data-admin-detail="application" data-admin-id="${application.applicationId}">Details</button></div></article>`).join("");
    return `<div class="dash-panel"><div class="panel-heading"><h2>Application oversight</h2><span class="status-badge">${resource.totalCount === null ? `${resource.data.length} shown` : `${resource.totalCount} total`}</span></div><p class="filter-count">Read-only application oversight. Status changes belong to the owning recruiter.</p>
      <form class="admin-filter-form" data-admin-filter="applications"><div class="field"><label for="admin-application-search">Search job title</label><input id="admin-application-search" name="search" maxlength="150" value="${escapeHTML(filters.search)}"></div><div class="field"><label for="admin-application-job">Job ID</label><input id="admin-application-job" name="jobId" type="number" min="1" max="2147483647" value="${escapeHTML(filters.jobId)}"></div><div class="field"><label for="admin-application-student">Student user ID</label><input id="admin-application-student" name="studentUserId" type="number" min="1" max="2147483647" value="${escapeHTML(filters.studentUserId)}"></div><div class="field"><label for="admin-application-status">Status</label><input id="admin-application-status" name="status" maxlength="30" value="${escapeHTML(filters.status)}"></div><button class="button button-secondary button-small" type="submit">Apply filters</button></form>
      ${rows ? `<div class="listing-stack">${rows}</div>` : `<div class="empty-state"><strong>No applications match these filters.</strong>Adjust the filters or check again later.</div>`}${adminPaginationMarkup("applications", resource)}
    </div>`;
  }

  function adminDashboardContent() {
    const resource = state.adminData.dashboard;
    if (resource.status !== "loaded") return adminResourceMessage(resource, "platform statistics", "dashboard");
    const data = resource.data;
    const totalLabel = (value) => value === null ? "—" : String(value);
    const totalNote = (value, note) => value === null ? "API total unavailable" : note;
    return `${stats([["Total users", totalLabel(data.totalUsers), totalNote(data.totalUsers, "Across all account roles")], ["Recruiters", totalLabel(data.totalRecruiters), totalNote(data.totalRecruiters, "Registered recruiter accounts")], ["Job listings", String(data.totalJobs), "Across the platform"], ["Pending approvals", totalLabel(data.pendingJobs), totalNote(data.pendingJobs, "Awaiting job review")], ["Companies", String(data.totalCompanies), "Listed in TrustHire"], ["Verified companies", String(data.verifiedCompanies), "Status recorded"], ["Pending companies", String(data.pendingCompanies), "Awaiting review"], ["Suspicious jobs", String(data.suspiciousJobs), "Safety signals to inspect"]])}
      <div class="dashboard-columns"><div class="dash-panel"><div class="panel-heading"><h2>Admin workspaces</h2><span class="status-badge">Live API data</span></div><div class="metric-list"><div class="metric-row"><span>User management</span><a href="#/dashboard/admin/users">Open directory →</a></div><div class="metric-row"><span>Company verification queue</span><a href="#/dashboard/admin/companies">Review companies →</a></div><div class="metric-row"><span>Job review queue</span><a href="#/dashboard/admin/listings">Review listings →</a></div><div class="metric-row"><span>Reports and risk analysis</span><a href="#/dashboard/admin/reports">Open oversight →</a></div><div class="metric-row"><span>Applications</span><a href="#/dashboard/admin/applications">View applications →</a></div></div></div><div class="safety-card"><img class="safety-thumb" src="assets/workspace-empty.jpg" alt="" loading="lazy"><h3>Trust is earned, never assumed.</h3><p>Review company evidence and listing signals carefully. A suspicious indicator is not proof of wrongdoing.</p><a class="button button-secondary button-small" href="#/dashboard/admin/suspicious">Inspect suspicious jobs →</a></div></div>`;
  }

  function adminDetailMarkup(type, record) {
    const tile = (label, value) => `<div class="info-tile"><span>${label}</span><strong>${value}</strong></div>`;
    if (type === "user") {
      return `<span class="eyebrow">Admin record · User</span><h2 id="admin-detail-title">${escapeHTML(record.fullName)}</h2><div class="profile-grid">${tile("User ID", escapeHTML(record.userId))}${tile("Email", escapeHTML(record.email))}${tile("Role", escapeHTML(record.role))}${tile("Account status", adminStatusBadge(record.isActive ? "Active" : "Suspended"))}${tile("Created", escapeHTML(adminDate(record.createdAt)))}</div>`;
    }
    if (type === "company") {
      const website = isHttpUrl(record.websiteUrl) ? `<a href="${escapeHTML(record.websiteUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(record.websiteUrl)}</a>` : escapeHTML(record.websiteUrl || "Not provided");
      return `<span class="eyebrow">Admin record · Company</span><h2 id="admin-detail-title">${escapeHTML(record.companyName)}</h2><div class="profile-grid">${tile("Company ID", escapeHTML(record.companyId))}${tile("Verification status", adminStatusBadge(record.verificationStatus))}${tile("Official domain", escapeHTML(record.officialDomain || "Not provided"))}${tile("Website", website)}</div><p class="filter-count">Verification status is a TrustHire record, not a guarantee of genuineness.</p>`;
    }
    if (type === "job") {
      const company = record.company;
      const reasons = record.suspiciousReasons.length ? `<ul>${record.suspiciousReasons.map((reason) => `<li>${escapeHTML(reason)}</li>`).join("")}</ul>` : "No suspicious reasons recorded.";
      return `<span class="eyebrow">Admin record · Job</span><h2 id="admin-detail-title">${escapeHTML(record.jobTitle)}</h2><div class="profile-grid">${tile("Job ID", `#${escapeHTML(record.jobId)}`)}${tile("Job status", adminStatusBadge(record.jobStatus))}${tile("Company", escapeHTML(company?.companyName || "Company unavailable"))}${tile("Company verification", escapeHTML(company?.verificationStatus || "Unavailable"))}${tile("Domain", escapeHTML(record.domain || "General"))}${tile("Location", escapeHTML(record.location || "Flexible"))}${tile("Experience / Fresher", escapeHTML(record.experienceLevel || "Not specified"))}${tile("Salary", record.salary === null ? "Not listed" : `₹${escapeHTML(new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(record.salary)))} / mo`)}${tile("Recruiter email", escapeHTML(record.recruiterEmail || "Not available"))}${tile("Application URL", isHttpUrl(record.applicationUrl) ? `<a href="${escapeHTML(record.applicationUrl)}" target="_blank" rel="noopener noreferrer">Open application page</a>` : escapeHTML(record.applicationUrl || "Not provided"))}${tile("Registration fee", record.hasRegistrationFee ? "Declared" : "Not declared")}</div>${renderJobTagRow("Technologies", record.technologies, "tech")}${renderJobTagRow("Skills", record.skills, "skill")}${record.hasRegistrationFee || record.hasRegistrationFeeWarning ? `<div class="modal-warning"><strong>Warning: This job requires a registration fee. Exercise caution before proceeding.</strong></div>` : ""}<h3>Job description</h3><p>${escapeHTML(record.description)}</p><h3>Suspicious indicators</h3>${reasons}`;
    }
    if (type === "report") {
      return `<span class="eyebrow">Admin record · Report</span><h2 id="admin-detail-title">Report #${record.reportId}</h2><div class="profile-grid">${tile("Job ID", record.jobId ? `#${escapeHTML(record.jobId)}` : "External listing")}${tile("Company / Title", escapeHTML(record.companyName || record.jobTitle || "Not provided"))}${tile("Recruiter email", escapeHTML(record.recruiterEmail || "Not provided"))}${tile("Reporting user ID", escapeHTML(record.userId))}${tile("Status", adminStatusBadge(record.status))}${tile("Created", escapeHTML(adminDate(record.createdAt)))}</div><h3>Reason</h3><p>${escapeHTML(record.reason)}</p><h3>Description / Evidence</h3><p>${escapeHTML(record.supportingEvidence || record.description || "No description provided.")}</p>`;
    }
    if (type === "analysis") {
      return `<span class="eyebrow">Admin record · Analysis</span><h2 id="admin-detail-title">Analysis #${record.analysisId}</h2><div class="profile-grid">${tile("Job ID", record.jobId ? `#${escapeHTML(record.jobId)}` : "External submission")}${tile("Title / Company", escapeHTML(record.jobTitle || record.companyName || "Not provided"))}${tile("Risk score", escapeHTML(record.riskScore))}${tile("Risk level", adminStatusBadge(record.riskLevel))}${tile("Analyzed", escapeHTML(adminDate(record.analyzedAt)))}</div>`;
    }
    if (type === "finding") {
      return `<span class="eyebrow">Admin record · Risk finding</span><h2 id="admin-detail-title">${escapeHTML(record.ruleName)}</h2><div class="profile-grid">${tile("Finding ID", escapeHTML(record.findingId))}${tile("Analysis ID", escapeHTML(record.analysisId))}${tile("Points", escapeHTML(record.points))}</div><h3>Explanation</h3><p>${escapeHTML(record.explanation)}</p>`;
    }
    return `<span class="eyebrow">Admin record · Application</span><h2 id="admin-detail-title">Application #${record.applicationId}</h2><div class="profile-grid">${tile("Job ID", escapeHTML(record.jobId))}${tile("Job title", escapeHTML(record.jobTitle))}${tile("Student user ID", escapeHTML(record.studentUserId))}${tile("Status", adminStatusBadge(record.status))}${tile("Applied", escapeHTML(adminDate(record.appliedAt)))}</div><p class="filter-count">Application oversight is read-only. Status changes belong to the owning recruiter.</p>`;
  }

  function adminContent(tab) {
    if (tab === "users") return adminUserContent();
    if (tab === "companies") return adminCompaniesContent();
    if (tab === "listings") return adminJobListContent("jobs", "Job approval queue", "Filter, inspect, and review job listings. Only valid Pending/Approved transitions are offered.");
    if (tab === "suspicious") return adminJobListContent("suspicious", "Suspicious job listings", "Safety indicators help prioritize review; they are not proof of wrongdoing.");
    if (tab === "reports") return adminReportsContent();
    if (tab === "analysis") return adminAnalysisContent();
    if (tab === "risks") return adminRiskFindingsContent();
    if (tab === "applications") return adminApplicationsContent();
    return adminDashboardContent();
  }

  function renderNotFound() {
    main.innerHTML = `<section class="not-found"><div><img class="empty-illustration" src="assets/auth-journey.jpg" alt="" loading="lazy"><span class="eyebrow">That page wandered off</span><h1>We can’t find that page.</h1><p>The link may have changed, but there are good places to go from here.</p><a class="button button-primary" href="#/">Back to TrustHire</a></div></section>`;
    footer.innerHTML = footerMarkup;
  }

  function showJobDetails(id) {
    const job = jobs.find((item) => item.id === id);
    if (!job) return;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="job-modal-title">
      <button class="modal-close" type="button" data-close-modal aria-label="Close job details">×</button>
      <span class="eyebrow">Illustrative sample listing</span><h2 id="job-modal-title">${escapeHTML(job.title)}</h2><p>${escapeHTML(job.company)} · ${escapeHTML(job.location)}</p>
      <div class="job-meta"><span>${escapeHTML(job.type)}</span><span>${escapeHTML(job.salary)}</span><span>${escapeHTML(job.category)}</span></div>
      <span class="verification ${job.verified ? "" : "unverified"}"><i class="status-dot"></i>${job.verified ? "Sample company marked verified; not a live verification claim" : "Company verification has not been confirmed"}</span>
      ${job.fee ? `<div class="modal-warning"><strong>Warning: This job requires a registration fee. Exercise caution before proceeding.</strong> Legitimate employers should not charge candidates to apply. Verify details independently.</div>` : ""}
      <div style="margin-top:22px"><h3 style="font-size:14px;letter-spacing:-.3px">About this role</h3><p>${escapeHTML(job.description)}</p><div class="preview-notice"><b>Preview</b><span>This sample listing is not live. Applications are unavailable because no backend service is connected.</span></div></div>
      <div style="display:flex;gap:9px;margin-top:20px;flex-wrap:wrap"><button class="button button-secondary" type="button" data-save="${escapeHTML(job.id)}" aria-pressed="${state.saved.has(job.id)}">${state.saved.has(job.id) ? "Saved" : "Save listing"}</button><a class="button button-primary" href="#/login">Sign in to continue</a></div>
    </section>`;
    document.body.append(modal);
    modal.querySelector(".modal-close").focus();
    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest("[data-close-modal]")) modal.remove();
    });
  }

  function setAuthMessage(form, text, isInfo = false) {
    const message = form.querySelector(".form-message");
    message.textContent = text;
    message.classList.add("visible");
    message.classList.toggle("info", isInfo);
    message.setAttribute("role", isInfo ? "status" : "alert");
  }

  async function handleAuthSubmit(form) {
    const message = form.querySelector(".form-message");
    const data = new FormData(form);
    const isSignup = form.dataset.authForm === "signup";
    const fullName = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    const role = roleFromValue(data.get("role"));
    const submitButton = form.querySelector('[type="submit"]');
    const originalButtonMarkup = submitButton.innerHTML;
    let error = "";
    if (isSignup && (fullName.length < 2 || fullName.length > 100)) {
      error = "Enter your name using 2 to 100 characters.";
    } else if (!email || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error = "Enter a valid email address.";
    } else if (isSignup && (password.length < 12 || password.length > 128)) {
      error = "Use a password with 12 to 128 characters.";
    } else if (!isSignup && (!password || password.length > 128)) {
      error = "Enter a password with no more than 128 characters.";
    } else if (isSignup && data.get("password") !== data.get("confirmPassword")) {
      error = "Your passwords do not match.";
    } else if (isSignup && !["Student", "Recruiter"].includes(role)) {
      error = "Choose Student or Recruiter to create an account.";
    }
    if (error) {
      setAuthMessage(form, error);
      form.querySelector(":invalid")?.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = isSignup ? "Creating account…" : "Signing in…";
    const slowWakeTimer = setTimeout(() => {
      submitButton.textContent = "Waking up server…";
      setAuthMessage(form, "Waking up the cloud server — the first request after inactivity can take up to 30 seconds.", true);
    }, 3500);
    try {
      if (isSignup) {
        await window.TrustHireApi.post(`/api/auth/register/${role.toLowerCase()}`, {
          fullName,
          email,
          password
        });
        form.reset();
        setAuthMessage(form, "Your account was created. Please log in to continue.", true);
        return;
      }

      const response = await window.TrustHireApi.post("/api/auth/login", { email, password });
      const user = response?.user;
      const authenticatedRole = roleFromValue(user?.role);
      if (typeof response?.accessToken !== "string" || !response.accessToken.trim() || !authenticatedRole || !user) {
        throw new Error("The server returned an incomplete sign-in response. Please try again.");
      }

      window.TrustHireApi.setAccessToken(response.accessToken);
      state.authUser = {
        fullName: typeof user.fullName === "string" && user.fullName.trim()
          ? user.fullName.trim()
          : typeof user.email === "string" && user.email.trim() ? user.email.trim() : authenticatedRole,
        email: typeof user.email === "string" ? user.email : "",
        userId: Number.isInteger(user.userId) ? user.userId : null,
        role: authenticatedRole
      };
      resetStudentData();
      resetRecruiterData();
      resetAdminData();
      navigate(dashboardPath(authenticatedRole));
      toast(`Welcome back, ${state.authUser.fullName}.`);
    } catch (requestError) {
      if (requestError?.status === 401) {
        window.TrustHireApi.clearAccessToken();
        state.authUser = null;
        resetStudentData();
        resetRecruiterData();
        resetAdminData();
        updateHeaderActions();
      }
      setAuthMessage(form, requestError?.message || "We couldn't complete your request. Please try again.");
    } finally {
      clearTimeout(slowWakeTimer);
      submitButton.disabled = false;
      submitButton.innerHTML = originalButtonMarkup;
    }
  }

  function saveJob(id) {
    if (state.saved.has(id)) {
      state.saved.delete(id);
      toast("Removed from saved jobs for this preview session.");
    } else {
      state.saved.add(id);
      toast("Saved for this preview session only.");
    }
    const modal = document.querySelector(".modal-backdrop");
    if (modal) modal.remove();
    if (currentRoute().path === "/dashboard/student/saved") {
      render();
      return;
    }
    document.querySelectorAll("[data-save]").forEach((button) => {
      if (button.dataset.save !== id) return;
      const saved = state.saved.has(id);
      button.classList.toggle("saved", saved);
      button.setAttribute("aria-pressed", String(saved));
      button.setAttribute("aria-label", saved ? "Remove saved job" : "Save job");
      button.textContent = button.closest(".modal") ? (saved ? "Saved" : "Save listing") : (saved ? "♥" : "♡");
    });
  }

  function handleClick(event) {
    const target = event.target;
    if (target.closest("[data-logout]")) {
      event.preventDefault();
      window.TrustHireApi.clearAccessToken();
      state.authUser = null;
      resetStudentData();
      resetRecruiterData();
      resetAdminData();
      navigate("/", { replace: true });
      render();
      toast("You have been logged out.");
      return;
    }
    const navToggle = target.closest(".menu-toggle");
    if (navToggle) {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!expanded));
      navToggle.setAttribute("aria-label", expanded ? "Open navigation menu" : "Close navigation menu");
      nav.classList.toggle("open", !expanded);
      return;
    }
    if (target.closest(".mobile-dashboard-menu")) {
      const button = target.closest(".mobile-dashboard-menu");
      const sidebar = document.querySelector(".dashboard-sidebar");
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      sidebar?.classList.toggle("open", !expanded);
      return;
    }
    const saveButton = target.closest("[data-save]");
    if (saveButton) {
      event.preventDefault();
      saveJob(saveButton.dataset.save);
      return;
    }
    const detailsButton = target.closest("[data-job-details]");
    if (detailsButton) {
      showJobDetails(detailsButton.dataset.jobDetails);
      return;
    }
    if (target.closest("[data-notifications]")) {
      toast(state.authUser?.role === "Recruiter"
        ? "Recruiter notifications remain illustrative; no live notification endpoint is connected."
        : "Notifications in this dashboard are illustrative. No live account is connected.");
      return;
    }
    const retryButton = target.closest("[data-student-retry]");
    if (retryButton) {
      const key = retryButton.dataset.studentRetry;
      if (!Object.prototype.hasOwnProperty.call(state.studentData, key)) return;
      state.studentData[key] = emptyStudentResource();
      ensureStudentResource(key);
      render();
      return;
    }
    const detailRetryButton = target.closest("[data-student-detail-retry]");
    if (detailRetryButton) {
      showStudentJobDetails(detailRetryButton.dataset.studentDetailRetry);
      return;
    }
    const recruiterRetryButton = target.closest("[data-recruiter-retry]");
    if (recruiterRetryButton) {
      retryRecruiterResource(recruiterRetryButton.dataset.recruiterRetry, recruiterRetryButton.dataset.resourceId ?? null);
      return;
    }
    const recruiterJobDetailRetry = target.closest("[data-retry-recruiter-job-details]");
    if (recruiterJobDetailRetry) {
      showRecruiterJobDetails(Number(recruiterJobDetailRetry.dataset.retryRecruiterJobDetails));
      return;
    }
    const recruiterApplicantDetailRetry = target.closest("[data-retry-recruiter-applicant-details]");
    if (recruiterApplicantDetailRetry) {
      showRecruiterApplicantDetails(Number(recruiterApplicantDetailRetry.dataset.retryRecruiterApplicantDetails));
      return;
    }
    const adminRetryButton = target.closest("[data-admin-retry]");
    if (adminRetryButton) {
      retryAdminResource(adminRetryButton.dataset.adminRetry);
      return;
    }
    const adminDetailRetryButton = target.closest("[data-admin-detail-retry]");
    if (adminDetailRetryButton) {
      showAdminDetail(adminDetailRetryButton.dataset.adminDetailRetry, Number(adminDetailRetryButton.dataset.adminId));
      return;
    }
    const adminDetailButton = target.closest("[data-admin-detail]");
    if (adminDetailButton) {
      showAdminDetail(adminDetailButton.dataset.adminDetail, Number(adminDetailButton.dataset.adminId));
      return;
    }
    const adminFindingsButton = target.closest("[data-admin-analysis-findings]");
    if (adminFindingsButton) {
      state.adminFilters.riskFindings.analysisId = Number(adminFindingsButton.dataset.adminAnalysisFindings);
      state.adminFilters.riskFindings.page = 1;
      state.adminData.riskFindings = emptyAdminPageResource();
      navigate("/dashboard/admin/risks");
      return;
    }
    const adminPageButton = target.closest("[data-admin-page]");
    if (adminPageButton) {
      changeAdminPage(adminPageButton.dataset.adminPage, Number(adminPageButton.dataset.page));
      return;
    }
    const adminActionButton = target.closest("[data-admin-action]");
    if (adminActionButton) {
      performAdminAction(adminActionButton.dataset.adminAction, Number(adminActionButton.dataset.adminId));
      return;
    }
    if (target.closest("[data-close-modal]")) {
      target.closest(".modal-backdrop")?.remove();
      return;
    }
    const companyModeButton = target.closest("[data-company-form-mode]");
    if (companyModeButton) {
      state.recruiterCompanyFormMode = companyModeButton.dataset.companyFormMode;
      render();
      return;
    }
    if (target.closest("[data-company-form-cancel]")) {
      state.recruiterCompanyFormMode = state.recruiterData.companies.status === "loaded" &&
        state.recruiterData.companies.data.length ? "view" : "create";
      render();
      return;
    }
    const selectCompanyButton = target.closest("[data-select-recruiter-company]");
    if (selectCompanyButton) {
      state.activeRecruiterCompanyId = Number(selectCompanyButton.dataset.selectRecruiterCompany);
      state.recruiterCompanyFormMode = "view";
      render();
      return;
    }
    const verifyCompanyButton = target.closest("[data-submit-company-verification]");
    if (verifyCompanyButton) {
      submitRecruiterCompanyVerification(Number(verifyCompanyButton.dataset.submitCompanyVerification));
      return;
    }
    const recruiterJobDetailsButton = target.closest("[data-recruiter-job-details]");
    if (recruiterJobDetailsButton) {
      showRecruiterJobDetails(Number(recruiterJobDetailsButton.dataset.recruiterJobDetails));
      return;
    }
    const recruiterEditJobButton = target.closest("[data-edit-recruiter-job]");
    if (recruiterEditJobButton) {
      state.editingRecruiterJobId = Number(recruiterEditJobButton.dataset.editRecruiterJob);
      navigate("/dashboard/recruiter/post-job");
      return;
    }
    const recruiterApplicantsButton = target.closest("[data-recruiter-job-applicants]");
    if (recruiterApplicantsButton) {
      state.activeRecruiterJobId = Number(recruiterApplicantsButton.dataset.recruiterJobApplicants);
      navigate("/dashboard/recruiter/applicants");
      return;
    }
    const withdrawButton = target.closest("[data-withdraw-recruiter-job]");
    if (withdrawButton) {
      showWithdrawRecruiterJobConfirmation(Number(withdrawButton.dataset.withdrawRecruiterJob));
      return;
    }
    const confirmWithdrawButton = target.closest("[data-confirm-withdraw]");
    if (confirmWithdrawButton) {
      withdrawRecruiterJob(Number(confirmWithdrawButton.dataset.confirmWithdraw));
      return;
    }
    const applicantDetailsButton = target.closest("[data-recruiter-applicant-details]");
    if (applicantDetailsButton) {
      showRecruiterApplicantDetails(Number(applicantDetailsButton.dataset.recruiterApplicantDetails));
      return;
    }
    const bookmarkButton = target.closest("[data-student-bookmark]");
    if (bookmarkButton) {
      toggleStudentBookmark(Number(bookmarkButton.dataset.studentBookmark));
      return;
    }
    const applyButton = target.closest("[data-student-apply]");
    if (applyButton) {
      applyToStudentJob(Number(applyButton.dataset.studentApply));
      return;
    }
    const studentAnalyzeJobButton = target.closest("[data-student-analyze-job]");
    if (studentAnalyzeJobButton) {
      runQuickJobRiskCheck(studentAnalyzeJobButton.dataset.studentAnalyzeJob);
      return;
    }
    const studentViewAnalysisButton = target.closest("[data-student-view-analysis]");
    if (studentViewAnalysisButton) {
      showStudentAnalysisModal(studentViewAnalysisButton.dataset.studentViewAnalysis);
      return;
    }
    const studentReportAnalysisButton = target.closest("[data-student-report-analysis]");
    if (studentReportAnalysisButton) {
      startReportFromAnalysis(studentReportAnalysisButton.dataset.studentReportAnalysis);
      return;
    }
    const studentReportJobButton = target.closest("[data-student-report-job]");
    if (studentReportJobButton) {
      startReportFromJob(studentReportJobButton.dataset.studentReportJob);
      return;
    }
    const sampleAnalyzeButton = target.closest("[data-analyze-sample]");
    if (sampleAnalyzeButton) {
      prefillAnalyzeSample(sampleAnalyzeButton.dataset.analyzeSample);
      return;
    }
    const studentDetailsButton = target.closest("[data-student-job-details]");
    if (studentDetailsButton) {
      showStudentJobDetails(studentDetailsButton.dataset.studentJobDetails);
      return;
    }
    if (target.closest("[data-forgot-password]")) {
      event.preventDefault();
      toast("Self-service password reset is not yet enabled. Contact an administrator for help.");
      return;
    }
    const categoryChip = target.closest("[data-hero-category]");
    if (categoryChip) {
      state.studentJobsSearch = categoryChip.dataset.heroCategory || "";
      navigate("/jobs");
      return;
    }
  }

  function handleSubmit(event) {
    const form = event.target;
    if (form.matches("[data-hero-search]")) {
      event.preventDefault();
      state.studentJobsSearch = String(form.elements.q?.value || "").trim();
      navigate("/jobs");
    } else if (form.matches("#student-job-filters")) {
      event.preventDefault();
      state.studentJobsSearch = String(form.elements.q?.value || "");
      renderStudentJobs();
    } else if (form.matches("[data-auth-form]")) {
      event.preventDefault();
      handleAuthSubmit(form);
    } else if (form.matches("[data-student-profile]")) {
      event.preventDefault();
      saveStudentProfile(form);
    } else if (form.matches("#student-analyze-form")) {
      event.preventDefault();
      submitStudentAnalysis(form);
    } else if (form.matches("#student-report-form")) {
      event.preventDefault();
      submitStudentReport(form);
    } else if (form.matches("#recruiter-profile-form")) {
      event.preventDefault();
      saveRecruiterProfile(form);
    } else if (form.matches("#recruiter-company-form")) {
      event.preventDefault();
      saveRecruiterCompany(form);
    } else if (form.matches("#recruiter-job-form")) {
      event.preventDefault();
      saveRecruiterJob(form);
    } else if (form.matches("#recruiter-application-status-form")) {
      event.preventDefault();
      updateRecruiterApplicationStatus(form);
    } else if (form.matches("[data-admin-filter]")) {
      event.preventDefault();
      applyAdminFilters(form);
    }
  }

  function handleInput(event) {
    const target = event.target;
    if (target.closest("#student-job-filters")) {
      const form = target.form;
      state.studentJobsSearch = form.elements.q.value;
      renderStudentJobs();
    }
  }

  function handleChange(event) {
    const target = event.target;
    if (target.matches("[data-recruiter-job-select]")) {
      state.activeRecruiterJobId = Number(target.value);
      render();
    }
  }

  function handlePasswordToggle(button) {
    const input = document.getElementById(button.dataset.togglePassword);
    if (!input) return;
    const showing = input.type === "password";
    input.type = showing ? "text" : "password";
    button.textContent = showing ? "Hide" : "Show";
    button.setAttribute("aria-label", `${showing ? "Hide" : "Show"} ${input.labels?.[0]?.textContent?.toLowerCase() || "password"}`);
  }

  document.addEventListener("click", (event) => {
    const passwordButton = event.target.closest("[data-toggle-password]");
    if (passwordButton) {
      handlePasswordToggle(passwordButton);
      return;
    }
    handleClick(event);
    if (event.target.closest(".primary-nav a")) closeMenus();
  });
  document.addEventListener("submit", handleSubmit);
  document.addEventListener("input", handleInput);
  document.addEventListener("change", handleChange);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") document.querySelector(".modal-backdrop")?.remove();
  });
  window.addEventListener("hashchange", render);
  window.addEventListener("scroll", () => {
    document.querySelector("#site-header").classList.toggle("scrolled", window.scrollY > 8);
    if (currentRoute().path !== "/") return;
    const sectionLinks = [...document.querySelectorAll(".primary-nav a[data-section]")];
    const activeSection = sectionLinks.map((link) => document.getElementById(link.dataset.section))
      .filter(Boolean).filter((section) => section.getBoundingClientRect().top <= 130).pop();
    headerActive("/", activeSection?.id || "");
  }, { passive: true });

  render();
})();
