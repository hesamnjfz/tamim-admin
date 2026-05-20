const ACCESS = "tamim_access_token";
const REFRESH = "tamim_refresh_token";

export function setTokens(access: string, refresh: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS, access);
  localStorage.setItem(REFRESH, refresh);
  /** mirror در کوکی؛ فقط نشانگر نشست — توکن واقعی در لوکال‌استوریج است */
  document.cookie = `tamim_has_session=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH);
}

export function clearTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS);
  localStorage.removeItem(REFRESH);
  document.cookie =
    "tamim_has_session=; path=/; max-age=0; SameSite=Lax";
}

/** فقط برای UI؛ بدون اعتبارپذیری رمزنگاری */
export function decodeJwtPayloadUnsafe(
  token: string,
): { role?: string; mobile?: string; sub?: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const json = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as {
      role?: string;
      mobile?: string;
      sub?: string;
    };
  } catch {
    return null;
  }
}
