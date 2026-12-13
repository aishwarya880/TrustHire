(() => {
  "use strict";

  const config = window.TrustHireConfig;
  const BASE_URL = config?.apiBaseUrl || "";
  const STATUS_MESSAGES = {
    400: "The request was invalid. Check the information and try again.",
    401: "You are not signed in or your session has expired. Please sign in again.",
    403: "You do not have permission to perform this action.",
    404: "The requested resource could not be found.",
    409: "This action conflicts with the current resource state.",
    500: "The server encountered an error. Please try again later."
  };
  let accessToken = null;

  class ApiError extends Error {
    constructor(message, { status = null, code = "API_ERROR", body = null, cause = null } = {}) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.code = code;
      this.body = body;
      if (cause) this.cause = cause;
    }
  }

  function makeUrl(path) {
    if (config?.configurationError) {
      throw new ApiError(config.configurationError, { code: "CONFIGURATION_ERROR" });
    }
    if (!BASE_URL) {
      throw new ApiError("The TrustHire API URL is not configured for this environment.", {
        code: "CONFIGURATION_ERROR"
      });
    }
    if (typeof path !== "string" || !path.trim()) {
      throw new ApiError("An API path is required.", { code: "INVALID_PATH" });
    }
    if (/^[a-z][a-z\d+.-]*:\/\//i.test(path) || path.startsWith("//")) {
      throw new ApiError("API paths must be relative to the configured base URL.", {
        code: "INVALID_PATH"
      });
    }
    return new URL(path.replace(/^\/+/, ""), `${BASE_URL}/`).toString();
  }

  function messageFromBody(body) {
    if (typeof body === "string" && body.trim()) return body.trim();
    if (!body || typeof body !== "object") return "";

    const errors = body.errors || body.Errors;
    if (errors && typeof errors === "object") {
      const validationMessages = Object.values(errors)
        .flat()
        .filter((message) => typeof message === "string" && message.trim());
      if (validationMessages.length) return validationMessages.join(" ");
    }

    const message = body.message || body.Message || body.detail || body.Detail || body.title || body.Title;
    return typeof message === "string" ? message : "";
  }

  async function readResponse(response) {
    let text;
    try {
      text = await response.text();
    } catch (error) {
      if (error instanceof TypeError) throw networkError(error);
      throw error;
    }

    if (!text) return { body: null, invalidJson: false };
    if ((response.headers.get("content-type") || "").toLowerCase().includes("json")) {
      try {
        return { body: JSON.parse(text), invalidJson: false };
      } catch {
        return { body: text, invalidJson: true };
      }
    }
    return { body: text, invalidJson: false };
  }

  function networkError(cause) {
    return new ApiError(
      `Could not connect to the TrustHire API at ${BASE_URL}. Check that the API is running and that this frontend origin is allowed by CORS.`,
      { code: "NETWORK_ERROR", cause }
    );
  }

  async function request(method, path, body, options = {}) {
    const url = makeUrl(path);
    const headers = new Headers(options.headers || {});
    let serializedBody;
    headers.set("Accept", "application/json");

    if (body !== undefined) {
      try {
        serializedBody = JSON.stringify(body);
      } catch (error) {
        if (error instanceof TypeError) {
          throw new ApiError("The request body could not be encoded as JSON.", {
            code: "JSON_SERIALIZATION_ERROR",
            cause: error
          });
        }
        throw error;
      }
      if (typeof serializedBody !== "string") {
        throw new ApiError("The request body must be JSON serializable.", {
          code: "JSON_SERIALIZATION_ERROR"
        });
      }
      headers.set("Content-Type", "application/json");
    }

    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

    const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 65000;
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    let timeoutId = null;
    let abortForwarder = null;
    if (controller) {
      if (options.signal) {
        if (options.signal.aborted) controller.abort(options.signal.reason);
        else {
          abortForwarder = () => controller.abort(options.signal.reason);
          options.signal.addEventListener("abort", abortForwarder, { once: true });
        }
      }
      if (timeoutMs > 0) {
        timeoutId = setTimeout(() => controller.abort("TIMEOUT"), timeoutMs);
      }
    }

    const init = { method, headers };
    if (controller) init.signal = controller.signal;
    else if (options.signal) init.signal = options.signal;
    if (body !== undefined) init.body = serializedBody;

    let response;
    try {
      response = await fetch(url, init);
    } catch (error) {
      if (controller?.signal?.aborted && controller.signal.reason === "TIMEOUT") {
        throw new ApiError("The server took too long to respond while waking up. Please try again in a few seconds.", {
          code: "REQUEST_TIMEOUT",
          cause: error
        });
      }
      if (error instanceof TypeError) throw networkError(error);
      throw error;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (abortForwarder && options.signal) {
        options.signal.removeEventListener("abort", abortForwarder);
      }
    }

    const { body: responseBody, invalidJson } = await readResponse(response);
    if (!response.ok) {
      if (response.status === 401) accessToken = null;
      const statusMessage = STATUS_MESSAGES[response.status] ||
        `The request failed with status ${response.status}.`;
      const serverMessage = response.status === 500 ? "" : messageFromBody(responseBody);
      throw new ApiError(serverMessage || statusMessage, {
        status: response.status,
        code: `HTTP_${response.status}`,
        body: responseBody
      });
    }

    if (invalidJson) {
      throw new ApiError("The server returned an invalid JSON response.", {
        status: response.status,
        code: "INVALID_JSON_RESPONSE",
        body: responseBody
      });
    }
    return options.includeHeaders
      ? { data: responseBody, headers: response.headers }
      : responseBody;
  }

  function get(path, options) {
    return request("GET", path, undefined, options);
  }

  function getWithMetadata(path, options) {
    return request("GET", path, undefined, { ...options, includeHeaders: true });
  }

  function post(path, body, options) {
    return request("POST", path, body, options);
  }

  function put(path, body, options) {
    return request("PUT", path, body, options);
  }

  function deleteRequest(path, options) {
    return request("DELETE", path, undefined, options);
  }

  let lastWarmUpAt = 0;
  let warmUpInFlight = null;

  function warmUp(force = false) {
    if (!BASE_URL || config?.configurationError) return Promise.resolve(false);
    const now = Date.now();
    if (!force && warmUpInFlight) return warmUpInFlight;
    if (!force && now - lastWarmUpAt < 180000) return Promise.resolve(true);

    lastWarmUpAt = now;
    warmUpInFlight = fetch(makeUrl("/api/health?warm=1"), {
      method: "GET",
      headers: { Accept: "application/json" }
    })
      .then((res) => res.ok)
      .catch(() => {
        lastWarmUpAt = 0;
        return false;
      })
      .finally(() => {
        warmUpInFlight = null;
      });
    return warmUpInFlight;
  }

  const client = Object.freeze({
    baseUrl: BASE_URL,
    ApiError,
    get,
    getWithMetadata,
    post,
    put,
    delete: deleteRequest,
    warmUp,
    setAccessToken(token) {
      if (typeof token !== "string" || !token.trim()) {
        throw new ApiError("A non-empty access token is required.", {
          code: "INVALID_TOKEN"
        });
      }
      accessToken = token.trim();
    },
    clearAccessToken() {
      accessToken = null;
    }
  });

  Object.defineProperty(window, "TrustHireApi", {
    value: client,
    writable: false,
    configurable: false
  });

  warmUp();
})();
