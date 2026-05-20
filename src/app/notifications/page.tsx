"use client";

import { tamimJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  ChevronLeft,
  Loader2,
  Scale,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

type FilterTab = "all" | "unread" | "legal";

const TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "unread", label: "خوانده‌نشده‌ها" },
  { id: "legal", label: "امور حقوقی (LEGAL_CASE)" },
];

function formatNotificationDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fa-IR", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTypeIcon(type: string): LucideIcon {
  if (type === "LEGAL_CASE") return Scale;
  return Bell;
}

function getTypeLabel(type: string): string {
  if (type === "LEGAL_CASE") return "امور حقوقی";
  return type;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { ok, envelope } = await tamimJson<NotificationItem[]>(
        "/notifications",
      );
      if (ok && envelope?.status === "success" && Array.isArray(envelope.data)) {
        setNotifications(envelope.data);
        setError(null);
      } else {
        setNotifications([]);
        setError("دریافت اعلان‌ها با خطا مواجه شد");
      }
    } catch {
      setNotifications([]);
      setError("اتصال به سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const filteredNotifications = useMemo(() => {
    if (activeTab === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    if (activeTab === "legal") {
      return notifications.filter((n) => n.type === "LEGAL_CASE");
    }
    return notifications;
  }, [notifications, activeTab]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const { ok } = await tamimJson<{ count: number }>(
        "/notifications/read-all",
        { method: "PATCH" },
      );
      if (ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      }
    } catch {
      setError("علامت‌گذاری همه اعلان‌ها ممکن نشد");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleCardClick = async (item: NotificationItem) => {
    if (actingId) return;
    setActingId(item.id);

    try {
      if (!item.isRead) {
        const { ok } = await tamimJson<NotificationItem>(
          `/notifications/${item.id}/read`,
          { method: "PATCH" },
        );
        if (ok) {
          setNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
          );
        }
      }
    } catch {
      /* در صورت خطا هم می‌توان به لینک رفت */
    } finally {
      setActingId(null);
    }

    if (item.link) {
      router.push(item.link);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 md:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-800 md:text-2xl">
            مدیریت اعلان‌های سیستم
          </h1>
          <p className="text-sm text-slate-600">
            {loading
              ? "در حال بارگذاری…"
              : `${notifications.length.toLocaleString("fa-IR")} اعلان · ${unreadCount.toLocaleString("fa-IR")} خوانده‌نشده`}
          </p>
        </div>
        <button
          type="button"
          disabled={markingAll || unreadCount === 0}
          onClick={() => void handleMarkAllRead()}
          className={cn(
            "inline-flex shrink-0 items-center justify-center gap-2 self-start",
            "rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-700",
            "nm-card nm-btn-press transition-[transform,box-shadow] duration-150",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          {markingAll ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <CheckCheck className="size-4 text-admin-accent" aria-hidden />
          )}
          خواندن همه اعلان‌ها
        </button>
      </header>

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-rose-200/80 bg-rose-50/80 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </p>
      ) : null}

      <div
        role="tablist"
        aria-label="فیلتر اعلان‌ها"
        className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "shrink-0 rounded-2xl px-4 py-2 text-sm font-medium transition-all duration-150",
                "nm-btn-press",
                active
                  ? "nm-inset text-admin-accent"
                  : "nm-card text-slate-600 hover:text-slate-800",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section aria-live="polite" className="space-y-3 md:space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
            <Loader2 className="size-8 animate-spin text-admin-accent" />
            <p className="text-sm">در حال دریافت اعلان‌ها…</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="nm-card rounded-3xl px-6 py-14 text-center">
            <Bell className="mx-auto size-10 text-slate-400" aria-hidden />
            <p className="mt-3 text-sm font-medium text-slate-700">
              اعلانی در این دسته وجود ندارد
            </p>
            <p className="mt-1 text-xs text-slate-500">
              تب دیگری را انتخاب کنید یا بعداً سر بزنید
            </p>
          </div>
        ) : (
          filteredNotifications.map((item, index) => {
            const Icon = getTypeIcon(item.type);
            const busy = actingId === item.id;

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04, duration: 0.25 }}
              >
                <button
                  type="button"
                  disabled={!!actingId}
                  onClick={() => void handleCardClick(item)}
                  className={cn(
                    "group relative flex w-full gap-3 rounded-3xl p-4 text-right transition-all duration-150 md:gap-4 md:p-5",
                    "nm-card nm-btn-press",
                    "disabled:cursor-wait disabled:opacity-70",
                    item.isRead
                      ? "opacity-75 hover:opacity-90"
                      : "bg-sky-50/50 ring-1 ring-sky-200/40 hover:bg-sky-50/70",
                  )}
                >
                  {!item.isRead ? (
                    <span
                      className="absolute top-4 end-4 size-2.5 rounded-full bg-sky-500 shadow-[0_0_0_3px_rgba(14,165,233,0.2)]"
                      aria-hidden
                    />
                  ) : null}

                  <div
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-2xl md:size-12",
                      "nm-inset",
                      item.isRead
                        ? "bg-slate-100 text-slate-500"
                        : "bg-sky-100 text-sky-600",
                    )}
                  >
                    <Icon className="size-5 md:size-6" aria-hidden />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1 pe-4 md:pe-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2
                        className={cn(
                          "text-sm font-semibold md:text-base",
                          item.isRead ? "text-slate-600" : "text-slate-800",
                        )}
                      >
                        {item.title}
                      </h2>
                      <time
                        dateTime={item.createdAt}
                        className="shrink-0 text-[0.65rem] text-slate-400 md:text-xs"
                      >
                        {formatNotificationDateTime(item.createdAt)}
                      </time>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 md:text-sm">
                      {item.message}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span
                        className={cn(
                          "rounded-lg px-2 py-0.5 text-[0.65rem] font-medium md:text-xs",
                          item.isRead
                            ? "bg-slate-100 text-slate-500"
                            : "bg-sky-100/80 text-sky-700",
                        )}
                      >
                        {getTypeLabel(item.type)}
                      </span>
                      {item.link ? (
                        <span className="inline-flex items-center gap-0.5 text-[0.65rem] text-slate-400 group-hover:text-admin-accent md:text-xs">
                          مشاهده جزئیات
                          <ChevronLeft className="size-3.5" aria-hidden />
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {busy ? (
                    <Loader2 className="absolute bottom-4 start-4 size-4 animate-spin text-slate-400" />
                  ) : null}
                </button>
              </motion.article>
            );
          })
        )}
      </section>
    </div>
  );
}
