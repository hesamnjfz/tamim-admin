import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "./auth-storage";

/** مبدأ API (پیش‌فرض: پورت بک‌اند Nest). اگر مسیر به‌صورت .../api ست شود، تکرار نمی‌شود. */
const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "") ??
  "http://localhost:3001";
const API_BASE = API_ORIGIN.endsWith("/api")
  ? API_ORIGIN
  : `${API_ORIGIN}/api`;

export function getApiBaseUrl(): string {
  return API_BASE;
}

type JsonEnvelope<T> = {
  status: string;
  message: string;
  data: T;
};

let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const rt = getRefreshToken();
  if (!rt || typeof window === "undefined") return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: rt }),
    });
    const body = (await res.json()) as JsonEnvelope<{
      accessToken: string;
      refreshToken: string;
    }>;
    if (
      !res.ok ||
      body.status !== "success" ||
      !body.data?.accessToken ||
      !body.data?.refreshToken
    ) {
      clearTokens();
      return false;
    }
    setTokens(body.data.accessToken, body.data.refreshToken);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

async function tryRefresh(): Promise<boolean> {
  if (!refreshing) {
    refreshing = doRefresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

export async function tamimFetch(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<Response> {
  const headers = new Headers(init.headers);
  const at = getAccessToken();
  if (at && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${at}`);
  }

  /** فقط برای درخواست‌های واقعاً احرازشده تلاش refresh انجام شود؛ ورود OTP با ۴۰۱ اشتباه refresh را خراب نکند */
  const hadAuthHeader =
    !!headers.get("Authorization")?.toString()?.trim()?.length;

  const res = await fetch(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`, {
    ...init,
    headers,
  });

  if (res.status === 401 && retry && hadAuthHeader && typeof window !== "undefined") {
    const ok = await tryRefresh();
    if (ok) {
      return tamimFetch(path, init, false);
    }
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      window.location.assign("/login");
    }
  }

  return res;
}

export async function tamimJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<{ ok: boolean; envelope: JsonEnvelope<T> | null }> {
  const res = await tamimFetch(path, init);
  let envelope: JsonEnvelope<T> | null = null;
  try {
    envelope = (await res.json()) as JsonEnvelope<T>;
  } catch {
    envelope = null;
  }
  return { ok: res.ok, envelope };
}
