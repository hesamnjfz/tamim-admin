"use client";

import { tamimJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Eye,
  Headphones,
  Loader2,
  Search,
  Send,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/** پیام داخل رشتهٔ گفت‌وگوی تیکت */
export type TicketChatMessage = {
  id: string;
  sender: "user" | "admin";
  text: string;
  time: string;
};

/** شکل انعطاف‌پذیر هم‌راستا با API */
export type TicketRow = {
  id: string;
  /** اگر بک‌اند شمارهٔ نمایشی جدا بفرستد */
  ticketNumber?: string | null;
  subject: string;
  status: string;
  priority: string;
  updatedAt?: string | null;
  createdAt?: string | null;
  user?: { id?: string; name?: string; mobile?: string } | null;
  userName?: string | null;
  messages?: TicketChatMessage[];
};

/**
 * موقت: با true بودن، لیست از Mock پر می‌شود و fetch غیرفعال است (فاز تست UI چت).
 * برای اتصال مجدد به API مقدار را false کنید.
 */
const USE_MOCK_TICKETS = true;

/** دادهٔ آزمایشی — هر تیکت شامل آرایهٔ messages برای پیش‌نمایش کشوی چت */
const MOCK_TICKETS_DATA: TicketRow[] = [
  {
    id: "1",
    ticketNumber: "TCK-1024",
    subject: "مشکل در تمدید قرارداد اشتراک",
    userName: "علی رضایی",
    priority: "HIGH",
    status: "PENDING",
    updatedAt: "2026-05-18T14:20:00.000Z",
    messages: [
      {
        id: "m1",
        sender: "user",
        text: "سلام، من موقع تمدید قرارداد با ارور تراکنش مواجه میشم.",
        time: "۱۰:۳۰",
      },
      {
        id: "m2",
        sender: "admin",
        text: "سلام وقت بخیر علی عزیز. لطفاً شناسه تراکنش یا اسکرین‌شات ارور رو بفرستید.",
        time: "۱۰:۴۵",
      },
      {
        id: "m3",
        sender: "user",
        text: "ممنون، ارور این هست: خطای عدم پاسخ از درگاه بانکی.",
        time: "۱۱:۰۰",
      },
    ],
  },
  {
    id: "2",
    ticketNumber: "TCK-1025",
    subject: "عدم نمایش داشبورد کاربری",
    userName: "سارا محمدی",
    priority: "MEDIUM",
    status: "ANSWERED",
    updatedAt: "2026-05-17T09:45:00.000Z",
    messages: [
      {
        id: "m4",
        sender: "user",
        text: "داشبورد من از صبح سفید نشون داده میشه.",
        time: "۰۹:۱۵",
      },
      {
        id: "m5",
        sender: "admin",
        text: "سلام سارا جان، یک بار حافظه کش مرورگرتون رو پاک کنید درست میشه.",
        time: "۰۹:۳۰",
      },
    ],
  },
  {
    id: "3",
    ticketNumber: "TCK-1026",
    subject: "درخواست صدور فاکتور رسمی برای اشتراک سالانه",
    userName: "محمد کریمی",
    priority: "LOW",
    status: "CLOSED",
    updatedAt: "2026-05-15T11:00:00.000Z",
    messages: [
      {
        id: "m6",
        sender: "user",
        text: "لطفاً فاکتور رسمی اشتراک سال گذشته را برای حسابداری ارسال کنید.",
        time: "۱۴:۰۵",
      },
      {
        id: "m7",
        sender: "admin",
        text: "فاکتور از طریق ایمیل ثبت‌شده در حساب کاربری ارسال شد. در صورت نیاز به اصلاحات با ما تماس بگیرید.",
        time: "۱۴:۴۲",
      },
      {
        id: "m8",
        sender: "user",
        text: "دریافت شد، ممنون از پیگیری سریع.",
        time: "۱۵:۱۰",
      },
    ],
  },
];

const STATUS_MAP = {
  PENDING: {
    label: "در انتظار پاسخ",
    className:
      "border border-amber-200 bg-amber-50 text-amber-700",
  },
  ANSWERED: {
    label: "پاسخ داده شده",
    className:
      "border border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  CLOSED: {
    label: "بسته شده",
    className:
      "border border-slate-200 bg-slate-100 text-slate-600",
  },
} as const;

type StatusKey = keyof typeof STATUS_MAP;

const PRIORITY_MAP = {
  HIGH: {
    label: "بالا",
    className: "bg-rose-50 text-rose-600",
  },
  MEDIUM: {
    label: "متوسط",
    className: "bg-blue-50 text-blue-600",
  },
  LOW: {
    label: "پایین",
    className: "bg-slate-50 text-slate-500",
  },
} as const;

type PriorityKey = keyof typeof PRIORITY_MAP;

/** مقدار انتخاب‌شده در کشوی وضعیت؛ اتصال فیلتر در مرحله بعد */
type TicketStatusFilterValue = "ALL" | StatusKey;

const TICKET_STATUS_FILTER_OPTIONS: {
  value: TicketStatusFilterValue;
  label: string;
}[] = [
  { value: "ALL", label: "همه وضعیت‌ها" },
  { value: "PENDING", label: "در انتظار پاسخ" },
  { value: "ANSWERED", label: "پاسخ داده شده" },
  { value: "CLOSED", label: "بسته شده" },
];

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

/** ورودی‌های نوار ابزار: هم‌ارتفاع با فیلترهای صفحهٔ کاربران / قراردادها */
const glassToolbarControlClass = cn(
  "min-h-11 w-full rounded-xl border border-white/20 bg-white/70 px-4 py-3 text-sm text-slate-800 backdrop-blur-md",
  "shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
  "outline-none transition-[box-shadow,border-color,background-color] duration-150",
  "placeholder:text-slate-400",
  "hover:border-admin-accent/28 hover:bg-white/85",
  "focus:border-admin-accent/45 focus:ring-2 focus:ring-admin-accent/35 focus:ring-offset-0",
);

function normalizeCode(raw: string | undefined | null): string {
  return String(raw ?? "").trim().toUpperCase();
}

function mapStatus(raw: string): { label: string; className: string } {
  const key = normalizeCode(raw) as StatusKey;
  if (key in STATUS_MAP) return STATUS_MAP[key];
  const trimmed = String(raw ?? "").trim();
  return {
    label: trimmed.length > 0 ? trimmed : "نامشخص",
    className:
      "border border-slate-200 bg-slate-50 text-slate-600",
  };
}

function mapPriority(raw: string): { label: string; className: string } {
  const key = normalizeCode(raw) as PriorityKey;
  if (key in PRIORITY_MAP) return PRIORITY_MAP[key];
  const trimmed = String(raw ?? "").trim();
  return {
    label: trimmed.length > 0 ? trimmed : "نامشخص",
    className: "border border-slate-200 bg-slate-50 text-slate-600",
  };
}

function StatusBadge({ status }: { status: string }) {
  const { label, className } = mapStatus(status);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      {label}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const { label, className } = mapPriority(priority);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      {label}
    </span>
  );
}

