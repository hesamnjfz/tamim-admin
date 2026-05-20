"use client";

import RequireAuth from "@/components/auth/require-auth";
import {
  clearTokens,
  decodeJwtPayloadUnsafe,
  getAccessToken,
} from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const sidebarNav = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
  { href: "/contracts", label: "مدیریت قراردادها", icon: FileText },
  { href: "/users", label: "کاربران", icon: Users },
  { href: "/tickets", label: "تیکت‌های پشتیبانی", icon: MessageSquare },
  { href: "/settings", label: "تنظیمات", icon: Settings },
] as const;

const bottomNav = sidebarNav.slice(0, 4);

type AdminLayoutProps = {
  children: React.ReactNode;
  userName?: string;
};

export default function AdminLayout({
  children,
  userName = "مدیر سیستم",
}: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [displayLabel, setDisplayLabel] = useState(userName);

  useEffect(() => {
    const t = getAccessToken();
    const m = t ? decodeJwtPayloadUnsafe(t)?.mobile : undefined;
    setDisplayLabel(m ?? userName);
  }, [pathname, userName]);

  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname.startsWith(href);

  if (pathname?.startsWith("/login")) {
    return <>{children}</>;
  }

  return (
    <RequireAuth>
      <div className="relative min-h-dvh bg-admin-bg pb-24 md:pb-0">
      <motion.aside
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "fixed top-0 right-0 z-40 hidden h-full w-[17rem] flex-col gap-6 p-4 md:flex",
        )}
      >
        <div className="nm-card flex h-[calc(100dvh-2rem)] flex-col gap-8 rounded-4xl p-5">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.3 }}
            className="text-center text-lg font-semibold text-slate-800"
          >
            پنل مدیریت
          </motion.div>
          <nav className="flex flex-1 flex-col gap-2 overflow-y-auto">
            {sidebarNav.map((item, index) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.06 * index,
                    duration: 0.28,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-300 nm-btn-press",
                      active
                        ? "nm-inset text-admin-accent"
                        : "text-slate-700 hover:bg-black/[0.06]",
                    )}
                  >
                    <Icon className="size-5 shrink-0 opacity-90" aria-hidden />
                    {item.label}
                  </Link>
                </motion.div>
              );
            })}
          </nav>
        </div>
      </motion.aside>

      <div className="flex min-h-dvh flex-col md:mr-[17rem]">
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="sticky top-0 z-30 px-4 pb-3 pt-4 md:px-6 md:pb-4 md:pt-6"
        >
          <div className="nm-card flex flex-wrap items-center justify-between gap-4 rounded-4xl px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2 text-sm text-slate-600">
                <span className="relative flex size-3 shrink-0 items-center justify-center">
                  <span
                    className="absolute inline-flex size-full rounded-full bg-emerald-400/35 blur-[2px]"
                    aria-hidden
                  />
                  <span
                    className="relative size-2.5 rounded-full bg-emerald-500 nm-connection-dot shadow-[0_0_10px_rgba(16,185,129,0.65)]"
                    aria-hidden
                  />
                </span>
                اتصال به سرور برقرار است
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-slate-800">
                {displayLabel}
              </span>
              <button
                type="button"
                className={cn(
                  "nm-card rounded-2xl px-4 py-2 text-sm font-medium text-slate-700 nm-btn-press",
                  "flex items-center gap-2",
                )}
                onClick={() => {
                  clearTokens();
                  router.replace("/login");
                  router.refresh();
                }}
              >
                <LogOut className="size-4" aria-hidden />
                خروج
              </button>
            </div>
          </div>
        </motion.header>

        <main className="relative flex-1 px-4 pb-8 md:px-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <motion.nav
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2 md:hidden"
        aria-label="ناوبری اصلی موبایل"
      >
        <div className="nm-card flex items-center justify-around rounded-4xl px-2 py-2">
          {bottomNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex size-12 flex-col items-center justify-center rounded-2xl transition-all duration-300 nm-btn-press",
                  active ? "nm-inset text-admin-accent" : "text-slate-600",
                )}
                aria-current={active ? "page" : undefined}
                title={item.label}
              >
                <Icon className="size-6" aria-hidden />
              </Link>
            );
          })}
        </div>
      </motion.nav>
      </div>
    </RequireAuth>
  );
}
