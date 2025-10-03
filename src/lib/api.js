const API_BASE = "https://68df83ce898434f41357f45f.mockapi.io/ruhan";
const RESOURCE = "/user";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = isJson ? data?.message || data?.error : data;
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return data;
}

export async function login({ email, password }) {
  const users = await request(`${RESOURCE}?email=${encodeURIComponent(email)}`);
  const user = users?.[0] || null;
  if (!user || user.password !== password) {
    throw new Error("Invalid email or password");
  }
  return user;
}

export async function register({ name, email, password }) {
  const existing = await request(`${RESOURCE}?email=${encodeURIComponent(email)}`);
  if (existing && existing.length) {
    throw new Error("Email already registered");
  }
  const user = await request(RESOURCE, {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password,
      role: null,
      createdAt: new Date().toISOString(),
    }),
  });
  return user;
}
