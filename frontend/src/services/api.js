const API_URL = import.meta.env.VITE_API_URL || "";


export async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});

  const token = localStorage.getItem("CampusFlow-token");

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data = {};

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("CampusFlow-token");
      window.dispatchEvent(new Event("CampusFlow-auth-expired"));
    }

    const error = new Error(
      data.message || data.error || "Something went wrong. Please try again.",
    );
    error.status = response.status;
    throw error;
  }

  return data;
}
