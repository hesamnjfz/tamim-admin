"use client";

import { tamimJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ChevronDown, Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type MessageTarget = "ALL" | "ADMINS" | "USERS";
type SendType = "SMS" | "NOTIFICATION" | "BOTH";

type MessageFormData = {
  title: string;
  content: string;
  target: MessageTarget;
  type: SendType;
};

const INITIAL_MESSAGE_DATA: MessageFormData = {
  title: "",
  content: "",
  target: "ALL",
  type: "NOTIFICATION",
};

const TARGET_OPTIONS = [
  { value: "ALL" as const, label: "همه کاربران" },
  { value: "ADMINS" as const, label: "فقط ادمین‌ها" },
  { value: "USERS" as const, label: "فقط کاربران عادی" },
];

const TYPE_OPTIONS = [
  { value: "SMS" as const, label: "پیامک (SMS)" },
  { value: "NOTIFICATION" as const, label: "نوتیفیکیشن درون‌برنامه‌ای" },
  { value: "BOTH" as const, label: "هر دو مورد" },
];

const fieldClass = cn(
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800",
  "outline-none transition-[box-shadow,border-color]",
  "placeholder:text-slate-400",
  "focus:border-admin-accent/40 focus:ring-2 focus:ring-admin-accent/35",
);

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const dropdownTriggerClass = cn(
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800",
  "flex items-center justify-between",
  "outline-none transition-[box-shadow,border-color]",
  "focus:border-admin-accent/40 focus:ring-2 focus:ring-admin-accent/35",
);

function getTargetLabel(target: MessageTarget): string {
  return TARGET_OPTIONS.find((o) => o.value === target)?.label ?? "همه کاربران";
}

function getTypeLabel(type: SendType): string {
  return (
    TYPE_OPTIONS.find((o) => o.value === type)?.label ??
    "نوتیفیکیشن درون‌برنامه‌ای"
  );
}

export default function BroadcastPage() {
  const [messageData, setMessageData] =
    useState<MessageFormData>(INITIAL_MESSAGE_DATA);
  const [isTargetOpen, setIsTargetOpen] = useState(false);
  const [isTypeOpen, setIsTypeOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const targetDropdownRef = useRef<HTMLDivElement>(null);
  const typeDropdownRef = useRef<HTMLDivElement>(null);

  const updateField = <K extends keyof MessageFormData>(
    key: K,
    value: MessageFormData[K],
  ) => {
    setMessageData((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    if (!isTargetOpen && !isTypeOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        isTargetOpen &&
        targetDropdownRef.current &&
        !targetDropdownRef.current.contains(target)
      ) {
        setIsTargetOpen(false);
      }
      if (
        isTypeOpen &&
        typeDropdownRef.current &&
        !typeDropdownRef.current.contains(target)
      ) {
        setIsTypeOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [isTargetOpen, isTypeOpen]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const payload = {
      title: messageData.title.trim(),
      content: messageData.content.trim(),
      target: messageData.target,
      type: messageData.type,
    };

    if (!payload.title) {
      setSubmitError("عنوان پیام الزامی است");
      return;
    }
    if (!payload.content) {
      setSubmitError("متن پیام الزامی است");
      return;
    }

    setLoading(true);
    try {
      const { ok, envelope } = await tamimJson<{
        groupMessage: { id: string };
        recipients: unknown[];
      }>("/messages/send-group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (ok && envelope?.status === "success") {
        const count = Array.isArray(envelope.data?.recipients)
          ? envelope.data.recipients.length
          : 0;
        const base =
          envelope.message || "پیام گروهی با موفقیت ثبت و آرشیو شد.";
        setSuccessMessage(
          count > 0 ? `${base} (${count} گیرنده)` : base,
        );
        setMessageData((prev) => ({
          ...prev,
          title: "",
          content: "",
        }));
        return;
      }

      const msg = envelope?.message ?? "ارسال پیام گروهی ناموفق بود";
      setSubmitError(msg);
      console.error("Group message send failed:", envelope);
    } catch (err) {
      console.error(err);
      setSubmitError("اتصال به سرور برقرار نشد. بک‌اند را بررسی کنید.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      dir="rtl"
      className="mx-auto max-w-3xl space-y-6 md:space-y-8"
    >
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-slate-800 md:text-2xl">
          ارسال پیام گروهی
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          پیام یا اطلاعیه خود را برای گروه‌های مختلف کاربران ارسال کنید.
        </p>
      </header>

      {successMessage ? (
        <p
          role="status"
          className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </p>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="nm-card space-y-6 rounded-3xl p-6 md:p-8"
      >
        <motion.div>
          <label htmlFor="message-title" className={labelClass}>
            عنوان پیام
          </label>
          <input
            id="message-title"
            type="text"
            value={messageData.title}
            onChange={(e) => updateField("title", e.target.value)}
            className={fieldClass}
            placeholder="موضوع پیام را بنویسید..."
          />
        </motion.div>

        <motion.div>
          <label htmlFor="message-content" className={labelClass}>
            متن پیام
          </label>
          <textarea
            id="message-content"
            rows={6}
            value={messageData.content}
            onChange={(e) => updateField("content", e.target.value)}
            className={cn(fieldClass, "resize-none")}
            placeholder="متن پیام خود را اینجا بنویسید..."
          />
        </motion.div>

        <motion.div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          <motion.div>
            <label id="message-target-label" className={labelClass}>
              گروه هدف
            </label>
            <motion.div className="relative" ref={targetDropdownRef}>
              <button
                type="button"
                id="message-target"
                aria-haspopup="listbox"
                aria-expanded={isTargetOpen}
                aria-labelledby="message-target-label message-target"
                onClick={() => {
                  setIsTypeOpen(false);
                  setIsTargetOpen((open) => !open);
                }}
                className={dropdownTriggerClass}
              >
                <span>{getTargetLabel(messageData.target)}</span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-slate-500 transition-transform duration-200",
                    isTargetOpen && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
              {isTargetOpen ? (
                <motion.div
                  role="listbox"
                  aria-labelledby="message-target-label"
                  className="absolute start-0 end-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                >
                  {TARGET_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={messageData.target === opt.value}
                      onClick={() => {
                        updateField("target", opt.value);
                        setIsTargetOpen(false);
                      }}
                      className={cn(
                        "w-full px-4 py-2.5 text-start text-sm text-slate-800 transition-colors",
                        "hover:bg-slate-50",
                        messageData.target === opt.value &&
                          "bg-slate-50 font-medium",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </motion.div>
          </motion.div>

          <motion.div>
            <label id="message-type-label" className={labelClass}>
              روش ارسال
            </label>
            <motion.div className="relative" ref={typeDropdownRef}>
              <button
                type="button"
                id="message-type"
                aria-haspopup="listbox"
                aria-expanded={isTypeOpen}
                aria-labelledby="message-type-label message-type"
                onClick={() => {
                  setIsTargetOpen(false);
                  setIsTypeOpen((open) => !open);
                }}
                className={dropdownTriggerClass}
              >
                <span>{getTypeLabel(messageData.type)}</span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-slate-500 transition-transform duration-200",
                    isTypeOpen && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
              {isTypeOpen ? (
                <motion.div
                  role="listbox"
                  aria-labelledby="message-type-label"
                  className="absolute start-0 end-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                >
                  {TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={messageData.type === opt.value}
                      onClick={() => {
                        updateField("type", opt.value);
                        setIsTypeOpen(false);
                      }}
                      className={cn(
                        "w-full px-4 py-2.5 text-start text-sm text-slate-800 transition-colors",
                        "hover:bg-slate-50",
                        messageData.type === opt.value &&
                          "bg-slate-50 font-medium",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </motion.div>
          </motion.div>
        </motion.div>

        {submitError ? (
          <p
            role="alert"
            className="rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-2.5 text-sm text-red-800"
          >
            {submitError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2",
            "rounded-2xl py-4 text-sm font-semibold text-white",
            "bg-admin-accent nm-btn-press",
            "shadow-[0_8px_20px_rgba(99,102,241,0.35)]",
            "transition-[transform,box-shadow,background-color] duration-150",
            "hover:bg-indigo-500 active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-accent/40 focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              در حال ارسال...
            </>
          ) : (
            <>
              <Send className="size-4" aria-hidden />
              🚀 ارسال پیام گروهی
            </>
          )}
        </button>
      </form>
    </motion.div>
  );
}
