"use client";

import { tamimJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  FilterX,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type UserRole = "USER" | "ADMIN";

type RoleFilterValue = "ALL" | UserRole;

type User = {
  id: string;
  name: string;
  mobile: string;
  role: UserRole;
  joinedAt: string;
};

type UserFormData = {
  name: string;
  mobile: string;
  role: UserRole;
};

const INITIAL_USER_FORM_DATA: UserFormData = {
  name: "",
  mobile: "",
  role: "USER",
};

const ROLE_OPTIONS = [
  { value: "USER" as const, label: "کاربر عادی" },
  { value: "ADMIN" as const, label: "ادمین" },
];

const FILTER_ROLE_OPTIONS: { value: RoleFilterValue; label: string }[] = [
  { value: "ALL", label: "همه نقش‌ها" },
  { value: "USER", label: "کاربر عادی" },
  { value: "ADMIN", label: "ادمین" },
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

const roleTriggerClass = cn(
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800",
  "flex items-center justify-between",
  "outline-none transition-[box-shadow,border-color]",
  "focus:border-admin-accent/40 focus:ring-2 focus:ring-admin-accent/35",
);

const cardEditBtnClass = cn(
  "inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium",
  "text-admin-accent nm-btn-press transition-colors",
  "border border-transparent outline-none",
  "focus-visible:ring-2 focus-visible:ring-admin-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
  "hover:bg-indigo-50 hover:text-indigo-700",
);

const cardDeleteBtnClass = cn(
  "inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium",
  "text-rose-600 nm-btn-press transition-colors",
  "border border-transparent outline-none",
  "focus-visible:ring-2 focus-visible:ring-rose-400/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
  "hover:bg-rose-50 hover:text-rose-700",
);

function getRoleLabel(role: UserRole): string {
  return ROLE_OPTIONS.find((o) => o.value === role)?.label ?? "کاربر عادی";
}

function formatJoinedAt(iso: string): string {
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

function truncateId(id: string, max = 14): string {
  const t = id.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(6, max - 1))}...`;
}

function UsersPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const action = searchParams.get("action");

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userFormData, setUserFormData] = useState<UserFormData>(
    INITIAL_USER_FORM_DATA,
  );
  const [users, setUsers] = useState<User[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const roleDropdownRef = useRef<HTMLDivElement>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilterValue>("ALL");

  /** تأیید حذف درون‌خطی روی کارت */
  const [deleteConfirmUserId, setDeleteConfirmUserId] = useState<string | null>(
    null,
  );

  /** جلوگیری از درخواست تکراری حذف برای یک کاربر */
  const deleteUserLockRef = useRef<string | null>(null);
  const [isDeletingUserId, setIsDeletingUserId] = useState<string | null>(null);

  /** لرزش پنل مودال هنگام خطای سرور */
  const [modalShake, setModalShake] = useState(false);

  const loadUsers = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent === true;
    if (!silent) {
      setLoadingList(true);
    }
    try {
      const { ok, envelope } = await tamimJson<User[]>("/users");
      if (ok && envelope?.status === "success" && Array.isArray(envelope.data)) {
        setUsers(envelope.data);
      } else if (!silent) {
        setUsers([]);
      }
    } catch (err) {
      console.error(err);
      if (!silent) {
        setUsers([]);
      }
    } finally {
      if (!silent) {
        setLoadingList(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!modalShake) return;
    const t = window.setTimeout(() => setModalShake(false), 420);
    return () => window.clearTimeout(t);
  }, [modalShake]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== "ALL" && user.role !== roleFilter) {
        return false;
      }
      if (!q) return true;
      const name = user.name?.toLowerCase() ?? "";
      const mobile = user.mobile?.toLowerCase() ?? "";
      return name.includes(q) || mobile.includes(q);
    });
  }, [users, searchQuery, roleFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || roleFilter !== "ALL";

  const clearFilters = () => {
    setSearchQuery("");
    setRoleFilter("ALL");
  };

  const triggerServerErrorFeedback = (message: string) => {
    setSubmitError(message);
    setModalShake(true);
  };

  const closeModal = useCallback(() => {
    setIsUserModalOpen(false);
    setIsRoleDropdownOpen(false);
    setEditingUserId(null);
    setUserFormData(INITIAL_USER_FORM_DATA);
    setSubmitError(null);
    setModalShake(false);
    if (action) {
      router.replace(pathname);
    }
  }, [action, pathname, router]);

  const openCreateModal = () => {
    setSubmitError(null);
    setModalShake(false);
    setEditingUserId(null);
    setUserFormData(INITIAL_USER_FORM_DATA);
    setIsUserModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setDeleteConfirmUserId(null);
    setSubmitError(null);
    setModalShake(false);
    setIsRoleDropdownOpen(false);
    setEditingUserId(user.id);
    setUserFormData({
      name: user.name,
      mobile: user.mobile,
      role: user.role,
    });
    setIsUserModalOpen(true);
  };

  useEffect(() => {
    if (action === "new") {
      setEditingUserId(null);
      setUserFormData(INITIAL_USER_FORM_DATA);
      setIsUserModalOpen(true);
    }
  }, [action]);

  const handleDeleteUser = useCallback(
    async (userId: string) => {
      if (deleteUserLockRef.current === userId) return;
      deleteUserLockRef.current = userId;
      setIsDeletingUserId(userId);

      const snapshot = users.find((u) => u.id === userId);
      if (!snapshot) {
        deleteUserLockRef.current = null;
        setIsDeletingUserId(null);
        return;
      }

      setSuccessMessage(null);

      try {
        const { ok, envelope } = await tamimJson<unknown>(
          `/users/${encodeURIComponent(userId)}`,
          { method: "DELETE" },
        );
        if (ok && envelope?.status === "success") {
          setDeleteConfirmUserId(null);
          setUsers((prev) => prev.filter((u) => u.id !== userId));
          await loadUsers({ silent: true });
          return;
        }
        window.alert(envelope?.message ?? "حذف کاربر ناموفق بود.");
      } catch {
        window.alert("اتصال به سرور برقرار نشد.");
      } finally {
        deleteUserLockRef.current = null;
        setIsDeletingUserId(null);
      }
    },
    [users, loadUsers],
  );

  const updateField = <K extends keyof UserFormData>(
    key: K,
    value: UserFormData[K],
  ) => {
    setUserFormData((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    if (!isUserModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isRoleDropdownOpen) {
        setIsRoleDropdownOpen(false);
        return;
      }
      closeModal();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [isUserModalOpen, isRoleDropdownOpen, closeModal]);

  useEffect(() => {
    if (!isRoleDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(e.target as Node)
      ) {
        setIsRoleDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [isRoleDropdownOpen]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setModalShake(false);

    const payload = {
      name: userFormData.name.trim(),
      mobile: userFormData.mobile.trim(),
      role: userFormData.role,
    };

    if (!payload.name) {
      setSubmitError("نام و نام خانوادگی الزامی است");
      return;
    }
    if (!payload.mobile) {
      setSubmitError("شماره موبایل الزامی است");
      return;
    }

    setLoading(true);
    try {
      const isEdit = editingUserId !== null;
      const path = isEdit
        ? `/users/${encodeURIComponent(editingUserId)}`
        : "/users";
      const method = isEdit ? "PUT" : "POST";

      const { ok, envelope } = await tamimJson<{ id: string }>(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (ok && envelope?.status === "success") {
        setSuccessMessage(
          envelope.message ||
            (isEdit
              ? "کاربر با موفقیت به‌روز شد."
              : "کاربر با موفقیت ثبت شد."),
        );
        setIsUserModalOpen(false);
        setIsRoleDropdownOpen(false);
        setEditingUserId(null);
        setUserFormData(INITIAL_USER_FORM_DATA);
        setModalShake(false);
        if (action) {
          router.replace(pathname);
        }
        await loadUsers({ silent: true });
        return;
      }

      const msg =
        envelope?.message ??
        (isEdit ? "به‌روزرسانی کاربر ناموفق بود" : "ثبت کاربر ناموفق بود");
      triggerServerErrorFeedback(msg);
      console.error("User save failed:", envelope);
    } catch (err) {
      console.error(err);
      triggerServerErrorFeedback(
        "اتصال به سرور برقرار نشد. بک‌اند را بررسی کنید.",
      );
    } finally {
      setLoading(false);
    }
  };

  const emptyAfterFilter =
    !loadingList && users.length > 0 && filteredUsers.length === 0;

  return (
    <motion.div
      dir="rtl"
      className="mx-auto max-w-5xl space-y-6 pb-12 md:space-y-8"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-800 md:text-2xl">
            کاربران
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            مدیریت کاربران و نقش‌های دسترسی در پنل ادمین
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className={cn(
            "inline-flex shrink-0 items-center justify-center gap-2 self-start",
            "rounded-2xl px-4 py-2.5 text-sm font-semibold text-white",
            "bg-admin-accent shadow-[0_8px_20px_rgba(99,102,241,0.35)]",
            "nm-btn-press transition-[transform,box-shadow] duration-150",
            "hover:bg-indigo-500 active:scale-95",
          )}
        >
          <Plus className="size-4" strokeWidth={2.5} aria-hidden />
          افزودن کاربر جدید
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

      <section className="space-y-4" aria-label="لیست کاربران">
        {!loadingList ? (
          <div className="nm-card overflow-hidden rounded-3xl">
            <div className="border-b border-slate-200/70 bg-white px-4 py-5 md:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:max-w-3xl">
                  <div className="min-w-0">
                    <label htmlFor="users-search" className={labelClass}>
                      جستجو
                    </label>
                    <div className="relative">
                      <input
                        id="users-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="نام یا شماره موبایل..."
                        autoComplete="off"
                        disabled={users.length === 0}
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
                    <label htmlFor="users-role-filter" className={labelClass}>
                      نقش
                    </label>
                    <div className="relative">
                      <select
                        id="users-role-filter"
                        value={roleFilter}
                        onChange={(e) =>
                          setRoleFilter(e.target.value as RoleFilterValue)
                        }
                        disabled={users.length === 0}
                        className={selectTriggerClass}
                      >
                        {FILTER_ROLE_OPTIONS.map((opt) => (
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
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={cn(
                      "inline-flex shrink-0 items-center justify-center gap-2 self-start sm:self-auto",
                      "rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-medium text-slate-700",
                      "nm-btn-press transition-colors hover:border-indigo-200 hover:bg-indigo-50/80 hover:text-indigo-800",
                    )}
                  >
                    <FilterX className="size-4 shrink-0" aria-hidden />
                    حذف فیلترها
                  </button>
                ) : null}
              </div>
            </div>

            <p className="border-b border-slate-200/70 px-4 py-3 text-xs text-slate-500 md:px-6">
              نمایش{" "}
              <span className="font-medium text-slate-700 tabular-nums">
                {filteredUsers.length.toLocaleString("fa-IR")}
              </span>{" "}
              از{" "}
              <span className="tabular-nums">
                {users.length.toLocaleString("fa-IR")}
              </span>{" "}
              کاربر
              {hasActiveFilters ? (
                <span className="text-admin-accent"> — فیلتر فعال</span>
              ) : null}
            </p>
          </div>
        ) : null}

        {loadingList ? (
          <div className="flex items-center justify-center gap-2 py-14 text-slate-500">
            <Loader2 className="size-6 animate-spin text-admin-accent" aria-hidden />
            <span className="text-sm">در حال بارگذاری کاربران…</span>
          </div>
        ) : users.length === 0 ? (
          <div className="nm-card rounded-3xl px-6 py-14 text-center">
            <Users
              className="mx-auto size-10 text-slate-400"
              strokeWidth={1.5}
              aria-hidden
            />
            <p className="mt-3 text-sm font-medium text-slate-700">
              هنوز کاربری ثبت نشده است
            </p>
            <p className="mt-1 text-xs text-slate-500">
              با «افزودن کاربر جدید» اولین کاربر را اضافه کنید
            </p>
          </div>
        ) : emptyAfterFilter ? (
          <div className="nm-card rounded-3xl px-6 py-14 text-center">
            <Search
              className="mx-auto size-10 text-slate-400"
              strokeWidth={1.25}
              aria-hidden
            />
            <p className="mt-3 text-sm font-medium text-slate-700">
              هیچ کاربری با این فیلتر یافت نشد
            </p>
            <p className="mt-1 text-xs text-slate-500">
              عبارت جستجو یا نقش را تغییر دهید، یا فیلترها را پاک کنید.
            </p>
          </div>
        ) : (
          <ul
            className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-2"
            aria-live="polite"
          >
            <AnimatePresence mode="popLayout">
              {filteredUsers.map((user) => (
                <motion.li
                  key={user.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{
                    layout: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.2 },
                  }}
                  className={cn(
                    "nm-card flex flex-col rounded-3xl border border-slate-200/60 bg-white/95 p-5 shadow-none",
                    "transition-[box-shadow,transform] duration-200 hover:border-slate-300/80 hover:shadow-[0_10px_28px_rgba(21,34,56,0.06)]",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="truncate text-base font-semibold text-slate-900">
                        {user.name}
                      </h2>
                      <p
                        className="font-mono text-sm tabular-nums text-slate-600"
                        dir="ltr"
                      >
                        {user.mobile}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1",
                        user.role === "ADMIN"
                          ? "bg-indigo-50 text-indigo-800 ring-indigo-200/70"
                          : "bg-slate-100 text-slate-700 ring-slate-200/90",
                      )}
                    >
                      {getRoleLabel(user.role)}
                    </span>
                  </div>
                  <p
                    className="mt-3 truncate font-mono text-[11px] leading-relaxed text-slate-400"
                    dir="ltr"
                    title={user.id}
                  >
                    {truncateId(user.id)}
                  </p>
                  <div className="mt-auto pt-3">
                    {deleteConfirmUserId === user.id ? (
                      <div className="rounded-xl border border-rose-200/80 bg-rose-50/90 px-3 py-3 text-xs text-rose-900">
                        <p className="block text-start font-medium leading-relaxed">
                          آیا مطمئن هستید؟
                        </p>
                        <div className="mt-2 flex items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={isDeletingUserId === user.id}
                            onClick={() => setDeleteConfirmUserId(null)}
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700",
                              "nm-btn-press hover:bg-white/80",
                              "disabled:pointer-events-none disabled:opacity-45",
                            )}
                          >
                            خیر
                          </button>
                          <button
                            type="button"
                            disabled={isDeletingUserId === user.id}
                            onClick={() => void handleDeleteUser(user.id)}
                            className={cn(
                              "inline-flex min-h-[1.75rem] min-w-[3.25rem] items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white",
                              "nm-btn-press hover:bg-rose-700",
                              "disabled:pointer-events-none disabled:opacity-70",
                            )}
                          >
                            {isDeletingUserId === user.id ? (
                              <>
                                <Loader2
                                  className="size-3.5 shrink-0 animate-spin"
                                  aria-hidden
                                />
                                <span>در حال حذف…</span>
                              </>
                            ) : (
                              "بله"
                            )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteConfirmUserId(null);
                            openEditModal(user);
                          }}
                          className={cardEditBtnClass}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirmUserId((cur) =>
                              cur === user.id ? null : user.id,
                            )
                          }
                          className={cardDeleteBtnClass}
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                          حذف
                        </button>
                      </div>
                    )}
                    <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span className="text-slate-400">تاریخ ثبت‌نام: </span>
                      <span className="font-medium text-slate-600 tabular-nums">
                        {formatJoinedAt(user.joinedAt)}
                      </span>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      <AnimatePresence>
        {isUserModalOpen ? (
          <>
            <motion.button
              type="button"
              aria-label="بستن پنجره"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] bg-slate-900/40 backdrop-blur-[2px]"
              onClick={closeModal}
            />
            <motion.div className="fixed inset-0 z-[210] flex items-end justify-center p-4 sm:items-center sm:p-6">
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="user-modal-title"
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={
                  modalShake
                    ? {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        x: [0, -8, 8, -6, 6, -4, 4, 0],
                      }
                    : { opacity: 1, y: 0, scale: 1, x: 0 }
                }
                transition={{
                  duration: modalShake ? 0.38 : 0.22,
                  ease: [0.22, 1, 0.36, 1],
                }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                className={cn(
                  "flex max-h-[min(92dvh,40rem)] w-full max-w-lg flex-col overflow-hidden",
                  "rounded-3xl nm-card shadow-[0_24px_48px_rgba(21,34,56,0.18)]",
                )}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/60 px-5 py-4 md:px-6">
                  <div>
                    <h2
                      id="user-modal-title"
                      className="text-lg font-semibold text-slate-800"
                    >
                      {editingUserId ? "ویرایش کاربر" : "افزودن کاربر جدید"}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 md:text-sm">
                      {editingUserId
                        ? "تغییرات با PUT ذخیره می‌شود"
                        : "اطلاعات کاربر را وارد کنید"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeModal}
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
                        <label htmlFor="user-name" className={labelClass}>
                          نام و نام خانوادگی
                          <span className="text-rose-500"> *</span>
                        </label>
                        <input
                          id="user-name"
                          type="text"
                          required
                          value={userFormData.name}
                          onChange={(e) => updateField("name", e.target.value)}
                          className={fieldClass}
                          placeholder="مثلاً علی محمدی"
                          autoComplete="name"
                        />
                      </div>

                      <div>
                        <label htmlFor="user-mobile" className={labelClass}>
                          شماره موبایل
                          <span className="text-rose-500"> *</span>
                        </label>
                        <input
                          id="user-mobile"
                          type="tel"
                          inputMode="numeric"
                          required
                          value={userFormData.mobile}
                          onChange={(e) =>
                            updateField("mobile", e.target.value)
                          }
                          className={cn(fieldClass, "tabular-nums")}
                          placeholder="09121234567"
                          dir="ltr"
                          autoComplete="tel"
                        />
                      </div>

                      {!editingUserId ? (
                        <div>
                          <label id="user-role-label" className={labelClass}>
                            نقش کاربر
                          </label>
                          <div className="relative" ref={roleDropdownRef}>
                            <button
                              type="button"
                              id="user-role"
                              aria-haspopup="listbox"
                              aria-expanded={isRoleDropdownOpen}
                              aria-labelledby="user-role-label user-role"
                              onClick={() =>
                                setIsRoleDropdownOpen((open) => !open)
                              }
                              className={roleTriggerClass}
                            >
                              <span>{getRoleLabel(userFormData.role)}</span>
                              <ChevronDown
                                className={cn(
                                  "size-4 shrink-0 text-slate-500 transition-transform duration-200",
                                  isRoleDropdownOpen && "rotate-180",
                                )}
                                aria-hidden
                              />
                            </button>
                            {isRoleDropdownOpen ? (
                              <div
                                role="listbox"
                                aria-labelledby="user-role-label"
                                className="absolute start-0 end-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                              >
                                {ROLE_OPTIONS.map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    role="option"
                                    aria-selected={
                                      userFormData.role === opt.value
                                    }
                                    onClick={() => {
                                      updateField("role", opt.value);
                                      setIsRoleDropdownOpen(false);
                                    }}
                                    className={cn(
                                      "w-full px-4 py-2.5 text-start text-sm text-slate-800 transition-colors",
                                      "hover:bg-slate-50",
                                      userFormData.role === opt.value &&
                                        "bg-slate-50 font-medium",
                                    )}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {submitError ? (
                    <motion.p
                      role="alert"
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        x: modalShake
                          ? [0, -5, 5, -4, 4, 0]
                          : 0,
                      }}
                      transition={{
                        opacity: { duration: 0.18 },
                        x: { duration: modalShake ? 0.35 : 0 },
                      }}
                      className="mx-5 mb-0 rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-2.5 text-sm text-red-800 md:mx-6"
                    >
                      {submitError}
                    </motion.p>
                  ) : null}

                  <div className="flex flex-col-reverse gap-2 border-t border-slate-200/60 px-5 py-4 sm:flex-row sm:justify-end md:px-6">
                    <button
                      type="button"
                      onClick={closeModal}
                      disabled={loading}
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
                      disabled={loading}
                      className={cn(
                        "inline-flex items-center justify-center gap-2",
                        "rounded-2xl px-5 py-2.5 text-sm font-semibold text-white",
                        "bg-admin-accent nm-btn-press",
                        "shadow-[0_6px_16px_rgba(99,102,241,0.35)]",
                        "hover:bg-indigo-500 active:scale-95",
                        "disabled:cursor-not-allowed disabled:opacity-60",
                      )}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="size-4 animate-spin" aria-hidden />
                          {editingUserId ? "در حال ذخیره…" : "در حال ثبت…"}
                        </>
                      ) : editingUserId ? (
                        "ذخیره تغییرات"
                      ) : (
                        "ثبت کاربر"
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

export default function UsersPage() {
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
      <UsersPageContent />
    </Suspense>
  );
}
