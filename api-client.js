const API_URL = "api/index.php";

window.klpcApi = {
  async getSession() {
    return request("session");
  },

  async getCurrentUser() {
    const session = await request("session");
    return session.user;
  },

  async request(action, options = {}) {
    const method = options.method || "GET";
    const headers = {};
    let body;

    if (method !== "GET") {
      const session = await request("session");
      headers["X-CSRF-Token"] = session.csrfToken;
      if (options.body instanceof FormData) {
        body = options.body;
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(options.body || {});
      }
    }

    return request(action, { method, headers, body });
  },
};

async function request(action, options = {}) {
  const response = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {
    credentials: "same-origin",
    ...options,
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      "The PHP API did not return JSON. Start the site through PHP (not file:// or Live Server), then open its http:// address.",
    );
  }
  if (!response.ok) {
    throw new Error(data.error || `The request failed (${response.status}).`);
  }
  return data;
}
