(() => {
  "use strict";

  const hostname = window.location.hostname.toLowerCase();
  const isDevelopment =
    window.location.protocol === "file:" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]";
  const environment = isDevelopment ? "development" : "production";
  const metaName = `trusthire-api-url-${environment}`;
  const configuredUrl = document.querySelector(`meta[name="${metaName}"]`)?.content.trim() || "";
  let apiBaseUrl = "";
  let configurationError = "";

  if (!configuredUrl) {
    configurationError = `The ${environment} TrustHire API URL is not configured.`;
  } else {
    try {
      const url = new URL(configuredUrl);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      ) {
        throw new TypeError("The API URL must be an absolute HTTP(S) base URL.");
      }
      if (environment === "production" && url.protocol !== "https:") {
        throw new TypeError("The production TrustHire API URL must use HTTPS.");
      }
      apiBaseUrl = url.toString().replace(/\/+$/, "");
    } catch (error) {
      configurationError = error.message || "The TrustHire API URL is invalid.";
    }
  }

  Object.defineProperty(window, "TrustHireConfig", {
    value: Object.freeze({ environment, apiBaseUrl, configurationError }),
    writable: false,
    configurable: false
  });
})();
