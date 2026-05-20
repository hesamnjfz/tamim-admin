"use client";

import { CreateContractModal } from "@/components/contracts/CreateContractModal";
import { tamimJson } from "@/lib/api-client";
import type { ContractRow, ContractStatus } from "@/types/contracts";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  ChevronDown,
  FileSearch,
  Loader2,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

export type { ContractRow, ContractStatus } from "@/types/contracts";

type StatusFilterValue = "ALL" | ContractStatus;

const STATUS_OPTIONS: { value: StatusFilterValue; label: string }[] = [
  { value: "ALL", label: "همه" },
  { value: "ACTIVE", label: "جاری (ACTIVE)" },
  { value: "SUSPENDED", label: "معلق (SUSPENDED)" },
  { value: "COMPLETED", label: "پایان‌یافته (COMPLETED)" },
];

const fieldClass = cn(
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800",
  "outline-none transition-[box-shadow,border-color]",
  "placeholder:text-slate-400",
  "focus:border-admin-accent/40 focus:ring-2 focus:ring-admin-accent/35",
);

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const selectTriggerClass = cn(
  fieldClass,
  "cursor-pointer appearance-none bg-white pe-10",
);

/** دکمه حذف استاندارد بدون بوردرهای مزاحم و مشکی در تمام ردیف‌ها */
const contractDeleteBtnClass = cn(
  "inline-flex items-center gap-1 rounded-xl text-xs font-medium text-rose-600",
  "nm-btn-press transition-colors",
  "border border-transparent bg-transparent outline-none",
  "focus-visible:ring-2 focus-visible:ring-rose-400/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
  "hover:bg-rose-50 hover:text-rose-700",
);

function formatMoneyTomans(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return "—";
  return `${n.toLocaleString("fa-IR")} تومان`;
}

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

function StatusBadge({ status }: { status: string }) {
  const s = status as ContractStatus;
  const label =
    s === "ACTIVE"
      ? "جاری"
      : s === "SUSPENDED"
        ? "معلق"
        : s === "COMPLETED"
          ? "پایان‌یافته"
          : status;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums",
        s === "ACTIVE" &&
          "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70",
        s === "SUSPENDED" &&
          "bg-amber-50 text-amber-900 ring-1 ring-amber-200/80",
        s === "COMPLETED" &&
          "bg-slate-100 text-slate-700 ring-1 ring-slate-200/90",
        !["ACTIVE", "SUSPENDED", "COMPLETED"].includes(s) &&
          "bg-slate-50 text-slate-600 ring-1 ring-slate-200/70",
      )}
    >
      {label}
    </span>
  );
}

function filterContracts(
  rows: ContractRow[],
  customerQuery: string,
  contractNoQuery: string,
  statusFilter: StatusFilterValue,
): ContractRow[] {
  const cNorm = customerQuery.trim().toLowerCase();
  const nNorm = contractNoQuery.trim().toLowerCase();

  return rows.filter((row) => {
    if (statusFilter !== "ALL" && row.status !== statusFilter) {
      return false;
    }
    const customerName = (row.user?.name ?? "").toLowerCase();
    if (cNorm && !customerName.includes(cNorm)) {
      return false;
    }
    if (nNorm && !row.contractNumber.toLowerCase().includes(nNorm)) {
      return false;
    }
    return true;
  });
}

function ContractsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const action = searchParams.get("action");

  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [customerSearch, setCustomerSearch] = useState("");
  const [contractNumberSearch, setContractNumberSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<ContractRow | null>(null); // استیت برای ذخیره قرارداد در حال ویرایش
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  /** GET `/api/contracts` via `tamimJson` — بار اول با اسپینر؛ بعداً با `silent` بدون قفل UI */
  const loadContracts = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent === true;
    if (!silent) {
      setLoading(true);
    }
    setError(null);
    try {
      const { ok, envelope } = await tamimJson<ContractRow[]>("/contracts");
      if (ok && envelope?.status === "success" && Array.isArray(envelope.data)) {
        setContracts(envelope.data);
      } else {
        setContracts([]);
        setError(envelope?.message ?? "بارگذاری قراردادها ناموفق بود.");
      }
    } catch {
      setContracts([]);
      setError("اتصال به سرور برقرار نشد.");
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  /** عملیات حذف قرارداد */
  const handleDelete = useCallback(
    async (id: string) => {
      if (!window.confirm("آیا از حذف این قرارداد مطمئن هستید؟")) {
        return;
      }
      try {
        const { ok, envelope } = await tamimJson<unknown>(
          `/contracts/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );
        if (ok && envelope?.status === "success") {
          setSuccessMessage("قرارداد با موفقیت حذف شد.");
          await loadContracts({ silent: true });
        } else {
          window.alert(envelope?.message ?? "حذف قرارداد ناموفق بود.");
        }
      } catch {
        window.alert("اتصال به سرور برقرار نشد.");
      }
    },
    [loadContracts],
  );

  useEffect(() => {
    void loadContracts();
  }, [loadContracts]);

  useEffect(() => {
    if (action === "new") {
      setSelectedContract(null);
      setIsModalOpen(true);
    }
  }, [action]);

  const openNewModal = () => {
    setSuccessMessage(null);
    setSelectedContract(null); // در حالت ثبت جدید، مقدار اولیه خالی است
    setIsModalOpen(true);
  };

  const openEditModal = (contract: ContractRow) => {
    setSuccessMessage(null);
    setSelectedContract(contract); // ارسال اطلاعات ردیف به استیت ویرایش
    setIsModalOpen(true);
  };

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedContract(null);
    if (action) {
      router.replace(pathname);
    }
  }, [action, pathname, router]);

  const filteredContracts = useMemo(
    () =>
      filterContracts(
        contracts,
        customerSearch,
        contractNumberSearch,
        statusFilter,
      ),
    [contracts, customerSearch, contractNumberSearch, statusFilter],
  );

  const hasActiveFilters =
    customerSearch.trim() !== "" ||
    contractNumberSearch.trim() !== "" ||
    statusFilter !== "ALL";

  const isEmptyFiltered = filteredContracts.length === 0;

  const emptyTitle =
    contracts.length === 0 && !hasActiveFilters && !loading && !error
      ? "هنوز قراردادی ثبت نشده است."
      : "هیچ قراردادی با این مشخصات یافت نشد.";

  return (
    <motion.div
      dir="rtl"
      className="mx-auto max-w-5xl space-y-6 md:space-y-8"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* پاس دادن اطلاعات قرارداد انتخابی به مودال */}
      <CreateContractModal
        open={isModalOpen}
        onClose={closeModal}
        contractData={selectedContract}
        onRefresh={async () => {
          setSuccessMessage(
            selectedContract
              ? "قرارداد با موفقیت ویرایش شد."
              : "قرارداد با موفقیت ثبت شد.",
          );
          await loadContracts();
        }}
      />

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-800 md:text-2xl">
            📋 مدیریت قراردادها
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            لیست قراردادها از سرور بارگذاری می‌شود؛ عملیات ثبت و تغییرات به صورت یکپارچه انجام می‌گردد.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className={cn(
            "inline-flex shrink-0 items-center justify-center gap-2 self-start",
            "rounded-2xl px-4 py-2.5 text-sm font-semibold text-white",
            "bg-admin-accent shadow-[0_8px_20px_rgba(99,102,241,0.35)]",
            "nm-btn-press transition-[transform,box-shadow] duration-150",
            "hover:bg-indigo-500 active:scale-95",
          )}
        >
          ➕ ثبت قرارداد جدید
        </button>
      </header>

      {successMessage ? (
        <p
          role="status"
          className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </p>
      ) : null}

      <div className="nm-card overflow-hidden rounded-3xl">
        <div className="border-b border-slate-200/70 bg-white px-4 py-5 md:px-6">
          <p className="mb-4 text-xs font-medium text-slate-500">
            فیلتر و جستجو
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            <div className="min-w-0">
              <label htmlFor="filter-customer" className={labelClass}>
                نام مشتری
              </label>
              <div className="relative">
                <input
                  id="filter-customer"
                  type="search"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="جستجو بر اساس نام..."
                  autoComplete="off"
                  disabled={loading}
                  className={cn(fieldClass, "ps-11")}
                />
                <Search
                  className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={2}
                  aria-hidden
                />
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="filter-contract-no" className={labelClass}>
                شماره قرارداد
              </label>
              <div className="relative">
                <input
                  id="filter-contract-no"
                  type="search"
                  value={contractNumberSearch}
                  onChange={(e) => setContractNumberSearch(e.target.value)}
                  placeholder="مثلاً CNT-1404..."
                  autoComplete="off"
                  dir="ltr"
                  disabled={loading}
                  className={cn(fieldClass, "ps-11 tabular-nums")}
                />
                <Search
                  className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={2}
                  aria-hidden
                />
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="filter-status" className={labelClass}>
                وضعیت قرارداد
              </label>
              <div className="relative">
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as StatusFilterValue)
                  }
                  disabled={loading}
                  className={selectTriggerClass}
                >
                  {STATUS_OPTIONS.map((opt) => (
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
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="border-b border-red-200/70 bg-red-50/90 px-4 py-3 text-sm text-red-800 md:px-6"
          >
            {error}
          </p>
        ) : null}

        <div className="border-b border-slate-200/70 px-4 py-3 text-xs text-slate-500 md:px-6">
          نمایش{" "}
          <span className="font-medium text-slate-700 tabular-nums">
            {filteredContracts.length.toLocaleString("fa-IR")}
          </span>{" "}
          از{" "}
          <span className="tabular-nums">
            {contracts.length.toLocaleString("fa-IR")}
          </span>{" "}
          قرارداد
          {hasActiveFilters ? (
            <span className="text-admin-accent"> — فیلتر فعال</span>
          ) : null}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2
              className="size-6 animate-spin text-admin-accent"
              aria-hidden
            />
            <span className="text-sm">در حال بارگذاری قراردادها...</span>
          </div>
        ) : isEmptyFiltered ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-4">
              <FileSearch
                className="mx-auto size-10 text-slate-400"
                strokeWidth={1.25}
                aria-hidden
              />
            </div>
            <p className="max-w-sm text-sm font-medium text-slate-700">
              {emptyTitle}
            </p>
            {contracts.length > 0 && hasActiveFilters ? (
              <p className="max-w-xs text-xs leading-relaxed text-slate-500">
                عبارت جستجو یا وضعیت را تغییر دهید تا نتایج دیگری ببینید.
              </p>
            ) : null}
          </div>
        ) : (
          <>
            {/* جدول نسخه دسکتاپ */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-100/95">
                    <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                      شماره قرارداد
                    </th>
                    <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                      عنوان
                    </th>
                    <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6 tabular-nums">
                      مبلغ
                    </th>
                    <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                      وضعیت
                    </th>
                    <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                      تاریخ شروع
                    </th>
                    <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6">
                      مشتری
                    </th>
                    <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-6 text-left">
                      عملیات
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContracts.map((row, index) => (
                    <motion.tr
                      key={row.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.03 }}
                      className={cn(
                        "border-b border-slate-100/90 transition-colors duration-200 ease-out",
                        "hover:bg-slate-50/95",
                      )}
                    >
                      <td className="px-4 py-3.5 font-medium tabular-nums text-slate-600 md:px-6">
                        {row.contractNumber}
                      </td>
                      <td className="max-w-[14rem] px-4 py-3.5 font-medium text-slate-800 md:max-w-xs md:px-6">
                        <span className="line-clamp-2">{row.title}</span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700 md:px-6">
                        {formatMoneyTomans(row.amount)}
                      </td>
                      <td className="px-4 py-3.5 md:px-6">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 md:px-6">
                        {formatDateShort(row.startDate)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 md:px-6">
                        {row.user?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 md:px-6">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium",
                              "text-admin-accent nm-btn-press transition-colors",
                              "border border-transparent bg-transparent outline-none",
                              "hover:bg-indigo-50 hover:text-indigo-700",
                            )}
                          >
                            <Pencil className="size-3.5" aria-hidden />
                            ویرایش
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(row.id)}
                            className={cn(contractDeleteBtnClass, "px-2.5 py-1.5")}
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                            حذف
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* کارت‌های نسخه موبایل */}
            <ul className="divide-y divide-slate-100/90 md:hidden">
              {filteredContracts.map((row, index) => (
                <motion.li
                  key={row.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.04 }}
                  className={cn(
                    "px-4 py-4 transition-colors duration-200 ease-out",
                    "hover:bg-slate-50/95 active:bg-slate-50",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {row.title}
                      </p>
                      <p className="text-xs tabular-nums text-slate-500">
                        {row.contractNumber}
                      </p>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="mt-2 text-sm font-semibold tabular-nums text-admin-accent">
                    {formatMoneyTomans(row.amount)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    مشتری:{" "}
                    <span className="font-medium">
                      {row.user?.name ?? "—"}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    شروع: {formatDateShort(row.startDate)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(row)}
                      className={cn(
                        "inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-medium sm:flex-none",
                        "border border-slate-200/80 bg-white text-admin-accent nm-btn-press",
                        "hover:bg-indigo-50 hover:border-indigo-100",
                      )}
                    >
                      <Pencil className="size-3.5" aria-hidden />
                      ویرایش
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(row.id)}
                      className={cn(
                        contractDeleteBtnClass,
                        "flex-1 justify-center px-3 py-2 sm:flex-none",
                      )}
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      حذف
                    </button>
                  </div>
                </motion.li>
              ))}
            </ul>
          </>
        )}
      </div>
    </motion.div>
  );
}

export default function ContractsPage() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="mx-auto max-w-5xl py-12 text-center text-sm text-slate-500"
        >
          در حال بارگذاری…
        </div>
      }
    >
      <ContractsPageContent />
    </Suspense>
  );
}