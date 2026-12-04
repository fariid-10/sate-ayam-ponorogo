export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }

  allMessages(): string[] {
    if (!this.errors) return [this.message];
    const list = Object.values(this.errors).flat();
    return list.length > 0 ? list : [this.message];
  }
}

const BASE_API = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
const STORE_ID = process.env.NEXT_PUBLIC_STORE_ID || "sate-mas-yudi";

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? window.localStorage.getItem("sate_auth_token") : null;

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("x-store-id", STORE_ID);
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE_API}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      window.localStorage.removeItem("sate_auth_token");
    }
    throw new ApiError(
      data?.message || `Permintaan gagal (${res.status})`,
      res.status,
      data?.errors
    );
  }

  return data as T;
}
