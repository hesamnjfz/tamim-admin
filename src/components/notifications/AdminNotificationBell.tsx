"use client";

import { tamimJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Bell, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

function formatBadgeCount(count: number): string {
  return count > 9 ? "۹+" : count.toLocaleString("fa-IR");
}

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 60) return "همین الان";
  if (abs < 3600) return `${Math.floor(abs / 60)} دقیقه پیش`;
  if (abs < 86400) return `${Math.floor(abs / 3600)} ساعت پیش`;
  return date.toLocaleDateString("fa-IR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminNotificationBell() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadUnreadCount = useCallback(async () => {
    try {
      const { ok, envelope } = await tamimJson<number>(
        "/notifications/unread-count",
      );
      if (ok && envelope?.status === "success" && typeof envelope.data === "number") {
        setUnreadCount(envelope.data);
        setFetchError(null);
      } else {
        setUnreadCount(0);
      }
    } catch {
      setUnreadCount(0);
      setFetchError("بارگذاری تعداد اعلان‌ها ممکن نشد");
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoadingList(true);
    try {
      const { ok, envelope } = await tamimJson<NotificationItem[]>(
        "/notifications",
      );
      if (ok && envelope?.status === "success" && Array.isArray(envelope.data)) {
        setItems(envelope.data.slice(0, 5));
        setFetchError(null);
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
      setFetchError("بارگذاری لیست اعلان‌ها ممکن نشد");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadUnreadCount();
  }, [loadUnreadCount]);

  useEffect(() => {
    if (!isOpen) return;
    void loadNotifications();
  }, [isOpen, loadNotifications]);

  useEffect(() => {
    if (!isOpen) return;

    const onDocumentClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    const timerId = window.setTimeout(() => {
      document.addEventListener("click", onDocumentClick);
    }, 0);

    document.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener("click", onDocumentClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const handleNotificationClick = async (item: NotificationItem) => {
    if (actingId) return;
    setActingId(item.id);

    try {
      const { ok } = await tamimJson<NotificationItem>(
        `/notifications/${item.id}/read`,
        { method: "PATCH" },
      );
      if (ok) {
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
        );
        if (!item.isRead) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
      }
    } catch {
      /* منو باز بماند */
    } finally {
      setActingId(null);
    }

    setIsOpen(false);

    if (item.link) {
      router.push(item.link);
    }
  };

  return (
    <div ref={rootRef} className="relative z-[100] overflow-visible">
      <button
        type="button"
        aria-label="اعلان‌ها"
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        className={cn(
          "relative nm-card rounded-3xl p-3 text-slate-600 md:p-3.5",
          "nm-btn-press transition-[transform,box-shadow] duration-150 ease-out",
          "hover:text-slate-800 active:scale-95",
        )}
      >
        <Bell className="size-6 md:size-7" aria-hidden />
        {unreadCount > 0 ? (
          <span className="pointer-events-none absolute -top-0.5 -end-0.5 flex min-h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[0.625rem] font-bold leading-none text-white shadow-[0_0_0_2px_#eef2f7]">
            {formatBadgeCount(unreadCount)}
          </span>
        ) : null}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="لیست اعلان‌ها"
          className="absolute top-full end-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-white/50 bg-admin-bg shadow-[8px_8px_24px_rgba(21,34,56,0.12)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="border-b border-slate-200/60 px-4 py-3">
            <p className="text-sm font-semibold text-slate-800">اعلان‌ها</p>
            {unreadCount > 0 ? (
              <p className="mt-0.5 text-xs text-slate-500">
                {unreadCount.toLocaleString("fa-IR")} اعلان خوانده‌نشده
              </p>
            ) : null}
          </div>

          <div className="max-h-72 overflow-y-auto">
            {fetchError ? (
              <p className="px-4 py-4 text-center text-xs text-rose-600/90">
                {fetchError}
              </p>
            ) : null}
            {loadingList ? (
              <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" />
                در حال بارگذاری…
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                اعلانی وجود ندارد
              </p>
            ) : (
              <ul className="divide-y divide-slate-200/60">
                {items.map((item) => {
                  const busy = actingId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={!!actingId}
                        onClick={() => void handleNotificationClick(item)}
                        className={cn(
                          "flex w-full gap-3 px-4 py-3 text-right transition-colors",
                          "hover:bg-white/40 disabled:opacity-60",
                          !item.isRead && "bg-sky-50/80",
                        )}
                      >
                        {!item.isRead ? (
                          <span
                            className="mt-1.5 size-2 shrink-0 rounded-full bg-sky-500"
                            aria-hidden
                          />
                        ) : (
                          <span className="mt-1.5 size-2 shrink-0" aria-hidden />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-800">
                            {item.title}
                          </span>
                          <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {item.message}
                          </span>
                          <span className="mt-1 block text-[0.65rem] text-slate-400">
                            {formatNotificationTime(item.createdAt)}
                          </span>
                        </span>
                        {busy ? (
                          <Loader2 className="mt-1 size-4 shrink-0 animate-spin text-slate-400" />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-slate-200/60 p-2">
            <Link
              href="/notifications"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className={cn(
                "block w-full rounded-2xl px-3 py-2.5 text-center text-xs font-medium text-slate-700",
                "nm-card nm-btn-press transition-[transform,box-shadow] md:text-sm",
              )}
            >
              مشاهده همه اعلان‌ها
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
