"use client";

import type { ContractRow } from "@/types/contracts";
import { tamimJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Loader2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import DateObject from "react-date-object";
import DatePicker from "react-multi-date-picker";
import persian from "react-multi-date-picker/calendars/persian";
import persian_fa from "react-multi-date-picker/locales/persian_fa";

export type UserOption = {
  id: string;
  name: string;
  mobile: string;
};

type ContractFormStatus = "ACTIVE" | "SUSPENDED" | "COMPLETED";

const CONTRACT_STATUS_OPTIONS: { value: ContractFormStatus; label: string }[] =
  [
    { value: "ACTIVE", label: "جاری (ACTIVE)" },
    { value: "SUSPENDED", label: "معلق (SUSPENDED)" },
    { value: "COMPLETED", label: "پایان‌یافته (COMPLETED)" },
  ];

type ContractFormData = {
  contractNumber: string;
  title: string;
  description: string;
  amount: string;
  userId: string;
  startDate: string;
  endDate: string;
  status: ContractFormStatus;
};

const INITIAL_FORM: ContractFormData = {
  contractNumber: "",
  title: "",
  description: "",
  amount: "",
  userId: "",
  startDate: "",
  endDate: "",
  status: "ACTIVE",
};

const fieldClass = cn(
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800",
  "outline-none transition-[box-shadow,border-color]",
  "placeholder:text-slate-400",
  "focus:border-admin-accent/40 focus:ring-2 focus:ring-admin-accent/35",
);

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const selectClass = cn(
  fieldClass,
  "cursor-pointer appearance-none bg-white pe-10",
);

function normalizeContractStatus(raw: string | undefined): ContractFormStatus {
  if (raw === "ACTIVE" || raw === "SUSPENDED" || raw === "COMPLETED") {
    return raw;
  }
  return "ACTIVE";
}

function isoToPersianDate(iso: string): DateObject | undefined {
  if (!iso.trim()) return undefined;
  try {
    return new DateObject({ date: iso, format: "YYYY-MM-DD" }).convert(
      persian,
      persian_fa,
    );
  } catch {
    return undefined;
  }
}

function pickerValueToIso(value: DateObject | DateObject[] | null): string {
  if (!value || Array.isArray(value)) return "";
  const d = value.toDate();
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** تاریخ ISO یا YYYY-MM-DD را برای فیلد فرم به yyyy-mm-dd تبدیل می‌کند */
function isoToFormDate(iso: string): string {
  if (!iso?.trim()) return "";
  const s = iso.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const slice = s.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(slice)) return slice;
  try {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return "";
  }
}

function contractRowToForm(row: ContractRow): ContractFormData {
  const uid = row.userId?.trim() || row.user?.id?.trim() || "";
  const amt =
    typeof row.amount === "number"
      ? String(row.amount)
      : String(row.amount ?? "").trim();
  return {
    contractNumber: row.contractNumber.trim(),
    title: row.title.trim(),
    description: row.description?.trim() ?? "",
    amount: amt,
    userId: uid,
    startDate: isoToFormDate(row.startDate),
    endDate: row.endDate ? isoToFormDate(row.endDate) : "",
    status: normalizeContractStatus(row.status),
  };
}

export type CreateContractModalProps = {
  open: boolean;
  onClose: () => void;
  /** در صورت مقداردهی، فرم برای ویرایش همان قرارداد باز می‌شود */
  contractData?: ContractRow | null;
  /** پس از ثبت موفق — معمولاً دوباره واکشی لیست قراردادها از `/api/contracts` */
  onRefresh?: () => void | Promise<void>;
};

export function CreateContractModal({
  open,
  onClose,
  contractData,
  onRefresh,
}: CreateContractModalProps) {
  const [form, setForm] = useState<ContractFormData>(INITIAL_FORM);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const { ok, envelope } = await tamimJson<UserOption[]>("/users");
      if (ok && envelope?.status === "success" && Array.isArray(envelope.data)) {
        setUsers(envelope.data);
      } else {
        setUsers([]);
      }
    } catch {
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadUsers();
  }, [open, loadUsers]);

  useEffect(() => {
    if (!open) return;
    if (contractData?.id) {
      setForm(contractRowToForm(contractData));
    } else {
      setForm(INITIAL_FORM);
    }
    setSubmitError(null);
  }, [open, contractData]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const updateField = <K extends keyof ContractFormData>(
    key: K,
    value: ContractFormData[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const resetAndClose = useCallback(() => {
    setForm(INITIAL_FORM);
    setSubmitError(null);
    onClose();
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);

    const editingId = contractData?.id;

    const title = form.title.trim();
    const contractNumber = form.contractNumber.trim();
    const amount = Number(form.amount);

    if (!contractNumber) {
      setSubmitError("شماره قرارداد الزامی است.");
      return;
    }
    if (!title || title.length < 3) {
      setSubmitError("عنوان قرارداد باید حداقل ۳ کاراکتر باشد.");
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      setSubmitError("مبلغ قرارداد معتبر نیست.");
      return;
    }
    if (!form.userId.trim()) {
      setSubmitError("انتخاب مشتری (کاربر) الزامی است.");
      return;
    }
    const startDate = form.startDate.trim();
    if (!startDate) {
      setSubmitError("تاریخ شروع الزامی است.");
      return;
    }

    const status = normalizeContractStatus(form.status);

    const payload: Record<string, unknown> = {
      contractNumber,
      title,
      amount,
      userId: form.userId.trim(),
      startDate,
      status,
    };
    const desc = form.description.trim();
    if (desc) payload.description = desc;
    const end = form.endDate.trim();
    if (end) payload.endDate = end;

    setLoadingSubmit(true);
    try {
      const path = editingId
        ? `/contracts/${encodeURIComponent(editingId)}`
        : "/contracts";
      const method = editingId ? "PATCH" : "POST";

      const { ok, envelope } = await tamimJson<{ id: string }>(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (ok && envelope?.status === "success") {
        setForm(INITIAL_FORM);
        setSubmitError(null);
        onClose();
        await onRefresh?.();
        return;
      }

      const msg =
        envelope?.message ??
        (editingId ? "به‌روزرسانی قرارداد ناموفق بود." : "ثبت قرارداد ناموفق بود.");
      setSubmitError(msg);
    } catch {
      setSubmitError("اتصال به سرور برقرار نشد. بک‌اند را بررسی کنید.");
    } finally {
      setLoadingSubmit(false);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            type="button"
            aria-label="بستن پنجره"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-slate-900/40 backdrop-blur-[2px]"
            onClick={resetAndClose}
          />
          <motion.div className="fixed inset-0 z-[210] flex items-end justify-center p-4 sm:items-center sm:p-6">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="contract-create-title"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "flex max-h-[min(92dvh,44rem)] w-full max-w-2xl flex-col overflow-hidden",
                "rounded-3xl nm-card shadow-[0_24px_48px_rgba(21,34,56,0.18)]",
              )}
              dir="rtl"
              onClick={(ev) => ev.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200/60 px-5 py-4 md:px-6">
                <div>
                  <h2
                    id="contract-create-title"
                    className="text-lg font-semibold text-slate-800"
                  >
                    {contractData?.id ? "ویرایش قرارداد" : "ثبت قرارداد جدید"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 md:text-sm">
                    {contractData?.id
                      ? "تغییرات با PATCH ذخیره می‌شود"
                      : "اطلاعات با API واقعی ذخیره می‌شود"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className={cn(
                    "rounded-xl p-2 text-slate-500 nm-btn-press",
                    "hover:bg-slate-100/80 hover:text-slate-800",
                  )}
                  aria-label="بستن"
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>

              <form
                onSubmit={(ev) => void handleSubmit(ev)}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-6 md:py-6">
                  <div className="grid grid-cols-1 gap-4 md:gap-5">
                    <div>
                      <label htmlFor="cc-contract-no" className={labelClass}>
                        شماره قرارداد
                        <span className="text-rose-500"> *</span>
                      </label>
                      <input
                        id="cc-contract-no"
                        type="text"
                        required
                        value={form.contractNumber}
                        onChange={(e) =>
                          updateField("contractNumber", e.target.value)
                        }
                        className={fieldClass}
                        placeholder="CNT-1404-001"
                      />
                    </div>

                    <div>
                      <label htmlFor="cc-title" className={labelClass}>
                        عنوان قرارداد
                        <span className="text-rose-500"> *</span>
                      </label>
                      <input
                        id="cc-title"
                        type="text"
                        required
                        minLength={3}
                        value={form.title}
                        onChange={(e) => updateField("title", e.target.value)}
                        className={fieldClass}
                        placeholder="حداقل ۳ کاراکتر"
                      />
                    </div>

                    <div>
                      <label htmlFor="cc-desc" className={labelClass}>
                        توضیحات
                      </label>
                      <textarea
                        id="cc-desc"
                        rows={3}
                        value={form.description}
                        onChange={(e) =>
                          updateField("description", e.target.value)
                        }
                        className={cn(fieldClass, "resize-y min-h-[5rem]")}
                        placeholder="اختیاری"
                      />
                    </div>

                    <div>
                      <label htmlFor="cc-status" className={labelClass}>
                        وضعیت قرارداد
                      </label>
                      <div className="relative">
                        <select
                          id="cc-status"
                          value={form.status}
                          onChange={(e) =>
                            updateField(
                              "status",
                              e.target.value as ContractFormStatus,
                            )
                          }
                          disabled={loadingSubmit}
                          className={cn(
                            selectClass,
                            loadingSubmit && "opacity-60",
                          )}
                        >
                          {CONTRACT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 end-4 size-4 -translate-y-1/2 text-slate-500"
                          aria-hidden
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cc-user" className={labelClass}>
                        مشتری (کاربر)
                        <span className="text-rose-500"> *</span>
                      </label>
                      <div className="relative">
                        <select
                          id="cc-user"
                          required
                          value={form.userId}
                          onChange={(e) =>
                            updateField("userId", e.target.value)
                          }
                          disabled={loadingUsers}
                          className={cn(
                            selectClass,
                            loadingUsers && "opacity-60",
                          )}
                        >
                          <option value="">
                            {loadingUsers
                              ? "در حال بارگذاری کاربران…"
                              : "انتخاب کاربر"}
                          </option>
                          {users.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} — {u.mobile}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 end-4 size-4 -translate-y-1/2 text-slate-500"
                          aria-hidden
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cc-amount" className={labelClass}>
                        مبلغ (ریال)
                        <span className="text-rose-500"> *</span>
                      </label>
                      <input
                        id="cc-amount"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        required
                        value={form.amount}
                        onChange={(e) => updateField("amount", e.target.value)}
                        className={cn(fieldClass, "tabular-nums")}
                        placeholder="۰"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                      <div>
                        <label htmlFor="cc-start" className={labelClass}>
                          تاریخ شروع
                          <span className="text-rose-500"> *</span>
                        </label>
                        <DatePicker
                          id="cc-start"
                          calendar={persian}
                          locale={persian_fa}
                          format="YYYY/MM/DD"
                          placeholder="انتخاب تاریخ"
                          containerClassName="w-full"
                          className="w-full"
                          inputClass={fieldClass}
                          value={isoToPersianDate(form.startDate)}
                          onChange={(value) =>
                            updateField(
                              "startDate",
                              pickerValueToIso(
                                value as DateObject | DateObject[] | null,
                              ),
                            )
                          }
                        />
                      </div>
                      <div>
                        <label htmlFor="cc-end" className={labelClass}>
                          تاریخ پایان
                        </label>
                        <DatePicker
                          id="cc-end"
                          calendar={persian}
                          locale={persian_fa}
                          format="YYYY/MM/DD"
                          placeholder="اختیاری"
                          containerClassName="w-full"
                          className="w-full"
                          inputClass={fieldClass}
                          value={isoToPersianDate(form.endDate)}
                          onChange={(value) =>
                            updateField(
                              "endDate",
                              pickerValueToIso(
                                value as DateObject | DateObject[] | null,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {submitError ? (
                  <p
                    role="alert"
                    className="mx-5 mb-0 rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-2.5 text-sm text-red-800 md:mx-6"
                  >
                    {submitError}
                  </p>
                ) : null}

                <div className="flex flex-col-reverse gap-2 border-t border-slate-200/60 px-5 py-4 sm:flex-row sm:justify-end md:px-6">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    disabled={loadingSubmit}
                    className={cn(
                      "rounded-2xl px-5 py-2.5 text-sm font-medium text-slate-600",
                      "nm-card nm-btn-press hover:text-slate-800",
                      "disabled:cursor-not-allowed disabled:opacity-50",
                    )}
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    disabled={loadingSubmit || loadingUsers}
                    className={cn(
                      "inline-flex items-center justify-center gap-2",
                      "rounded-2xl px-5 py-2.5 text-sm font-semibold text-white",
                      "bg-admin-accent nm-btn-press",
                      "shadow-[0_6px_16px_rgba(99,102,241,0.35)]",
                      "hover:bg-indigo-500 active:scale-95",
                      "disabled:cursor-not-allowed disabled:opacity-60",
                    )}
                  >
                    {loadingSubmit ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                        {contractData?.id ? "در حال ذخیره…" : "در حال ثبت…"}
                      </>
                    ) : contractData?.id ? (
                      "ذخیره تغییرات"
                    ) : (
                      "ثبت قرارداد"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