function formatTicketDate(iso: string | undefined | null): string {
  const v = String(iso ?? "").trim();
  if (!v) return "—";
  try {
    return new Date(v).toLocaleString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

/** برای سلول شناسه: ترجیح با ticketNumber، وگرنه کوتاه‌سازی id */
function formatTicketDisplayRef(row: TicketRow): string {
  const num = row.ticketNumber?.trim();
  if (num) return num;
  const id = row.id?.trim() ?? "";
  if (id.length <= 12) return id;
  return `${id.slice(0, 8)}…`;
}

function getTicketUserDisplay(row: TicketRow): string {
  const nested = row.user?.name?.trim();
  if (nested) return nested;
  const flat = row.userName?.trim();
  if (flat) return flat;
  return "—";
}

function getTicketLastActivityIso(row: TicketRow): string | undefined {
  const u = row.updatedAt?.trim();
  if (u) return u;
  return row.createdAt?.trim() || undefined;
}

function getTicketSortTime(row: TicketRow): number {
  const t = new Date(getTicketLastActivityIso(row) ?? "").getTime();
  return Number.isNaN(t) ? 0 : t;
}

function TicketChatDrawer({
  ticket,
  onClose,
  replyText,
  onReplyChange,
  onSendMessage,
  onCloseTicket,
}: {
  ticket: TicketRow;
  onClose: () => void;
  replyText: string;
  onReplyChange: (value: string) => void;
  onSendMessage: () => void;
  onCloseTicket: () => void;
}) {
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const refDisplay = formatTicketDisplayRef(ticket);
  const userLabel = getTicketUserDisplay(ticket);
  const thread = ticket.messages ?? [];
  const isTicketClosed = normalizeCode(ticket.status) === "CLOSED";

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [thread.length, ticket.id]);

  return (
    <motion.div
      className="fixed inset-0 z-[100]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.div
        role="presentation"
        aria-hidden
        className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
      />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-chat-drawer-title"
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-[min(100vw,26rem)] flex-col",
          "border-r border-white/20 bg-white/90 shadow-2xl backdrop-blur-md",
          "md:max-w-md",
        )}
        initial={{ x: "100%", opacity: 0.94 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: "100%", opacity: 0.94 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          className={cn(
            "flex shrink-0 flex-col gap-3 border-b border-slate-200/80 px-4 py-4 md:px-5",
            "bg-white/55 backdrop-blur-md",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p
                id="ticket-chat-drawer-title"
                className="font-mono text-[11px] font-medium tabular-nums text-slate-500"
                dir="ltr"
              >
                #{refDisplay}
              </p>
              <h2 className="text-base font-semibold leading-snug text-slate-900 line-clamp-2">
                {ticket.subject}
              </h2>
              <p className="text-xs text-slate-600">
                کاربر:{" "}
                <span className="font-medium text-slate-800">{userLabel}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white/90",
                "text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent/35",
              )}
              aria-label="بستن"
            >
              <X className="size-5" strokeWidth={2} aria-hidden />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/50 pt-3">
            <StatusBadge status={String(ticket.status)} />
            {isTicketClosed ? (
              <span className="text-sm text-slate-500">
                این تیکت بسته شده است
              </span>
            ) : (
              <button
                type="button"
                onClick={onCloseTicket}
                className={cn(
                  "rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors",
                  "hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40 focus-visible:ring-offset-2",
                )}
              >
                بستن تیکت
              </button>
            )}
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col bg-gradient-to-b from-slate-50/50 to-white/40">
          <div
            ref={chatScrollRef}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-5"
          >
            <p className="text-center text-[11px] font-medium text-slate-400">
              تاریخچهٔ پیام‌ها
            </p>
            {thread.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                هنوز پیامی ثبت نشده است.
              </p>
            ) : null}
            {thread.map((m) =>
              m.sender === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="flex max-w-[75%] flex-col items-end gap-1">
                    <div
                      className={cn(
                        "bg-slate-100 p-3 text-sm leading-relaxed text-slate-800",
                        "rounded-2xl rounded-tr-none",
                      )}
                    >
                      {m.text}
                    </div>
                    <span className="text-[10px] tabular-nums text-slate-400">
                      {m.time}
                    </span>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex justify-start">
                  <div className="flex max-w-[75%] flex-col items-start gap-1">
                    <div
                      className={cn(
                        "border border-purple-100 bg-purple-50 p-3 text-sm leading-relaxed text-purple-900",
                        "rounded-2xl rounded-tl-none",
                      )}
                    >
                      {m.text}
                    </div>
                    <span className="text-[10px] tabular-nums text-purple-400">
                      {m.time}
                    </span>
                  </div>
                </div>
              ),
            )}
          </div>

          <footer className="shrink-0 border-t border-slate-200/60 bg-white/40 p-4 backdrop-blur-sm md:px-5">
            <div
              className={cn(
                "flex items-center gap-2 rounded-2xl border border-white/60 bg-white/90 p-2 shadow-sm backdrop-blur-md",
                "ring-1 ring-slate-200/40",
              )}
            >
              <textarea
                rows={2}
                value={replyText}
                onChange={(e) => onReplyChange(e.target.value)}
                onKeyDown={(e) => {
                  if (isTicketClosed) return;
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    onSendMessage();
                  }
                }}
                placeholder={
                  isTicketClosed
                    ? "این تیکت بسته شده؛ امکان ارسال پیام نیست."
                    : "پاسخ خود را بنویسید..."
                }
                disabled={isTicketClosed}
                className={cn(
                  "max-h-28 min-h-10 w-full resize-none border-0 bg-transparent px-3 py-2 text-sm text-slate-800 outline-none",
                  "placeholder:text-slate-400",
                  "focus-visible:ring-0",
                  isTicketClosed && "cursor-not-allowed opacity-60",
                )}
              />
              <button
                type="button"
                className={cn(
                  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white",
                  "bg-purple-600 shadow-md shadow-purple-500/25",
                  "nm-btn-press transition-[filter,transform] hover:bg-purple-700 hover:brightness-105",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/50 focus-visible:ring-offset-2",
                  isTicketClosed &&
                    "pointer-events-none opacity-40 grayscale-[0.3]",
                )}
                onClick={onSendMessage}
                disabled={isTicketClosed}
                aria-label="ارسال"
              >
                <Send className="size-4" strokeWidth={2} aria-hidden />
                ارسال
              </button>
            </div>
          </footer>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function TicketStatusFilterDropdown({
  buttonId,
  labelId,
  value,
  onChange,
}: {
  buttonId: string;
  labelId: string;
  value: TicketStatusFilterValue;
  onChange: (next: TicketStatusFilterValue) => void;
}) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node))
        setIsDropdownOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsDropdownOpen(false);
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [isDropdownOpen]);

  const selected =
    TICKET_STATUS_FILTER_OPTIONS.find((o) => o.value === value) ??
    TICKET_STATUS_FILTER_OPTIONS[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={buttonId}
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={isDropdownOpen}
        onClick={() => setIsDropdownOpen((v) => !v)}
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-white/20 bg-white/70 px-4 backdrop-blur-md",
          "text-start text-sm font-normal text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
          "outline-none transition-[border-color,background-color,box-shadow] duration-150",
          "hover:border-admin-accent/28 hover:bg-white/85",
          "focus-visible:border-admin-accent/45 focus-visible:ring-2 focus-visible:ring-admin-accent/35 focus-visible:ring-offset-0",
          isDropdownOpen &&
            "border-admin-accent/45 ring-2 ring-admin-accent/35 ring-offset-0",
        )}
      >
        <span className="min-w-0 flex-1 truncate">{selected.label}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-slate-500 transition-transform duration-200 ease-out",
            isDropdownOpen && "rotate-180",
          )}
          strokeWidth={2}
          aria-hidden
        />
      </button>
      {isDropdownOpen ? (
        <div
          role="listbox"
          aria-labelledby={labelId}
          className={cn(
            "absolute start-0 end-0 z-50 max-h-[min(320px,calc(100vh-120px))] overflow-auto",
            "rounded-xl border border-slate-100 bg-white/90 p-1.5 shadow-xl backdrop-blur-lg",
          )}
          style={{ top: "100%", marginTop: 4 }}
        >
          <div className="space-y-1">
            {TICKET_STATUS_FILTER_OPTIONS.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={cn(
                    "w-full cursor-pointer rounded-lg px-3 py-2 text-start text-sm transition-colors duration-150",
                    "outline-none focus-visible:bg-purple-50 focus-visible:text-purple-700",
                    isSelected
                      ? "bg-purple-50 font-semibold text-purple-800"
                      : "text-slate-700 hover:bg-purple-50 hover:text-purple-700",
                  )}
                  onClick={() => {
                    onChange(opt.value);
                    setIsDropdownOpen(false);
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketRow[]>(() =>
    USE_MOCK_TICKETS ? MOCK_TICKETS_DATA : [],
  );
  const [loading, setLoading] = useState(!USE_MOCK_TICKETS);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<TicketStatusFilterValue>("ALL");
  const [selectedTicket, setSelectedTicket] = useState<TicketRow | null>(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    setReplyText("");
  }, [selectedTicket?.id]);

  const handleSendMessage = useCallback(() => {
    if (!selectedTicket) return;
    if (normalizeCode(selectedTicket.status) === "CLOSED") return;
    const trimmed = replyText.trim();
    if (!trimmed) return;

    const newMessage: TicketChatMessage = {
      id: Date.now().toString(),
      sender: "admin",
      text: trimmed,
      time: "لحظاتی پیش",
    };

    const ticketId = selectedTicket.id;

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, messages: [...(t.messages ?? []), newMessage] }
          : t,
      ),
    );

    setSelectedTicket((prev) =>
      prev && prev.id === ticketId
        ? { ...prev, messages: [...(prev.messages ?? []), newMessage] }
        : prev,
    );

    setReplyText("");
  }, [replyText, selectedTicket]);

  const handleCloseTicket = useCallback(() => {
    if (!selectedTicket) return;
    if (normalizeCode(selectedTicket.status) === "CLOSED") return;

    const ticketId = selectedTicket.id;
    const autoMessage: TicketChatMessage = {
      id: Date.now().toString(),
      sender: "admin",
      text: "❌ این تیکت توسط پشتیبان بسته شد.",
      time: "لحظاتی پیش",
    };

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: "CLOSED",
              messages: [...(t.messages ?? []), autoMessage],
            }
          : t,
      ),
    );

    setSelectedTicket((prev) =>
      prev && prev.id === ticketId
        ? {
            ...prev,
            status: "CLOSED",
            messages: [...(prev.messages ?? []), autoMessage],
          }
        : prev,
    );
  }, [selectedTicket]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { ok, envelope } = await tamimJson<TicketRow[]>("/tickets");
      if (ok && envelope?.status === "success" && Array.isArray(envelope.data)) {
        setTickets(envelope.data);
      } else {
        setTickets([]);
        setError(envelope?.message ?? "بارگذاری تیکت‌ها ناموفق بود.");
      }
    } catch {
      setTickets([]);
      setError("اتصال به سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    /** موقت: در حالت Mock لیست از سرور بارگذاری نمی‌شود */
    if (USE_MOCK_TICKETS) return;
    void loadTickets();
  }, [loadTickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const subset = tickets.filter((ticket) => {
      if (statusFilter !== "ALL") {
        const ticketStatus = normalizeCode(ticket.status);
        if (ticketStatus !== statusFilter) return false;
      }

      if (q.length === 0) return true;

      const subject = String(ticket.subject ?? "").toLowerCase();
      const idRaw = String(ticket.id ?? "").toLowerCase();
      const ticketNo = String(ticket.ticketNumber ?? "").toLowerCase();
      const displayRef = formatTicketDisplayRef(ticket).toLowerCase();
      return (
        subject.includes(q) ||
        idRaw.includes(q) ||
        ticketNo.includes(q) ||
        displayRef.includes(q)
      );
    });

    return [...subset].sort(
      (a, b) => getTicketSortTime(b) - getTicketSortTime(a),
    );
  }, [tickets, searchQuery, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "ALL";

  const isEmpty = !loading && !error && tickets.length === 0;
  const noSearchMatches =
    !loading &&
    !error &&
    tickets.length > 0 &&
    filteredTickets.length === 0;

  return (
    <>
      <motion.div
        dir="rtl"
        className="mx-auto max-w-5xl space-y-6 pb-12 md:space-y-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
      <header
        className={cn(
          "rounded-3xl border border-slate-200/90 bg-white/80 px-4 py-5 shadow-sm backdrop-blur-md md:px-6 md:py-6",
        )}
      >
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-800 md:text-2xl">
            تیکت‌های پشتیبانی
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            فهرست زنده از سرور؛ وضعیت و اولویت هر تیکت در یک نگاه.
          </p>
          {USE_MOCK_TICKETS ? (
            <p className="text-xs font-medium text-amber-800/90">
              حالت آزمایشی: دادهٔ Mock فعال است — برای اتصال به API،{" "}
              <code className="rounded bg-amber-100/80 px-1 py-0.5 font-mono text-[11px]">
                USE_MOCK_TICKETS
              </code>{" "}
              را در همین فایل برابر false قرار دهید.
            </p>
          ) : null}
        </div>
      </header>

      <section
        className="relative z-30 nm-card overflow-visible rounded-3xl"
        aria-label="فیلتر و جستجوی تیکت‌ها"
      >
        <div className="overflow-visible border-b border-slate-200/70 bg-white/70 px-4 py-5 backdrop-blur-md md:px-6">
          <p className="mb-4 text-xs font-medium text-slate-500">
            فیلتر و جستجو
          </p>
          <div className="grid min-w-0 grid-cols-1 items-end gap-4 sm:grid-cols-2 sm:gap-5 lg:max-w-3xl">
            <div className="min-w-0">
              <label htmlFor="tickets-search" className={labelClass}>
                جستجو
              </label>
              <div className="relative">
                <input
                  id="tickets-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو بر اساس موضوع یا شناسه تیکت..."
                  autoComplete="off"
                  className={cn(glassToolbarControlClass, "ps-11")}
                />
                <Search
                  className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={2}
                  aria-hidden
                />
              </div>
            </div>
            <div className="min-w-0">
              <label id="tickets-status-filter-label" className={labelClass}>
                وضعیت تیکت
              </label>
              <TicketStatusFilterDropdown
                buttonId="tickets-status-filter"
                labelId="tickets-status-filter-label"
                value={statusFilter}
                onChange={setStatusFilter}
              />
            </div>
          </div>
        </div>
      </section>

      <section
        className="relative z-10 nm-card overflow-hidden rounded-3xl"
        aria-label="جدول تیکت‌ها"
      >
        {error ? (
          <p
            role="alert"
            className="border-b border-red-200/70 bg-red-50/90 px-4 py-3 text-sm leading-relaxed text-red-800 md:px-6"
          >
            {error}
          </p>
        ) : null}

        <div className="border-b border-slate-200/70 bg-white px-4 py-3 text-xs text-slate-500 md:px-6">
          {loading ? (
            <span className="text-slate-400">در حال بارگذاری از سرور…</span>
          ) : error ? (
            <span className="text-slate-400">فهرست بارگذاری نشد</span>
          ) : (
            <>
              {hasActiveFilters ? (
                <>
                  نمایش{" "}
                  <span className="font-medium tabular-nums text-slate-700">
                    {filteredTickets.length.toLocaleString("fa-IR")}
                  </span>{" "}
                  از{" "}
                  <span className="tabular-nums">
                    {tickets.length.toLocaleString("fa-IR")}
                  </span>{" "}
                  تیکت
                  <span className="text-admin-accent"> — فیلتر فعال</span>
                </>
              ) : (
                <>
                  <span className="font-medium tabular-nums text-slate-700">
                    {filteredTickets.length.toLocaleString("fa-IR")}
                  </span>{" "}
                  تیکت
                </>
              )}
            </>
          )}
        </div>

        <div className="overflow-x-auto bg-white">
          <table className="w-full min-w-[920px] border-collapse text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/90">
                <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                  شناسه
                </th>
                <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                  موضوع
                </th>
                <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                  کاربر
                </th>
                <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                  اولویت
                </th>
                <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                  آخرین بروزرسانی
                </th>
                <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                  وضعیت
                </th>
                <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                  عملیات
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="bg-white px-4 py-16 text-center md:px-6"
                  >
                    <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
                      <Loader2
                        className="size-9 animate-spin text-admin-accent"
                        strokeWidth={2}
                        aria-hidden
                      />
                      <p className="text-sm font-medium text-slate-600">
                        در حال دریافت فهرست تیکت‌ها…
                      </p>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={7}
                    className="bg-white px-4 py-12 text-center md:px-6"
                  >
                    <p className="text-sm text-slate-500">
                      با وجود خطا، محتوای جدول نمایش داده نشد. متن بالای این بخش را
                      ببینید.
                    </p>
                  </td>
                </tr>
              ) : isEmpty ? (
                <tr>
                  <td colSpan={7} className="bg-admin-bg px-4 py-12 md:px-6">
                    <div
                      className={cn(
                        "mx-auto max-w-md rounded-2xl border border-slate-200/90 bg-white px-8 py-10 text-center",
                        "shadow-[0_1px_3px_rgba(15,23,42,0.06)]",
                      )}
                    >
                      <Headphones
                        className="mx-auto size-11 text-slate-300"
                        strokeWidth={1.25}
                        aria-hidden
                      />
                      <p className="mt-4 text-sm font-semibold text-slate-800">
                        هیچ تیکت پشتیبانی یافت نشد.
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-500">
                        با ثبت تیکت جدید در سیستم، موارد اینجا نمایش داده می‌شوند.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : noSearchMatches ? (
                <tr>
                  <td
                    colSpan={7}
                    className="bg-white px-4 py-14 text-center md:px-6"
                  >
                    <p className="text-sm font-medium text-slate-700">
                      هیچ تیکتی با این مشخصات یافت نشد.
                    </p>
                    <p className="mt-1.5 text-xs text-slate-500">
                      فیلتر وضعیت یا عبارت جستجو را تغییر دهید و دوباره امتحان کنید.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredTickets.map((row) => {
                  const refDisplay = formatTicketDisplayRef(row);
                  const lastIso = getTicketLastActivityIso(row);
                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "border-b border-slate-100 bg-white transition-colors",
                        "hover:bg-slate-50/80",
                      )}
                    >
                      <td className="bg-white px-4 py-3.5 md:px-6">
                        <span
                          className="font-mono text-xs tabular-nums text-slate-500"
                          dir="ltr"
                          title={row.ticketNumber ?? row.id}
                        >
                          #{refDisplay}
                        </span>
                      </td>
                      <td className="max-w-[14rem] bg-white px-4 py-3.5 font-medium text-slate-800 md:max-w-xs md:px-6">
                        <span className="line-clamp-2">{row.subject}</span>
                      </td>
                      <td className="bg-white px-4 py-3.5 text-slate-700 md:px-6">
                        {getTicketUserDisplay(row)}
                      </td>
                      <td className="bg-white px-4 py-3.5 md:px-6">
                        <PriorityBadge priority={String(row.priority)} />
                      </td>
                      <td className="bg-white px-4 py-3.5 tabular-nums text-slate-600 md:px-6">
                        {formatTicketDate(lastIso)}
                      </td>
                      <td className="bg-white px-4 py-3.5 md:px-6">
                        <StatusBadge status={String(row.status)} />
                      </td>
                      <td className="bg-white px-4 py-3.5 md:px-6">
                        <button
                          type="button"
                          onClick={() => setSelectedTicket(row)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold text-slate-700",
                            "border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)]",
                            "nm-btn-press transition-[border-color,background-color,color,box-shadow]",
                            "hover:border-indigo-200 hover:bg-indigo-50/90 hover:text-indigo-800 hover:shadow-[0_2px_8px_rgba(99,102,241,0.12)]",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/35 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
                          )}
                        >
                          <Eye
                            className="size-3.5 shrink-0 opacity-80"
                            strokeWidth={2}
                            aria-hidden
                          />
                          جزئیات
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      </motion.div>

      <AnimatePresence mode="wait">
        {selectedTicket ? (
          <TicketChatDrawer
            key={selectedTicket.id}
            ticket={selectedTicket}
            onClose={() => {
              setSelectedTicket(null);
              setReplyText("");
            }}
            replyText={replyText}
            onReplyChange={setReplyText}
            onSendMessage={handleSendMessage}
            onCloseTicket={handleCloseTicket}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}
