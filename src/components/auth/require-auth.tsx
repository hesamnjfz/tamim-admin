"use client";

import { clearTokens, decodeJwtPayloadUnsafe, getAccessToken } from "@/lib/auth-storage";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

export default function RequireAuth({
  children,
  requireAdmin = true,
}: {
  children: ReactNode;
  requireAdmin?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!pathname.startsWith("/login")) {
      const t = getAccessToken();
      if (!t) {
        router.replace(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      if (requireAdmin) {
        const payload = decodeJwtPayloadUnsafe(t);
        if (payload?.role !== "ADMIN") {
          clearTokens();
          router.replace("/login?forbidden=1");
          return;
        }
      }
    }
    setReady(true);
  }, [pathname, router, requireAdmin]);

  if (!ready && !pathname.startsWith("/login")) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-admin-bg text-sm text-slate-500">
        در حال بررسی نشست…
      </div>
    );
  }

  return <>{children}</>;
}
